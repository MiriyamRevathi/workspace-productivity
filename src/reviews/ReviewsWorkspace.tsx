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
