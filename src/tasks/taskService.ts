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

