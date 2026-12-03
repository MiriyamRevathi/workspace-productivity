import type {
  AutomationLog,
  AutomationRule,
  CalendarEvent,
  Habit,
  Project,
  Task,
} from '../types/domain';
import { computeProjectProgress } from '../projects/projectService';
import { createEventEntity } from '../calendar/calendarService';
import { isTaskOverdue } from '../tasks/taskService';
import { addDays, diffDays, generateId, toDateKey } from '../utils/dates';

export interface AutomationValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateAutomationRule(rule: Partial<AutomationRule>): AutomationValidationResult {
  const errors: string[] = [];
  if (!rule.name || !rule.name.trim()) {
    errors.push('Rule name is required.');
  }
  if (!rule.trigger) {
    errors.push('Trigger event is required.');
  }
  if (!rule.action) {
    errors.push('Action type is required.');
  }
  if (rule.action === 'add_tag' && (!rule.actionValue || !rule.actionValue.trim())) {
    errors.push('Specify a tag name for the Add Tag action.');
  }
  if (
    rule.trigger === 'deadline_approaching' &&
    rule.condition?.daysBefore !== undefined &&
    (rule.condition.daysBefore < 0 || rule.condition.daysBefore > 30)
  ) {
    errors.push('Days before deadline must be between 0 and 30.');
  }
  return { valid: errors.length === 0, errors };
}

export interface AutomationEvaluationInput {
  rules: AutomationRule[];
  tasks: Task[];
  projects: Project[];
  habits: Habit[];
  events: CalendarEvent[];
  todayKey?: string;
}

export interface AutomationEvaluationOutput {
  updatedTasks: Task[];
  updatedProjects: Project[];
  createdEvents: CalendarEvent[];
  updatedRules: AutomationRule[];
  logs: AutomationLog[];
}

export function evaluateAutomationRules(input: AutomationEvaluationInput): AutomationEvaluationOutput {
  const todayKey = input.todayKey ?? toDateKey();
  const yesterdayKey = addDays(todayKey, -1);
  const nowIso = new Date().toISOString();

  const taskMap = new Map(input.tasks.map((t) => [t.id, { ...t }]));
  const projectMap = new Map(input.projects.map((p) => [p.id, { ...p }]));
  const createdEvents: CalendarEvent[] = [];
  const logs: AutomationLog[] = [];
  const updatedRules: AutomationRule[] = [];

  for (const rule of input.rules) {
    if (!rule.enabled) {
      updatedRules.push(rule);
      continue;
    }

    let triggeredCount = 0;

    const matchesTaskCondition = (task: Task): boolean => {
      if (task.archived) return false;
      if (rule.condition.priority && rule.condition.priority !== 'any' && task.priority !== rule.condition.priority) {
        return false;
      }
      if (rule.condition.projectId && rule.condition.projectId !== 'any' && task.projectId !== rule.condition.projectId) {
        return false;
      }
      return true;
    };

    const applyTaskAction = (task: Task, reason: string) => {
      let mutated = false;
      if (rule.action === 'mark_review' && !task.flaggedForReview) {
        task.flaggedForReview = true;
        if (task.status !== 'done' && task.status !== 'review') {
          task.status = 'review';
        }
        task.updatedAt = nowIso;
        mutated = true;
      } else if (rule.action === 'highlight_task' && !task.highlighted) {
        task.highlighted = true;
        task.updatedAt = nowIso;
        mutated = true;
      } else if (rule.action === 'add_tag' && rule.actionValue.trim()) {
        const tag = rule.actionValue.trim();
        if (!task.tags.includes(tag)) {
          task.tags = [...task.tags, tag];
          task.updatedAt = nowIso;
          mutated = true;
        }
      } else if (rule.action === 'update_project_progress' && task.projectId) {
        const project = projectMap.get(task.projectId);
        if (project) {
          const progress = computeProjectProgress(project, Array.from(taskMap.values()), todayKey);
          if (progress.percent === 100 && project.status !== 'completed') {
            project.status = 'completed';
            project.updatedAt = nowIso;
            mutated = true;
          }
        }
      } else if (rule.action === 'create_reminder_event') {
        const reminderTitle = `Reminder: ${task.title}`;
        const alreadyExists =
          input.events.some((e) => e.title === reminderTitle && e.start.startsWith(todayKey)) ||
          createdEvents.some((e) => e.title === reminderTitle && e.start.startsWith(todayKey));
        if (!alreadyExists) {
          const start = new Date(`${todayKey}T09:00:00`);
          const end = new Date(`${todayKey}T09:30:00`);
          createdEvents.push(
            createEventEntity({
              title: reminderTitle,
              description: reason,
              start: start.toISOString(),
              end: end.toISOString(),
              category: 'deadline',
              taskId: task.id,
              projectId: task.projectId,
            })
          );
          mutated = true;
        }
      }

      if (mutated) {
        triggeredCount += 1;
        logs.push({
          id: generateId('alog'),
          ruleId: rule.id,
          ruleName: rule.name,
          targetId: task.id,
          targetLabel: task.title,
          message: reason,
          timestamp: nowIso,
        });
      }
    };

    if (rule.trigger === 'task_overdue') {
      for (const task of taskMap.values()) {
        if (matchesTaskCondition(task) && isTaskOverdue(task, todayKey)) {
          applyTaskAction(task, `Overdue task (${task.dueDate}) processed by "${rule.name}".`);
        }
      }
    } else if (rule.trigger === 'deadline_approaching') {
      const threshold = rule.condition.daysBefore ?? 2;
      for (const task of taskMap.values()) {
        if (matchesTaskCondition(task) && task.status !== 'done' && task.dueDate) {
          const daysLeft = diffDays(todayKey, task.dueDate);
          if (daysLeft >= 0 && daysLeft <= threshold) {
            applyTaskAction(task, `Deadline within ${daysLeft} day(s) highlighted by "${rule.name}".`);
          }
        }
      }
    } else if (rule.trigger === 'task_completed') {
      for (const task of taskMap.values()) {
        if (matchesTaskCondition(task) && task.status === 'done') {
          applyTaskAction(task, `Completed task synchronized project progress via "${rule.name}".`);
        }
      }
    } else if (rule.trigger === 'habit_missed') {
      for (const habit of input.habits) {
        if (habit.archived) continue;
        if (!habit.completions[yesterdayKey]) {
          const title = `Habit Reminder: ${habit.name}`;
          const alreadyExists =
            input.events.some((e) => e.title === title && e.start.startsWith(todayKey)) ||
            createdEvents.some((e) => e.title === title && e.start.startsWith(todayKey));

          if (!alreadyExists && rule.action === 'create_reminder_event') {
            const start = new Date(`${todayKey}T08:30:00`);
            const end = new Date(`${todayKey}T09:00:00`);
            createdEvents.push(
              createEventEntity({
                title,
                description: `Missed "${habit.name}" on ${yesterdayKey}. Scheduled gentle check-in.`,
                start: start.toISOString(),
                end: end.toISOString(),
                category: 'personal',
              })
            );
            triggeredCount += 1;
            logs.push({
              id: generateId('alog'),
              ruleId: rule.id,
              ruleName: rule.name,
              targetId: habit.id,
              targetLabel: habit.name,
              message: `Created check-in reminder after missed day (${yesterdayKey}).`,
              timestamp: nowIso,
            });
          }
        }
      }
    }

    updatedRules.push(
      triggeredCount > 0
        ? { ...rule, runCount: rule.runCount + triggeredCount, lastRunAt: nowIso }
        : rule
    );
  }

  return {
    updatedTasks: Array.from(taskMap.values()),
    updatedProjects: Array.from(projectMap.values()),
    createdEvents,
    updatedRules,
    logs,
  };
}
