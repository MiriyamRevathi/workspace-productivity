import type { Priority, Recurrence, Task, TaskStatus } from '../types/domain';
import { addDays, addMonths, generateId, toDateKey } from '../utils/dates';

export interface TaskValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateTaskInput(input: {
  title: string;
  startDate?: string | null;
  dueDate?: string | null;
  estimatedMinutes?: number;
}): TaskValidationResult {
  const errors: string[] = [];
  if (!input.title || input.title.trim().length === 0) {
    errors.push('Task title is required.');
  }
  if (input.title && input.title.trim().length > 180) {
    errors.push('Task title must be under 180 characters.');
  }
  if (input.startDate && input.dueDate && input.startDate > input.dueDate) {
    errors.push('Start date cannot be after due date.');
  }
  if (input.estimatedMinutes !== undefined && input.estimatedMinutes < 0) {
    errors.push('Estimated duration cannot be negative.');
  }
  return { valid: errors.length === 0, errors };
}

export function createTaskEntity(
  partial: Partial<Task> & { title: string },
  defaultPriority: Priority = 'medium',
  defaultEstimate = 45
): Task {
  const now = new Date().toISOString();
  return {
    id: partial.id ?? generateId('tsk'),
    title: partial.title.trim(),
    description: partial.description ?? '',
    projectId: partial.projectId ?? null,
    status: partial.status ?? 'todo',
    priority: partial.priority ?? defaultPriority,
    startDate: partial.startDate ?? null,
    dueDate: partial.dueDate ?? null,
    recurrence: partial.recurrence ?? 'none',
    subtasks: partial.subtasks ?? [],
    checklist: partial.checklist ?? [],
    tags: partial.tags ?? [],
    attachments: partial.attachments ?? [],
    comments: partial.comments ?? [],
    dependencies: partial.dependencies ?? [],
    estimatedMinutes: partial.estimatedMinutes ?? defaultEstimate,
    actualMinutes: partial.actualMinutes ?? 0,
    archived: partial.archived ?? false,
    flaggedForReview: partial.flaggedForReview ?? false,
    highlighted: partial.highlighted ?? false,
    order: partial.order ?? Date.now(),
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
    completedAt: partial.status === 'done' ? (partial.completedAt ?? now) : null,
  };
}

/**
 * Checks whether adding `dependencyId` to `taskId` would introduce a cycle.
 */
export function wouldCreateDependencyCycle(
  tasks: Task[],
  taskId: string,
  candidateDependencyId: string
): boolean {
  if (taskId === candidateDependencyId) return true;
  const map = new Map<string, Task>();
  for (const t of tasks) map.set(t.id, t);

  const visited = new Set<string>();
  const stack = [candidateDependencyId];

  while (stack.length > 0) {
    const currentId = stack.pop()!;
    if (currentId === taskId) return true;
    if (visited.has(currentId)) continue;
    visited.add(currentId);

    const current = map.get(currentId);
    if (current) {
      for (const dep of current.dependencies) {
        stack.push(dep);
      }
    }
  }
  return false;
}

export function getUnresolvedDependencies(task: Task, allTasks: Task[]): Task[] {
  if (task.dependencies.length === 0) return [];
  const taskMap = new Map(allTasks.map((t) => [t.id, t]));
  return task.dependencies
    .map((id) => taskMap.get(id))
    .filter((dep): dep is Task => Boolean(dep && dep.status !== 'done' && !dep.archived));
}

export function isTaskOverdue(task: Task, todayKey: string = toDateKey()): boolean {
  if (task.status === 'done' || task.archived || !task.dueDate) return false;
  return task.dueDate < todayKey;
}

export function getSubtaskCompletion(task: Task): { done: number; total: number; percent: number } {
  const total = task.subtasks.length;
  if (total === 0) return { done: 0, total: 0, percent: task.status === 'done' ? 100 : 0 };
  const done = task.subtasks.filter((s) => s.completed).length;
  return { done, total, percent: Math.round((done / total) * 100) };
}

export function computeNextRecurrenceDate(dateKey: string, recurrence: Recurrence): string | null {
  if (recurrence === 'none') return null;
  if (recurrence === 'daily') return addDays(dateKey, 1);
  if (recurrence === 'weekly') return addDays(dateKey, 7);
  if (recurrence === 'monthly') return addMonths(dateKey, 1);
  return null;
}

export function createNextRecurringTask(completedTask: Task): Task | null {
  if (completedTask.recurrence === 'none') return null;
  const baseDue = completedTask.dueDate ?? toDateKey();
  const nextDue = computeNextRecurrenceDate(baseDue, completedTask.recurrence);
  const nextStart = completedTask.startDate
    ? computeNextRecurrenceDate(completedTask.startDate, completedTask.recurrence)
    : null;

  return createTaskEntity({
    title: completedTask.title,
    description: completedTask.description,
    projectId: completedTask.projectId,
    status: 'todo',
    priority: completedTask.priority,
    startDate: nextStart,
    dueDate: nextDue,
    recurrence: completedTask.recurrence,
    subtasks: completedTask.subtasks.map((s) => ({ ...s, id: generateId('sub'), completed: false })),
    checklist: completedTask.checklist.map((c) => ({ ...c, id: generateId('chk'), checked: false })),
    tags: [...completedTask.tags],
    dependencies: [],
    estimatedMinutes: completedTask.estimatedMinutes,
    actualMinutes: 0,
  });
}

export function duplicateTaskEntity(source: Task): Task {
  return createTaskEntity({
    ...source,
    id: generateId('tsk'),
    title: `${source.title} (Copy)`,
    status: source.status === 'done' ? 'todo' : source.status,
    subtasks: source.subtasks.map((s) => ({ ...s, id: generateId('sub'), completed: false })),
    checklist: source.checklist.map((c) => ({ ...c, id: generateId('chk'), checked: false })),
    comments: [],
    actualMinutes: 0,
    completedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
}

export const PRIORITY_ORDER: Record<Priority, number> = {
  urgent: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const TASK_STATUS_COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'backlog', label: 'Backlog' },
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'In Review' },
  { id: 'done', label: 'Completed' },
];
