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
      events: persisted.events,
      notes: persisted.notes,
      notebooks: persisted.notebooks,
      folders: persisted.folders,
      habits: persisted.habits,
      goals: persisted.goals,
      timeEntries: persisted.timeEntries,
      activeTimer: persisted.activeTimer,
      focusSessions: persisted.focusSessions,
      automationRules: persisted.automationRules,
      automationLogs: persisted.automationLogs,
      reviews: persisted.reviews,
      activities: persisted.activities,
      preferences: persisted.preferences,
      backups: persisted.backups,
      authUsers: persisted.authUsers,
      creativePosts,
      hydrated: true,
      selectedNoteId: persisted.notes[0]?.id ?? null,
    });
  },

  setActiveView: (view) => set({ activeView: view }),
  setSelectedTaskId: (id) => set({ selectedTaskId: id }),
  setSelectedProjectId: (id) => set({ selectedProjectId: id }),
  setSelectedNoteId: (id) => set({ selectedNoteId: id }),
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  showToast: (message) => {
    set({ toastMessage: message });
    setTimeout(() => {
      if (get().toastMessage === message) {
        set({ toastMessage: null });
      }
    }, 3200);
  },

  // --- Tasks ---
  addTask: async (partial) => {
    const { preferences } = get();
    const task = createTaskEntity(
      partial,
      preferences.defaultTaskPriority,
      preferences.defaultTaskEstimate
    );
    const activity = makeActivity('task', task.id, 'created', `Created task "${task.title}"`);
    await Promise.all([putItem('tasks', task), putItem('activities', activity)]);
    set((s) => ({
      tasks: [task, ...s.tasks],
      activities: [activity, ...s.activities].slice(0, 80),
    }));
    await get().runAutomationsNow();
    return task;
  },

  updateTask: async (id, patch) => {
    const existing = get().tasks.find((t) => t.id === id);
    if (!existing) return;

    const now = new Date().toISOString();
    const nextStatus = patch.status ?? existing.status;
    const becameDone = existing.status !== 'done' && nextStatus === 'done';

    const updated: Task = {
      ...existing,
      ...patch,
      updatedAt: now,
      completedAt:
        nextStatus === 'done'
          ? (patch.completedAt ?? existing.completedAt ?? now)
          : null,
    };

    const nextTasks = get().tasks.map((t) => (t.id === id ? updated : t));
    const writes: Promise<void>[] = [putItem('tasks', updated)];

    // Spawn next recurring task if a recurring task just finished
    let spawned: Task | null = null;
    if (becameDone && updated.recurrence !== 'none') {
      spawned = createNextRecurringTask(updated);
      if (spawned) {
        nextTasks.unshift(spawned);
        writes.push(putItem('tasks', spawned));
      }
    }

    const summary = becameDone
      ? `Completed task "${updated.title}"`
      : `Updated task "${updated.title}"`;
    const activity = makeActivity('task', updated.id, becameDone ? 'completed' : 'updated', summary);
    writes.push(putItem('activities', activity));

    await Promise.all(writes);
    set((s) => ({
      tasks: nextTasks,
      activities: [activity, ...s.activities].slice(0, 80),
    }));

    if (becameDone || patch.dueDate !== undefined) {
      await get().runAutomationsNow();
    }
  },

  deleteTask: async (id) => {
    const existing = get().tasks.find((t) => t.id === id);
    await deleteItem('tasks', id);
    // Clean dependency references
    const cleaned = get()
      .tasks.filter((t) => t.id !== id)
      .map((t) =>
        t.dependencies.includes(id)
          ? { ...t, dependencies: t.dependencies.filter((d) => d !== id) }
          : t
      );
    await bulkPutItems('tasks', cleaned);
    set((s) => ({
      tasks: cleaned,
      selectedTaskId: s.selectedTaskId === id ? null : s.selectedTaskId,
    }));
    if (existing) get().showToast(`Deleted "${existing.title}"`);
  },

  duplicateTask: async (id) => {
    const source = get().tasks.find((t) => t.id === id);
    if (!source) return null;
    const copy = duplicateTaskEntity(source);
    const activity = makeActivity('task', copy.id, 'duplicated', `Duplicated task "${source.title}"`);
    await Promise.all([putItem('tasks', copy), putItem('activities', activity)]);
    set((s) => ({
      tasks: [copy, ...s.tasks],
      activities: [activity, ...s.activities].slice(0, 80),
    }));
    get().showToast('Task duplicated');
    return copy;
  },

  toggleTaskStatus: async (id, nextStatus) => {
    const existing = get().tasks.find((t) => t.id === id);
    if (!existing) return;
    const resolved: TaskStatus = nextStatus ?? (existing.status === 'done' ? 'todo' : 'done');
    await get().updateTask(id, { status: resolved });
  },

  // --- Projects ---
  addProject: async (partial) => {
    const project = createProjectEntity(partial);
    const activity = makeActivity('project', project.id, 'created', `Created project "${project.name}"`);
    await Promise.all([putItem('projects', project), putItem('activities', activity)]);
    set((s) => ({
      projects: [project, ...s.projects],
      activities: [activity, ...s.activities].slice(0, 80),
    }));
    return project;
  },

  updateProject: async (id, patch) => {
    const existing = get().projects.find((p) => p.id === id);
    if (!existing) return;
    const updated: Project = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    await putItem('projects', updated);
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? updated : p)),
    }));
  },

  deleteProject: async (id) => {
    await deleteItem('projects', id);
    const updatedTasks = get().tasks.map((t) =>
      t.projectId === id ? { ...t, projectId: null } : t
    );
    await bulkPutItems('tasks', updatedTasks);
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      tasks: updatedTasks,
      selectedProjectId: s.selectedProjectId === id ? null : s.selectedProjectId,
    }));
  },

  // --- Calendar ---
  addEvent: async (partial) => {
    const evt = createEventEntity(partial);
    const activity = makeActivity('event', evt.id, 'created', `Scheduled "${evt.title}"`);
    await Promise.all([putItem('events', evt), putItem('activities', activity)]);
    set((s) => ({
      events: [...s.events, evt],
      activities: [activity, ...s.activities].slice(0, 80),
    }));
    return evt;
  },

  updateEvent: async (id, patch) => {
    const existing = get().events.find((e) => e.id === id);
    if (!existing) return;
    const updated: CalendarEvent = { ...existing, ...patch, updatedAt: new Date().toISOString() };
    await putItem('events', updated);
    set((s) => ({
      events: s.events.map((e) => (e.id === id ? updated : e)),
    }));
  },

  deleteEvent: async (id) => {
    await deleteItem('events', id);
    set((s) => ({ events: s.events.filter((e) => e.id !== id) }));
  },

  rescheduleEvent: async (id, targetDateKey, newHour) => {
    const existing = get().events.find((e) => e.id === id);
    if (!existing) return;
    const updated = rescheduleEventToDate(existing, targetDateKey, newHour);
    await putItem('events', updated);
    set((s) => ({
      events: s.events.map((e) => (e.id === id ? updated : e)),
    }));
    get().showToast(`Rescheduled "${updated.title}" to ${targetDateKey}`);
  },

  scheduleTaskOnDate: async (taskId, dateKey, hour = 10) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (!task) return null;
    const [y, m, d] = dateKey.split('-').map(Number);
    const start = new Date(y, m - 1, d, hour, 0, 0);
    const durationMins = Math.max(30, task.estimatedMinutes || 45);
    const end = new Date(start.getTime() + durationMins * 60 * 1000);

    await get().updateTask(task.id, { dueDate: dateKey });
    const evt = await get().addEvent({
      title: task.title,
      description: task.description,
      start: start.toISOString(),
      end: end.toISOString(),
      category: 'work',
      taskId: task.id,
      projectId: task.projectId,
    });
    get().showToast(`Scheduled "${task.title}" on ${dateKey}`);
    return evt;
  },

  // --- Notes ---
  addNotebook: async (name, color) => {
    const notebook: Notebook = {
      id: generateId('nb'),
      name: name.trim() || 'New Notebook',
      color,
      createdAt: new Date().toISOString(),
    };
    await putItem('notebooks', notebook);
    set((s) => ({ notebooks: [...s.notebooks, notebook] }));
    return notebook;
  },

  addFolder: async (notebookId, name, parentId = null) => {
    const folder: NoteFolder = {
      id: generateId('fld'),
      notebookId,
      parentId,
      name: name.trim() || 'New Folder',
      createdAt: new Date().toISOString(),
    };
    await putItem('folders', folder);
    set((s) => ({ folders: [...s.folders, folder] }));
    return folder;
  },

  addNote: async (partial) => {
    const note = createNoteEntity(partial);
    const activity = makeActivity('note', note.id, 'created', `Created note "${note.title}"`);
    await Promise.all([putItem('notes', note), putItem('activities', activity)]);
    set((s) => ({
      notes: [note, ...s.notes],
      selectedNoteId: note.id,
      activities: [activity, ...s.activities].slice(0, 80),
    }));
    return note;
  },

  updateNote: async (id, patch, saveSnapshot = false) => {
    const existing = get().notes.find((n) => n.id === id);
    if (!existing) return;
    const base = saveSnapshot ? appendVersionSnapshot(existing) : existing;
    const updated: Note = {
      ...base,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    await putItem('notes', updated);
    set((s) => ({
      notes: s.notes.map((n) => (n.id === id ? updated : n)),
    }));
  },

  deleteNote: async (id) => {
    await deleteItem('notes', id);
    set((s) => {
      const remaining = s.notes.filter((n) => n.id !== id);
      return {
        notes: remaining,
        selectedNoteId: s.selectedNoteId === id ? (remaining[0]?.id ?? null) : s.selectedNoteId,
      };
    });
  },

  // --- Habits ---
  addHabit: async (partial) => {
    const habit = createHabitEntity(partial);
    const activity = makeActivity('habit', habit.id, 'created', `Added habit "${habit.name}"`);
    await Promise.all([putItem('habits', habit), putItem('activities', activity)]);
    set((s) => ({
      habits: [...s.habits, habit],
      activities: [activity, ...s.activities].slice(0, 80),
    }));
    return habit;
  },

