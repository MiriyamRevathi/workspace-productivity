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
