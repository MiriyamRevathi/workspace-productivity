import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, ClipboardCheck, Save, Trash2 } from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { computeGoalProgress } from '../goals/goalService';
import type { ReviewPeriodType } from '../types/domain';
import {
  addDays,
  formatShortDate,
  getMonthPeriodKey,
  getWeekPeriodKey,
  toDateKey,
} from '../utils/dates';

export function ReviewsWorkspace() {
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const goals = useWorkSphereStore((s) => s.goals);
  const reviews = useWorkSphereStore((s) => s.reviews);

  const updateTask = useWorkSphereStore((s) => s.updateTask);
  const saveReview = useWorkSphereStore((s) => s.saveReview);
  const deleteReview = useWorkSphereStore((s) => s.deleteReview);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [periodType, setPeriodType] = useState<ReviewPeriodType>('weekly');
  const [wins, setWins] = useState('');
  const [challenges, setChallenges] = useState('');
  const [focusNext, setFocusNext] = useState('');
  const [rating, setRating] = useState(4);

  const todayKey = toDateKey();
  const periodKey =
    periodType === 'daily'
      ? todayKey
      : periodType === 'weekly'
        ? getWeekPeriodKey()
        : getMonthPeriodKey();

  const windowStartKey =
    periodType === 'daily'
      ? todayKey
      : periodType === 'weekly'
        ? addDays(todayKey, -6)
        : addDays(todayKey, -29);

  const completedInPeriod = useMemo(
    () =>
      tasks.filter(
        (t) =>
          !t.archived &&
          t.status === 'done' &&
          t.completedAt &&
          toDateKey(new Date(t.completedAt)) >= windowStartKey
      ),
    [tasks, windowStartKey]
  );

  const unfinishedWork = useMemo(
    () =>
      tasks.filter(
        (t) => !t.archived && t.status !== 'done' && t.dueDate && t.dueDate <= todayKey
      ),
    [tasks, todayKey]
  );

  const upcomingDeadlines = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            !t.archived &&
            t.status !== 'done' &&
            t.dueDate &&
            t.dueDate > todayKey &&
            t.dueDate <= addDays(todayKey, 14)
        )
        .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '')),
    [tasks, todayKey]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveReview({
      type: periodType,
      periodKey,
      wins,
      challenges,
      focusNext,
      rating,
      completedTaskCount: completedInPeriod.length,
      unfinishedTaskCount: unfinishedWork.length,
    });
    setWins('');
    setChallenges('');
    setFocusNext('');
    showToast(`Saved ${periodType} review (${periodKey})`);
  };

  return (
    <div className="mx-auto max-w-[1380px] space-y-6">
      {/* Period Selector */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
          {(['daily', 'weekly', 'monthly'] as ReviewPeriodType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setPeriodType(type)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize ${
                periodType === type
                  ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm'
                  : 'text-[var(--ws-text-secondary)]'
              }`}
            >
              {type} Review
            </button>
          ))}
        </div>

        <span className="font-mono text-xs font-semibold text-[var(--ws-text-secondary)]">
          Period: {periodKey}
        </span>
      </div>

      {/* Auto-Aggregated Summaries */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <section className="ws-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--ws-text)]">
              Completed Summary
            </h3>
            <span className="font-mono text-xs font-bold tabular-nums text-[var(--ws-success-text)]">
              {completedInPeriod.length} done
            </span>
          </div>
          {completedInPeriod.length === 0 ? (
            <p className="text-xs text-[var(--ws-text-secondary)]">
              No tasks completed in this review window yet.
            </p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {completedInPeriod.map((t) => (
                <div key={t.id} className="flex items-center gap-2 text-xs text-[var(--ws-text)]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--ws-success-text)]" />
                  <span className="truncate">{t.title}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ws-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--ws-text)]">
              Unfinished Work Rollover
            </h3>
            <span className="font-mono text-xs font-bold tabular-nums text-[var(--ws-warning-text)]">
              {unfinishedWork.length} open
            </span>
          </div>
          {unfinishedWork.length === 0 ? (
            <p className="text-xs text-[var(--ws-text-secondary)]">
              Clean slate — no overdue or unresolved tasks due today.
            </p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {unfinishedWork.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-[var(--ws-text)]">{t.title}</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await updateTask(t.id, { dueDate: addDays(todayKey, 1) });
                      showToast(`Rolled "${t.title}" to tomorrow`);
                    }}
                    className="shrink-0 font-semibold text-[#6D4CC3] hover:underline"
                  >
                    +1 Day
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="ws-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[var(--ws-text)]">
              Upcoming Deadlines (14d)
            </h3>
            <Calendar className="h-4 w-4 text-[#6D4CC3]" />
          </div>
          {upcomingDeadlines.length === 0 ? (
            <p className="text-xs text-[var(--ws-text-secondary)]">
              No deadlines coming up in the next two weeks.
            </p>
          ) : (
            <div className="max-h-48 space-y-2 overflow-y-auto">
              {upcomingDeadlines.map((t) => (
                <div key={t.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-[var(--ws-text)]">{t.title}</span>
                  <span className="shrink-0 font-mono tabular-nums text-[var(--ws-text-secondary)]">
                    {formatShortDate(t.dueDate)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Reflection Form + Goal Assessment & Saved Reviews */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="ws-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-[#6D4CC3]" />
            <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
              Guided {periodType.charAt(0).toUpperCase() + periodType.slice(1)} Reflection
            </h3>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Key Wins & Completed Outcomes
              </label>
              <textarea
                rows={3}
                required
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                placeholder="What moved the needle most during this period?"
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Friction Points & Bottlenecks
              </label>
              <textarea
                rows={2}
                value={challenges}
                onChange={(e) => setChallenges(e.target.value)}
                placeholder="Where did energy or focus slip?"
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Top Priorities for Next Period
              </label>
              <textarea
                rows={2}
                value={focusNext}
                onChange={(e) => setFocusNext(e.target.value)}
                placeholder="Define 1–3 concrete outcomes to protect next."
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--ws-border)] pt-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-[var(--ws-text-secondary)]">Energy Rating:</span>
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className={`h-8 w-8 rounded-lg font-mono text-xs font-bold ${
                      rating === num
                        ? 'bg-[#6D4CC3] text-white'
                        : 'border border-[var(--ws-border)] text-[var(--ws-text-secondary)]'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                className="flex h-10 items-center gap-2 rounded-xl bg-[#6D4CC3] px-5 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
              >
                <Save className="h-4 w-4" />
                <span>Save Review</span>
              </button>
            </div>
          </form>
        </section>

        <div className="space-y-6 lg:col-span-5">
          {/* Goal Assessment */}
          <section className="ws-card p-6">
            <h3 className="mb-3 font-display text-base font-bold text-[var(--ws-text)]">
              Goal Assessment
            </h3>
            <div className="space-y-3">
              {goals.map((g) => {
                const prog = computeGoalProgress(g, tasks, projects);
                return (
                  <div key={g.id}>
                    <div className="flex justify-between text-xs">
                      <span className="truncate font-medium">{g.title}</span>
                      <span className="font-mono font-semibold tabular-nums text-[#6D4CC3] dark:text-[#C8B2FF]">
                        {prog.percent}%
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ws-surface-soft)]">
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

          {/* Review Archive */}
          <section className="ws-card p-6">
            <h3 className="mb-3 font-display text-base font-bold text-[var(--ws-text)]">
              Saved Reviews ({reviews.length})
            </h3>
            <div className="max-h-72 space-y-3 overflow-y-auto">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-soft)] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold capitalize text-[var(--ws-text)]">
                      {rev.type} · {rev.periodKey}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[#6D4CC3]">
                        {rev.rating}/5
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteReview(rev.id)}
                        aria-label="Delete review"
                        className="text-[var(--ws-text-secondary)] hover:text-[var(--ws-error-text)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-1.5 text-[var(--ws-text)]">{rev.wins}</p>
                  {rev.focusNext && (
                    <p className="mt-1 text-[var(--ws-text-secondary)]">Next: {rev.focusNext}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
