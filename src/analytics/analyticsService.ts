import type {
  FocusSession,
  Goal,
  Habit,
  Priority,
  Project,
  Task,
  TaskStatus,
  TimeEntry,
} from '../types/domain';
import { computeGoalProgress } from '../goals/goalService';
import { computeHabitStats } from '../habits/habitService';
import { computeTimeByProject, type ProjectTimeDistributionItem } from '../time-tracking/timerService';
import { isTaskOverdue } from '../tasks/taskService';
import { addDays, toDateKey } from '../utils/dates';

export interface AnalyticsInput {
  tasks: Task[];
  projects: Project[];
  habits: Habit[];
  goals: Goal[];
  timeEntries: TimeEntry[];
  focusSessions: FocusSession[];
  todayKey?: string;
}

export interface DailyProductivityPoint {
  dateKey: string;
  label: string;
  tasksCompleted: number;
  focusMinutes: number;
  trackedMinutes: number;
  habitsCompleted: number;
}

export interface MonthlyTrendPoint {
  weekLabel: string;
  completedTasks: number;
  trackedHours: number;
}

export interface FullAnalyticsReport {
  tasksTotal: number;
  tasksCompleted: number;
  tasksOverdue: number;
  tasksInProgress: number;
  completionRatePercent: number;
  totalFocusMinutes: number;
  todayFocusMinutes: number;
  totalTrackedMinutes: number;
  avgHabitCompletionRate: number;
  avgGoalProgress: number;
  projectTimeDistribution: ProjectTimeDistributionItem[];
  weeklySeries: DailyProductivityPoint[];
  monthlyTrends: MonthlyTrendPoint[];
  workloadByPriority: Record<Priority, number>;
  workloadByStatus: Record<TaskStatus, number>;
}

export function computeFullAnalytics(input: AnalyticsInput): FullAnalyticsReport {
  const todayKey = input.todayKey ?? toDateKey();
  const activeTasks = input.tasks.filter((t) => !t.archived);
  const tasksTotal = activeTasks.length;
  const tasksCompleted = activeTasks.filter((t) => t.status === 'done').length;
  const tasksOverdue = activeTasks.filter((t) => isTaskOverdue(t, todayKey)).length;
  const tasksInProgress = activeTasks.filter((t) => t.status === 'in_progress').length;
  const completionRatePercent = tasksTotal > 0 ? Math.round((tasksCompleted / tasksTotal) * 100) : 0;

  const totalFocusMinutes = input.focusSessions
    .filter((s) => s.completed)
    .reduce((acc, s) => acc + s.focusMinutes, 0);

  const todayFocusMinutes = input.focusSessions
    .filter((s) => s.completed && toDateKey(new Date(s.completedAt)) === todayKey)
    .reduce((acc, s) => acc + s.focusMinutes, 0);

  const totalTrackedMinutes = Math.round(
    input.timeEntries.reduce((acc, e) => acc + e.durationSeconds, 0) / 60
  );

  const activeHabits = input.habits.filter((h) => !h.archived);
  const avgHabitCompletionRate =
    activeHabits.length > 0
      ? Math.round(
          activeHabits.reduce((acc, h) => acc + computeHabitStats(h, todayKey).completionRate30d, 0) /
            activeHabits.length
        )
      : 0;

  const avgGoalProgress =
    input.goals.length > 0
      ? Math.round(
          input.goals.reduce(
            (acc, g) => acc + computeGoalProgress(g, input.tasks, input.projects).percent,
            0
          ) / input.goals.length
        )
      : 0;

  const projectTimeDistribution = computeTimeByProject(input.timeEntries, input.projects);

  // Weekly 7-day series
  const weeklySeries: DailyProductivityPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dateKey = addDays(todayKey, -offset);
    const label = new Date(`${dateKey}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });

    const doneCount = activeTasks.filter(
      (t) => t.completedAt && toDateKey(new Date(t.completedAt)) === dateKey
    ).length;

    const focusMins = input.focusSessions
      .filter((s) => s.completed && toDateKey(new Date(s.completedAt)) === dateKey)
      .reduce((acc, s) => acc + s.focusMinutes, 0);

    const trackedMins = Math.round(
      input.timeEntries
        .filter((e) => toDateKey(new Date(e.startTime)) === dateKey)
        .reduce((acc, e) => acc + e.durationSeconds, 0) / 60
    );

    const habitsDone = activeHabits.filter((h) => Boolean(h.completions[dateKey])).length;

    weeklySeries.push({
      dateKey,
      label,
      tasksCompleted: doneCount,
      focusMinutes: focusMins,
      trackedMinutes: trackedMins,
      habitsCompleted: habitsDone,
    });
  }

  // Monthly 4-week rolling trend
  const monthlyTrends: MonthlyTrendPoint[] = [];
  for (let w = 3; w >= 0; w -= 1) {
    const endOffset = w * 7;
    const startOffset = endOffset + 6;
    const startKey = addDays(todayKey, -startOffset);
    const endKey = addDays(todayKey, -endOffset);

    const completedInWeek = activeTasks.filter((t) => {
      if (!t.completedAt) return false;
      const k = toDateKey(new Date(t.completedAt));
      return k >= startKey && k <= endKey;
    }).length;

    const trackedSecs = input.timeEntries
      .filter((e) => {
        const k = toDateKey(new Date(e.startTime));
        return k >= startKey && k <= endKey;
      })
      .reduce((acc, e) => acc + e.durationSeconds, 0);

    monthlyTrends.push({
      weekLabel: w === 0 ? 'This Week' : `${w}w ago`,
      completedTasks: completedInWeek,
      trackedHours: Number((trackedSecs / 3600).toFixed(1)),
    });
  }

  const workloadByPriority: Record<Priority, number> = {
    urgent: 0,
    high: 0,
    medium: 0,
    low: 0,
  };
  const workloadByStatus: Record<TaskStatus, number> = {
    backlog: 0,
    todo: 0,
    in_progress: 0,
    review: 0,
    done: 0,
  };

  for (const t of activeTasks) {
    workloadByStatus[t.status] += 1;
    if (t.status !== 'done') {
      workloadByPriority[t.priority] += 1;
    }
  }

  return {
    tasksTotal,
    tasksCompleted,
    tasksOverdue,
    tasksInProgress,
    completionRatePercent,
    totalFocusMinutes,
    todayFocusMinutes,
    totalTrackedMinutes,
    avgHabitCompletionRate,
    avgGoalProgress,
    projectTimeDistribution,
    weeklySeries,
    monthlyTrends,
    workloadByPriority,
    workloadByStatus,
  };
}
