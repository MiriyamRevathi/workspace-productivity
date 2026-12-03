import type { Project, Task } from '../types/domain';
import { diffDays, generateId, toDateKey } from '../utils/dates';

export function validateProjectInput(input: {
  name: string;
  startDate: string;
  endDate: string;
}): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!input.name.trim()) {
    errors.push('Project name is required.');
  }
  if (input.startDate && input.endDate && input.startDate > input.endDate) {
    errors.push('Project end date must be on or after start date.');
  }
  return { valid: errors.length === 0, errors };
}

export function createProjectEntity(partial: Partial<Project> & { name: string }): Project {
  const now = new Date().toISOString();
  const today = toDateKey();
  return {
    id: partial.id ?? generateId('prj'),
    name: partial.name.trim(),
    description: partial.description ?? '',
    status: partial.status ?? 'active',
    color: partial.color ?? '#6D4CC3',
    startDate: partial.startDate ?? today,
    endDate: partial.endDate ?? today,
    milestones: partial.milestones ?? [],
    dependencies: partial.dependencies ?? [],
    notes: partial.notes ?? '',
    archived: partial.archived ?? false,
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  };
}

export interface ProjectProgressSummary {
  totalTasks: number;
  completedTasks: number;
  overdueTasks: number;
  completedMilestones: number;
  totalMilestones: number;
  percent: number;
}

export function computeProjectProgress(
  project: Project,
  allTasks: Task[],
  todayKey: string = toDateKey()
): ProjectProgressSummary {
  const projectTasks = allTasks.filter((t) => t.projectId === project.id && !t.archived);
  const completedTasks = projectTasks.filter((t) => t.status === 'done').length;
  const overdueTasks = projectTasks.filter(
    (t) => t.status !== 'done' && t.dueDate !== null && t.dueDate < todayKey
  ).length;

  const totalMilestones = project.milestones.length;
  const completedMilestones = project.milestones.filter((m) => m.completed).length;

  const totalUnits = projectTasks.length + totalMilestones;
  const doneUnits = completedTasks + completedMilestones;

  let percent = 0;
  if (project.status === 'completed') {
    percent = 100;
  } else if (totalUnits > 0) {
    percent = Math.round((doneUnits / totalUnits) * 100);
  }

  return {
    totalTasks: projectTasks.length,
    completedTasks,
    overdueTasks,
    completedMilestones,
    totalMilestones,
    percent,
  };
}

export interface GanttBarLayout {
  id: string;
  label: string;
  color: string;
  startDate: string;
  endDate: string;
  leftPercent: number;
  widthPercent: number;
  progress: number;
}

export function buildGanttTimeline(
  projects: Project[],
  tasks: Task[]
): { windowStart: string; windowEnd: string; totalDays: number; bars: GanttBarLayout[] } {
  const active = projects.filter((p) => !p.archived);
  if (active.length === 0) {
    const today = toDateKey();
    return { windowStart: today, windowEnd: today, totalDays: 1, bars: [] };
  }

  const starts = active.map((p) => p.startDate).sort();
  const ends = active.map((p) => p.endDate).sort();
  const windowStart = starts[0];
  const windowEnd = ends[ends.length - 1];
  const totalDays = Math.max(1, diffDays(windowStart, windowEnd) + 1);

  const bars: GanttBarLayout[] = active.map((project) => {
    const offset = Math.max(0, diffDays(windowStart, project.startDate));
    const span = Math.max(1, diffDays(project.startDate, project.endDate) + 1);
    const summary = computeProjectProgress(project, tasks);
    return {
      id: project.id,
      label: project.name,
      color: project.color,
      startDate: project.startDate,
      endDate: project.endDate,
      leftPercent: (offset / totalDays) * 100,
      widthPercent: Math.max(4, (span / totalDays) * 100),
      progress: summary.percent,
    };
  });

  return { windowStart, windowEnd, totalDays, bars };
}
