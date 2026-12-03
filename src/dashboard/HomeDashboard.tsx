import React, { useMemo } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  FileText,
  Flame,
  FolderKanban,
  Play,
  Plus,
  Target,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { useAnalyticsWorker } from '../analytics/useAnalyticsWorker';
import { computeProjectProgress } from '../projects/projectService';
import { computeHabitStats } from '../habits/habitService';
import { computeGoalProgress } from '../goals/goalService';
import { expandRecurringEvents } from '../calendar/calendarService';
import { isTaskOverdue, PRIORITY_ORDER } from '../tasks/taskService';
import {
  formatFullDate,
  formatMinutesHuman,
  formatShortDate,
  formatTimeFromIso,
  toDateKey,
} from '../utils/dates';

interface HomeDashboardProps {
  onQuickCreateTask: () => void;
}

export function HomeDashboard({ onQuickCreateTask }: HomeDashboardProps) {
  const preferences = useWorkSphereStore((s) => s.preferences);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const events = useWorkSphereStore((s) => s.events);
  const habits = useWorkSphereStore((s) => s.habits);
  const goals = useWorkSphereStore((s) => s.goals);
  const activities = useWorkSphereStore((s) => s.activities);

  const setActiveView = useWorkSphereStore((s) => s.setActiveView);
  const setSelectedTaskId = useWorkSphereStore((s) => s.setSelectedTaskId);
  const setSelectedProjectId = useWorkSphereStore((s) => s.setSelectedProjectId);
  const toggleTaskStatus = useWorkSphereStore((s) => s.toggleTaskStatus);
  const toggleHabitCompletion = useWorkSphereStore((s) => s.toggleHabitCompletion);
  const startTimer = useWorkSphereStore((s) => s.startTimer);

  const analytics = useAnalyticsWorker();
  const todayKey = toDateKey();

  const activeProjects = useMemo(() => projects.filter((p) => !p.archived), [projects]);
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const todaysPriorities = useMemo(() => {
    return tasks
      .filter((t) => !t.archived && t.status !== 'done')
      .filter((t) => t.dueDate === todayKey || isTaskOverdue(t, todayKey) || t.priority === 'urgent' || t.highlighted)
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority])
      .slice(0, 6);
  }, [tasks, todayKey]);

  const upcomingTasks = useMemo(() => {
    return tasks
      .filter((t) => !t.archived && t.status !== 'done' && t.dueDate && t.dueDate > todayKey)
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
      .slice(0, 5);
  }, [tasks, todayKey]);

  const upcomingEvents = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 4 * 86400000);
    return expandRecurringEvents(events, start, end).slice(0, 5);
  }, [events]);

  const completedHabitsToday = activeHabits.filter((h) => Boolean(h.completions[todayKey])).length;
  const bestStreak = useMemo(
    () =>
      activeHabits.reduce(
        (max, h) => Math.max(max, computeHabitStats(h, todayKey).currentStreak),
        0
      ),
    [activeHabits, todayKey]
  );

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 18) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const firstName = preferences.userName.split(' ')[0] || 'there';

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Welcome & Quick Actions Banner */}
      <section className="ws-card ws-gradient-hero p-6 lg:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
              {formatFullDate()}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[var(--ws-text)] lg:text-3xl">
              {greeting}, {firstName}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--ws-text-secondary)]">
              {todaysPriorities.length} priority {todaysPriorities.length === 1 ? 'task' : 'tasks'} queued today ·{' '}
              {completedHabitsToday} of {activeHabits.length} daily habits completed ·{' '}
              {formatMinutesHuman(analytics.todayFocusMinutes)} focused today
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onQuickCreateTask}
              className="flex h-10 items-center gap-2 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#5B3BB0] whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add Task</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('focus')}
              className="flex h-10 items-center gap-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-4 text-xs font-semibold text-[var(--ws-text)] transition-colors hover:border-[#A78BFA] whitespace-nowrap"
            >
              <Compass className="h-4 w-4 text-[#6D4CC3]" />
              <span>Focus Studio</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('notes')}
              className="flex h-10 items-center gap-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-4 text-xs font-semibold text-[var(--ws-text)] transition-colors hover:border-[#A78BFA] whitespace-nowrap"
            >
              <FileText className="h-4 w-4 text-[#6D4CC3]" />
              <span>Open Notes</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Derived KPI Summary Cells */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveView('tasks')}
          className="ws-card p-5 text-left transition-colors hover:border-[#A78BFA]"
        >
          <p className="text-xs font-medium text-[var(--ws-text-secondary)]">Task Completion</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--ws-text)]">
              {analytics.tasksCompleted}/{analytics.tasksTotal}
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#6D4CC3] dark:text-[#C8B2FF]">
              {analytics.completionRatePercent}%
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--ws-text-secondary)]">
            {analytics.tasksOverdue > 0
              ? `${analytics.tasksOverdue} overdue · ${analytics.tasksInProgress} in progress`
              : `${analytics.tasksInProgress} actively in progress`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('time')}
          className="ws-card p-5 text-left transition-colors hover:border-[#A78BFA]"
        >
          <p className="text-xs font-medium text-[var(--ws-text-secondary)]">Tracked & Focus Time</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--ws-text)]">
              {formatMinutesHuman(analytics.totalTrackedMinutes)}
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#6D4CC3] dark:text-[#C8B2FF]">
              {formatMinutesHuman(analytics.todayFocusMinutes)} focus
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--ws-text-secondary)]">
            Daily focus goal: {formatMinutesHuman(preferences.dailyFocusGoalMinutes)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('habits')}
          className="ws-card p-5 text-left transition-colors hover:border-[#A78BFA]"
        >
          <p className="text-xs font-medium text-[var(--ws-text-secondary)]">Habit Consistency</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--ws-text)]">
              {analytics.avgHabitCompletionRate}%
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ws-success-text)]">
              {bestStreak}d top streak
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--ws-text-secondary)]">
            {completedHabitsToday} of {activeHabits.length} completed today
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('goals')}
          className="ws-card p-5 text-left transition-colors hover:border-[#A78BFA]"
        >
          <p className="text-xs font-medium text-[var(--ws-text-secondary)]">Goal Progress</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold tabular-nums text-[var(--ws-text)]">
              {analytics.avgGoalProgress}%
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-[#6D4CC3] dark:text-[#C8B2FF]">
              {goals.length} active
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--ws-text-secondary)]">
            Derived from milestones & linked projects
          </p>
        </button>
      </section>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 7 Columns: Priorities, Projects, Weekly Productivity */}
        <div className="space-y-6 xl:col-span-7">
          {/* Today's Priorities */}
          <section className="ws-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                  Today&apos;s Priorities
                </h3>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Due today, overdue, or flagged urgent
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('tasks')}
                className="flex items-center gap-1 text-xs font-semibold text-[#6D4CC3] hover:underline whitespace-nowrap"
              >
                <span>All Tasks</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {todaysPriorities.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--ws-text-secondary)]">
                All priority tasks for today are complete.
              </p>
            ) : (
              <div className="divide-y divide-[var(--ws-border)]">
                {todaysPriorities.map((task) => {
                  const overdue = isTaskOverdue(task, todayKey);
                  const project = projects.find((p) => p.id === task.projectId);
                  return (
                    <div
                      key={task.id}
                      className="flex items-center justify-between gap-3 py-3 transition-colors"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => toggleTaskStatus(task.id, 'done')}
                          aria-label={`Mark ${task.title} complete`}
                          className="mt-0.5 shrink-0 text-[var(--ws-text-secondary)] hover:text-[#6D4CC3]"
                        >
                          <Circle className="h-4.5 w-4.5" />
                        </button>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedTaskId(task.id);
                              setActiveView('tasks');
                            }}
                            className="block truncate text-left text-sm font-medium text-[var(--ws-text)] hover:text-[#6D4CC3]"
                          >
                            {task.title}
                          </button>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--ws-text-secondary)]">
                            <span className="capitalize">{task.priority}</span>
                            {project && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{project.name}</span>
                              </>
                            )}
                            {task.dueDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className={overdue ? 'font-medium text-[var(--ws-error-text)]' : ''}>
                                  {overdue ? `Overdue (${formatShortDate(task.dueDate)})` : formatShortDate(task.dueDate)}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          startTimer({
                            taskId: task.id,
                            projectId: task.projectId,
                            description: task.title,
                          })
                        }
                        aria-label={`Start timer for ${task.title}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--ws-text-secondary)] transition-colors hover:bg-[var(--ws-soft-lavender)] hover:text-[#6D4CC3]"
                      >
                        <Play className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Project Progress */}
          <section className="ws-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-[#6D4CC3]" />
                <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                  Active Projects
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('projects')}
                className="flex items-center gap-1 text-xs font-semibold text-[#6D4CC3] hover:underline whitespace-nowrap"
              >
                <span>Open Projects</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-4">
              {activeProjects.slice(0, 4).map((project) => {
                const summary = computeProjectProgress(project, tasks, todayKey);
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(project.id);
                      setActiveView('projects');
                    }}
                    className="block w-full text-left group"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <span className="truncate text-sm font-semibold text-[var(--ws-text)] group-hover:text-[#6D4CC3]">
                        {project.name}
                      </span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ws-text)]">
                        {summary.percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--ws-surface-soft)]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${summary.percent}%`, backgroundColor: project.color }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
                      {summary.completedTasks}/{summary.totalTasks} tasks ·{' '}
                      {summary.completedMilestones}/{summary.totalMilestones} milestones · Target{' '}
                      {formatShortDate(project.endDate)}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 7-Day Productivity Sparkbar Chart (SVG) */}
          <section className="ws-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                  Weekly Momentum
                </h3>
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Tracked minutes & completed tasks over the past 7 days
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('analytics')}
                className="flex items-center gap-1 text-xs font-semibold text-[#6D4CC3] hover:underline whitespace-nowrap"
              >
                <span>Full Analytics</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {(() => {
              const maxMins = Math.max(60, ...analytics.weeklySeries.map((d) => d.trackedMinutes));
              return (
                <div className="grid grid-cols-7 gap-3 pt-2">
                  {analytics.weeklySeries.map((day) => {
                    const heightPct = Math.max(8, Math.round((day.trackedMinutes / maxMins) * 100));
                    return (
                      <div key={day.dateKey} className="flex flex-col items-center gap-2">
                        <span className="font-mono text-[11px] tabular-nums text-[var(--ws-text-secondary)]">
                          {day.trackedMinutes > 0 ? `${day.trackedMinutes}m` : '—'}
                        </span>
                        <div className="flex h-24 w-full items-end justify-center rounded-lg bg-[var(--ws-surface-soft)] p-1">
                          <div
                            className="w-full rounded-md transition-all"
                            style={{
                              height: `${heightPct}%`,
                              background:
                                day.dateKey === todayKey
                                  ? 'linear-gradient(180deg, #6D4CC3 0%, #A78BFA 100%)'
                                  : '#A78BFA',
                            }}
                          />
                        </div>
                        <span className="text-xs font-medium text-[var(--ws-text-secondary)]">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        </div>

        {/* Right 5 Columns: Calendar Preview, Daily Habits, Goals, Upcoming & Recent Activity */}
        <div className="space-y-6 xl:col-span-5">
          {/* Calendar Preview */}
          <section className="ws-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#6D4CC3]" />
                <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                  Upcoming Schedule
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('calendar')}
                className="text-xs font-semibold text-[#6D4CC3] hover:underline"
              >
                Calendar
              </button>
            </div>

            {upcomingEvents.length === 0 ? (
              <p className="py-4 text-sm text-[var(--ws-text-secondary)]">
                No upcoming events scheduled in the next 4 days.
              </p>
            ) : (
              <div className="divide-y divide-[var(--ws-border)]">
                {upcomingEvents.map((evt) => (
                  <div key={evt.instanceId} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--ws-text)]">{evt.title}</p>
                      <p className="text-xs text-[var(--ws-text-secondary)]">
                        {formatShortDate(evt.start.slice(0, 10))} · {formatTimeFromIso(evt.start)} –{' '}
                        {formatTimeFromIso(evt.end)}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium capitalize text-[var(--ws-text-secondary)]">
                      {evt.category}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Daily Habit Check-in */}
          <section className="ws-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#6D4CC3]" />
                <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                  Today&apos;s Habits
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('habits')}
                className="text-xs font-semibold text-[#6D4CC3] hover:underline"
              >
                Heatmap
              </button>
            </div>

            <div className="space-y-2.5">
              {activeHabits.slice(0, 5).map((habit) => {
                const done = Boolean(habit.completions[todayKey]);
                const stats = computeHabitStats(habit, todayKey);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => toggleHabitCompletion(habit.id, todayKey)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      done
                        ? 'border-[#8EBF9C]/60 bg-[#8EBF9C]/10'
                        : 'border-[var(--ws-border)] hover:border-[#A78BFA]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ws-success-text)]" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-[var(--ws-text-secondary)]" />
                      )}
                      <span className={`truncate text-sm font-medium ${done ? 'line-through opacity-75' : ''}`}>
                        {habit.name}
                      </span>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                      {stats.currentStreak}d
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Goal Progress */}
          <section className="ws-card p-6">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-[#6D4CC3]" />
                <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                  Goals Snapshot
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('goals')}
                className="text-xs font-semibold text-[#6D4CC3] hover:underline"
              >
                Manage
              </button>
            </div>

            <div className="space-y-3.5">
              {goals.slice(0, 3).map((goal) => {
                const prog = computeGoalProgress(goal, tasks, projects);
                return (
                  <div key={goal.id}>
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate font-medium text-[var(--ws-text)]">{goal.title}</span>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#6D4CC3] dark:text-[#C8B2FF]">
                        {prog.percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ws-surface-soft)]">
                      <div
                        className="h-full rounded-full bg-[#A78BFA]"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Upcoming Tasks + Recent Activity */}
          <section className="ws-card p-6">
            <div className="mb-3 flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#6D4CC3]" />
              <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                Upcoming & Recent Activity
              </h3>
            </div>

            {upcomingTasks.length > 0 && (
              <div className="mb-4 border-b border-[var(--ws-border)] pb-3">
                <p className="mb-2 text-xs font-semibold text-[var(--ws-text-secondary)]">
                  Next Due Tasks
                </p>
                <div className="space-y-1.5">
                  {upcomingTasks.slice(0, 3).map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-[var(--ws-text)]">{t.title}</span>
                      <span className="shrink-0 font-mono tabular-nums text-[var(--ws-text-secondary)]">
                        {formatShortDate(t.dueDate)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {activities.slice(0, 5).map((act) => (
                <div key={act.id} className="flex items-start justify-between gap-3 text-xs">
                  <span className="text-[var(--ws-text)]">{act.summary}</span>
                  <span className="shrink-0 font-mono tabular-nums text-[var(--ws-text-secondary)]">
                    {formatTimeFromIso(act.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
