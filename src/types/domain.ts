export type WorkspaceView =
  | 'dashboard'
  | 'tasks'
  | 'projects'
  | 'calendar'
  | 'notes'
  | 'habits'
  | 'goals'
  | 'time'
  | 'focus'
  | 'automation'
  | 'analytics'
  | 'templates'
  | 'reviews'
  | 'settings';

export type TaskStatus = 'backlog' | 'todo' | 'in_progress' | 'review' | 'done';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface ChecklistItem {
  id: string;
  text: string;
  checked: boolean;
}

export interface LocalAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  addedAt: string;
}

export interface TaskComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  projectId: string | null;
  status: TaskStatus;
  priority: Priority;
  startDate: string | null; // YYYY-MM-DD
  dueDate: string | null;   // YYYY-MM-DD
  recurrence: Recurrence;
  subtasks: Subtask[];
  checklist: ChecklistItem[];
  tags: string[];
  attachments: LocalAttachment[];
  comments: TaskComment[];
  dependencies: string[]; // IDs of tasks that must finish before this task
  estimatedMinutes: number;
  actualMinutes: number;
  archived: boolean;
  flaggedForReview: boolean;
  highlighted: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
}

export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed';

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  completed: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  color: string; // Strictly lavender/violet/pink/plum/sage/amber palette
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  milestones: ProjectMilestone[];
  dependencies: string[];
  notes: string;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CalendarCategory = 'work' | 'personal' | 'meeting' | 'focus' | 'deadline';

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  start: string; // ISO datetime string
  end: string;   // ISO datetime string
  allDay: boolean;
  category: CalendarCategory;
  recurrence: Recurrence;
  reminderMinutes: number;
  taskId: string | null;
  projectId: string | null;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface NoteVersion {
  id: string;
  savedAt: string;
  title: string;
  content: string;
}

export interface Notebook {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface NoteFolder {
  id: string;
  notebookId: string;
  parentId: string | null;
  name: string;
  createdAt: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  notebookId: string;
  folderId: string | null;
  tags: string[];
  favorite: boolean;
  pinned: boolean;
  versions: NoteVersion[];
  createdAt: string;
  updatedAt: string;
}

export type HabitFrequency = 'daily' | 'weekly' | 'custom';

export interface Habit {
  id: string;
  name: string;
  description: string;
  category: string;
  frequency: HabitFrequency;
  customDays: number[]; // 0 = Sun ... 6 = Sat
  targetPerWeek: number;
  color: string;
  completions: Record<string, boolean>; // YYYY-MM-DD -> true
  archived: boolean;
  createdAt: string;
}

export type GoalHorizon = 'short_term' | 'long_term';
export type GoalStatus = 'active' | 'achieved' | 'paused';

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
  dueDate: string | null;
}

export interface GoalProgressPoint {
  date: string; // YYYY-MM-DD
  progress: number;
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  horizon: GoalHorizon;
  status: GoalStatus;
  deadline: string; // YYYY-MM-DD
  milestones: GoalMilestone[];
  linkedProjectIds: string[];
  linkedTaskIds: string[];
  completionHistory: GoalProgressPoint[];
  createdAt: string;
  updatedAt: string;
}

export interface TimeEntry {
  id: string;
  taskId: string | null;
  projectId: string | null;
  description: string;
  startTime: string; // ISO
  endTime: string;   // ISO
  durationSeconds: number;
  manual: boolean;
  tags: string[];
  createdAt: string;
}

export interface ActiveTimer {
  id: string;
  taskId: string | null;
  projectId: string | null;
  description: string;
  startedAt: number | null; // epoch ms when currently running, null if paused
  accumulatedSeconds: number;
  isRunning: boolean;
}

export interface FocusDistraction {
  id: string;
  note: string;
  timestamp: string;
}

export interface FocusSession {
  id: string;
  mode: 'pomodoro' | 'deep_work' | 'custom';
  focusMinutes: number;
  breakMinutes: number;
  taskId: string | null;
  projectId: string | null;
  distractions: FocusDistraction[];
  completed: boolean;
  startedAt: string;
  completedAt: string;
}

export type AutomationTrigger =
  | 'task_overdue'
  | 'task_completed'
  | 'habit_missed'
  | 'deadline_approaching'
  | 'task_created';

export type AutomationActionType =
  | 'mark_review'
  | 'highlight_task'
  | 'update_project_progress'
  | 'create_reminder_event'
  | 'add_tag';

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  trigger: AutomationTrigger;
  condition: {
    priority?: Priority | 'any';
    daysBefore?: number;
    projectId?: string | 'any';
  };
  action: AutomationActionType;
  actionValue: string;
  runCount: number;
  lastRunAt: string | null;
  createdAt: string;
}

export interface AutomationLog {
  id: string;
  ruleId: string;
  ruleName: string;
  targetId: string;
  targetLabel: string;
  message: string;
  timestamp: string;
}

export type ReviewPeriodType = 'daily' | 'weekly' | 'monthly';

export interface ReviewEntry {
  id: string;
  type: ReviewPeriodType;
  periodKey: string; // e.g., 2026-11-26, 2026-W48, 2026-11
  wins: string;
  challenges: string;
  focusNext: string;
  rating: number; // 1-5
  completedTaskCount: number;
  unfinishedTaskCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityItem {
  id: string;
  entityType: 'task' | 'project' | 'event' | 'note' | 'habit' | 'goal' | 'time' | 'focus' | 'automation' | 'review';
  entityId: string;
  action: string;
  summary: string;
  timestamp: string;
}

export interface UserPreferences {
  id: 'default';
  userName: string;
  theme: 'light' | 'dark';
  defaultTaskPriority: Priority;
  defaultTaskEstimate: number;
  dailyFocusGoalMinutes: number;
  pomodoroFocusMinutes: number;
  pomodoroShortBreak: number;
  pomodoroLongBreak: number;
  weekStartsOn: 0 | 1;
  compactDensity: boolean;
}

export interface BackupSnapshot {
  id: string;
  label: string;
  createdAt: string;
  payloadJson: string;
  itemCount: number;
}

export interface WorkSphereExportPayload {
  schemaVersion: number;
  exportedAt: string;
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
}

export type CreativePostCategory =
  | 'Design Systems'
  | 'Deep Focus'
  | 'Visual Planning'
  | 'Habit Craft'
  | 'Knowledge';

export interface CreativePost {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  category: CreativePostCategory;
  authorName: string;
  authorRole: string;
  readTimeMinutes: number;
  coverImage: string;
  accentColor: string;
  likes: number;
  likedByCurrentUser: boolean;
  publishedAt: string;
  featured: boolean;
}

export interface AuthUserRecord {
  id: string;
  name: string;
  email: string; // normalized lowercase
  passwordHashHex: string;
  saltHex: string;
  createdAt: string;
}

export interface AuthSessionUser {
  id: string;
  name: string;
  email: string;
}

// Vibrant creative color swatches for projects, habits, and categories
export const LAVENDER_PALETTE = [
  { name: 'Electric Violet', hex: '#7C3AED' },
  { name: 'Hot Magenta', hex: '#EC4899' },
  { name: 'Bright Tangerine', hex: '#F97316' },
  { name: 'Vivid Emerald', hex: '#10B981' },
  { name: 'Marigold Amber', hex: '#F59E0B' },
  { name: 'Crimson Rose', hex: '#F43F5E' },
  { name: 'Orchid Purple', hex: '#A855F7' },
  { name: 'Fuchsia Glow', hex: '#D946EF' },
] as const;
