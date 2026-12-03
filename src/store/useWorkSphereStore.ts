import { create } from 'zustand';
import type {
  ActiveTimer,
  ActivityItem,
  AuthSessionUser,
  AuthUserRecord,
  AutomationLog,
  AutomationRule,
  BackupSnapshot,
  CalendarEvent,
  CreativePost,
  CreativePostCategory,
  FocusSession,
  Goal,
  Habit,
  Note,
  Notebook,
  NoteFolder,
  Project,
  ReviewEntry,
  Task,
  TaskStatus,
  TimeEntry,
  UserPreferences,
  WorkspaceView,
} from '../types/domain';
import { createLocalAuthRecord, verifyLocalCredentials } from '../auth/authService';
import { createInitialCreativePosts, HERO_LANDING_IMAGE } from '../landing/creativePostsSeed';
import {
  bulkPutItems,
  clearAllWorkspaceData,
  createBackupSnapshot,
  DEFAULT_PREFERENCES,
  deleteItem,
  exportWorkspacePayload,
  importWorkspacePayload,
  loadFullState,
  putItem,
} from '../persistence/db';
import { createSeedWorkspaceData } from '../persistence/seedData';
import {
  createNextRecurringTask,
  createTaskEntity,
  duplicateTaskEntity,
} from '../tasks/taskService';
import { createProjectEntity } from '../projects/projectService';
import { createEventEntity, rescheduleEventToDate } from '../calendar/calendarService';
import { appendVersionSnapshot, createNoteEntity } from '../notes/noteService';
import { createHabitEntity } from '../habits/habitService';
import { createGoalEntity } from '../goals/goalService';
import {
  finalizeTimerToEntry,
  pauseTimerState,
  resumeTimerState,
  startNewTimer,
} from '../time-tracking/timerService';
import { evaluateAutomationRules } from '../automation/automationEngine';
import type { ProductivityTemplate } from '../templates/templateLibrary';
import { addDays, generateId, toDateKey } from '../utils/dates';

interface WorkSphereState {
  hydrated: boolean;
  activeView: WorkspaceView;
  selectedTaskId: string | null;
  selectedProjectId: string | null;
  selectedNoteId: string | null;
  commandPaletteOpen: boolean;
  toastMessage: string | null;

  tasks: Task[];
  projects: Project[];
  events: CalendarEvent[];
  notes: Note[];
  notebooks: Notebook[];
  folders: NoteFolder[];
  habits: Habit[];
  goals: Goal[];
  timeEntries: TimeEntry[];
  activeTimer: ActiveTimer | null;
  focusSessions: FocusSession[];
  automationRules: AutomationRule[];
  automationLogs: AutomationLog[];
  reviews: ReviewEntry[];
  activities: ActivityItem[];
  preferences: UserPreferences;
  backups: BackupSnapshot[];
  authUsers: AuthUserRecord[];
  currentUser: AuthSessionUser | null;
  showLanding: boolean;
  authModalOpen: boolean;
  authGateMessage: string;
  pendingAuthAction:
    | { type: 'enter_workspace' }
    | { type: 'open_post'; postId: string }
    | { type: 'publish_post' }
    | null;
  creativePosts: CreativePost[];
  activePostId: string | null;
  publishPostModalOpen: boolean;

  // Lifecycle & Navigation
  hydrate: () => Promise<void>;
  setActiveView: (view: WorkspaceView) => void;
  setSelectedTaskId: (id: string | null) => void;
  setSelectedProjectId: (id: string | null) => void;
  setSelectedNoteId: (id: string | null) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  showToast: (message: string) => void;

  // Auth & Landing Gate
  setShowLanding: (show: boolean) => void;
  openLoginModal: (message?: string) => void;
  closeLoginModal: () => void;
  requestEnterWorkspace: () => void;
  requestOpenPost: (postId: string) => void;
  requestPublishPost: () => void;
  setActivePostId: (postId: string | null) => void;
  setPublishPostModalOpen: (open: boolean) => void;
  registerAccount: (input: { name: string; email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  signInAccount: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signOutAccount: () => void;

  // Creative Posts
  addCreativePost: (input: {
    title: string;
    excerpt: string;
    body: string;
    category: CreativePostCategory;
    accentColor: string;
    coverImage?: string;
  }) => Promise<CreativePost | null>;
  toggleLikeCreativePost: (postId: string) => Promise<void>;

  // Tasks
  addTask: (partial: Partial<Task> & { title: string }) => Promise<Task>;
  updateTask: (id: string, patch: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  duplicateTask: (id: string) => Promise<Task | null>;
  toggleTaskStatus: (id: string, nextStatus?: TaskStatus) => Promise<void>;

  // Projects
  addProject: (partial: Partial<Project> & { name: string }) => Promise<Project>;
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // Calendar
  addEvent: (partial: Partial<CalendarEvent> & { title: string; start: string; end: string }) => Promise<CalendarEvent>;
  updateEvent: (id: string, patch: Partial<CalendarEvent>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  rescheduleEvent: (id: string, targetDateKey: string, newHour?: number) => Promise<void>;
  scheduleTaskOnDate: (taskId: string, dateKey: string, hour?: number) => Promise<CalendarEvent | null>;

  // Notes
  addNotebook: (name: string, color: string) => Promise<Notebook>;
  addFolder: (notebookId: string, name: string, parentId?: string | null) => Promise<NoteFolder>;
  addNote: (partial: Partial<Note> & { title: string; notebookId: string }) => Promise<Note>;
  updateNote: (id: string, patch: Partial<Note>, saveSnapshot?: boolean) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;

  // Habits
  addHabit: (partial: Partial<Habit> & { name: string }) => Promise<Habit>;
  updateHabit: (id: string, patch: Partial<Habit>) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleHabitCompletion: (id: string, dateKey?: string) => Promise<void>;

  // Goals
  addGoal: (partial: Partial<Goal> & { title: string; deadline: string }) => Promise<Goal>;
  updateGoal: (id: string, patch: Partial<Goal>) => Promise<void>;
  deleteGoal: (id: string) => Promise<void>;

  // Time Tracking
  startTimer: (params: { taskId?: string | null; projectId?: string | null; description: string }) => Promise<void>;
  pauseTimer: () => Promise<void>;
  resumeTimer: () => Promise<void>;
  stopTimer: () => Promise<TimeEntry | null>;
  addManualTimeEntry: (entry: Omit<TimeEntry, 'id' | 'createdAt' | 'manual'>) => Promise<TimeEntry>;
  deleteTimeEntry: (id: string) => Promise<void>;

  // Focus Studio
  recordFocusSession: (session: Omit<FocusSession, 'id'>) => Promise<FocusSession>;

  // Automation
  addAutomationRule: (rule: Omit<AutomationRule, 'id' | 'runCount' | 'lastRunAt' | 'createdAt'>) => Promise<AutomationRule>;
  updateAutomationRule: (id: string, patch: Partial<AutomationRule>) => Promise<void>;
  deleteAutomationRule: (id: string) => Promise<void>;
  runAutomationsNow: () => Promise<number>;

  // Reviews
  saveReview: (entry: Omit<ReviewEntry, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<ReviewEntry>;
  deleteReview: (id: string) => Promise<void>;

  // Templates
  applyTemplate: (template: ProductivityTemplate) => Promise<void>;

  // Settings & Persistence
  updatePreferences: (patch: Partial<UserPreferences>) => Promise<void>;
  createBackup: (label: string) => Promise<BackupSnapshot>;
  restoreBackup: (backupId: string) => Promise<void>;
  deleteBackup: (backupId: string) => Promise<void>;
  exportJson: () => Promise<string>;
  importJson: (jsonText: string) => Promise<void>;
  loadSampleWorkspace: () => Promise<void>;
  resetWorkspace: () => Promise<void>;
}

function makeActivity(
  entityType: ActivityItem['entityType'],
  entityId: string,
  action: string,
  summary: string
): ActivityItem {
  return {
    id: generateId('act'),
    entityType,
    entityId,
    action,
    summary,
    timestamp: new Date().toISOString(),
  };
}

export const useWorkSphereStore = create<WorkSphereState>((set, get) => ({
  hydrated: false,
  activeView: 'dashboard',
  selectedTaskId: null,
  selectedProjectId: null,
  selectedNoteId: null,
  commandPaletteOpen: false,
  toastMessage: null,

  tasks: [],
  projects: [],
  events: [],
  notes: [],
  notebooks: [],
  folders: [],
  habits: [],
  goals: [],
  timeEntries: [],
  activeTimer: null,
  focusSessions: [],
  automationRules: [],
  automationLogs: [],
  reviews: [],
  activities: [],
  preferences: DEFAULT_PREFERENCES,
  backups: [],
  authUsers: [],
  currentUser: null,
  showLanding: true,
  authModalOpen: false,
  authGateMessage: 'Sign in to enter WorkSphere and explore all creative posts.',
  pendingAuthAction: null,
  creativePosts: [],
  activePostId: null,
  publishPostModalOpen: false,

  hydrate: async () => {
    const persisted = await loadFullState();
    let creativePosts = persisted.creativePosts;

    if (creativePosts.length === 0) {
      creativePosts = createInitialCreativePosts();
      await bulkPutItems('creativePosts', creativePosts);
    }

    if (!persisted.initialized) {
      const seed = createSeedWorkspaceData();
      await Promise.all([
        bulkPutItems('tasks', seed.tasks),
        bulkPutItems('projects', seed.projects),
        bulkPutItems('events', seed.events),
        bulkPutItems('notes', seed.notes),
        bulkPutItems('notebooks', seed.notebooks),
        bulkPutItems('folders', seed.folders),
        bulkPutItems('habits', seed.habits),
        bulkPutItems('goals', seed.goals),
        bulkPutItems('timeEntries', seed.timeEntries),
        bulkPutItems('focusSessions', seed.focusSessions),
        bulkPutItems('automationRules', seed.automationRules),
        bulkPutItems('automationLogs', seed.automationLogs),
        bulkPutItems('reviews', seed.reviews),
        bulkPutItems('activities', seed.activities),
        putItem('preferences', seed.preferences),
        putItem('meta', { id: 'bootstrap', initialized: true }),
      ]);

      set({
        ...seed,
        backups: persisted.backups,
        authUsers: persisted.authUsers,
        creativePosts,
        hydrated: true,
        selectedNoteId: seed.notes[0]?.id ?? null,
      });
      return;
    }

    set({
      tasks: persisted.tasks,
      projects: persisted.projects,
