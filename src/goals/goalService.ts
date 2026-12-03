import type { Goal, Project, Task } from '../types/domain';
import { computeProjectProgress } from '../projects/projectService';
import { generateId, toDateKey } from '../utils/dates';

export function createGoalEntity(partial: Partial<Goal> & { title: string; deadline: string }): Goal {
  const now = new Date().toISOString();
  return {
    id: partial.id ?? generateId('gol'),
    title: partial.title.trim(),
    description: partial.description ?? '',
    horizon: partial.horizon ?? 'short_term',
    status: partial.status ?? 'active',
    deadline: partial.deadline,
    milestones: partial.milestones ?? [],
    linkedProjectIds: partial.linkedProjectIds ?? [],
    linkedTaskIds: partial.linkedTaskIds ?? [],
    completionHistory: partial.completionHistory ?? [{ date: toDateKey(), progress: 0 }],
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  };
}

export interface GoalProgressResult {
  percent: number;
  completedMilestones: number;
  totalMilestones: number;
  completedLinkedTasks: number;
  totalLinkedTasks: number;
  linkedProjectsCount: number;
}

export function computeGoalProgress(
  goal: Goal,
  tasks: Task[],
  projects: Project[]
): GoalProgressResult {
  const totalMilestones = goal.milestones.length;
  const completedMilestones = goal.milestones.filter((m) => m.completed).length;

  const linkedTasks = tasks.filter((t) => goal.linkedTaskIds.includes(t.id) && !t.archived);
  const completedLinkedTasks = linkedTasks.filter((t) => t.status === 'done').length;

  const linkedProjects = projects.filter((p) => goal.linkedProjectIds.includes(p.id) && !p.archived);

  if (goal.status === 'achieved') {
    return {
      percent: 100,
      completedMilestones,
      totalMilestones,
      completedLinkedTasks,
      totalLinkedTasks: linkedTasks.length,
      linkedProjectsCount: linkedProjects.length,
    };
  }

  const componentScores: number[] = [];

  if (totalMilestones > 0) {
    componentScores.push((completedMilestones / totalMilestones) * 100);
  }
  if (linkedTasks.length > 0) {
    componentScores.push((completedLinkedTasks / linkedTasks.length) * 100);
  }
  if (linkedProjects.length > 0) {
    const projectAvg =
      linkedProjects.reduce((acc, p) => acc + computeProjectProgress(p, tasks).percent, 0) /
      linkedProjects.length;
    componentScores.push(projectAvg);
  }

  const percent =
    componentScores.length > 0
      ? Math.round(componentScores.reduce((a, b) => a + b, 0) / componentScores.length)
      : 0;

  return {
    percent,
    completedMilestones,
    totalMilestones,
    completedLinkedTasks,
    totalLinkedTasks: linkedTasks.length,
    linkedProjectsCount: linkedProjects.length,
  };
}
