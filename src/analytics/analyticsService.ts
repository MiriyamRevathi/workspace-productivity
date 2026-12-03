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

