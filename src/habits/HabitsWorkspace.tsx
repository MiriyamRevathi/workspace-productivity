import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { buildHabitHeatmap, computeHabitStats } from './habitService';
import { LAVENDER_PALETTE, type HabitFrequency } from '../types/domain';
import { EmptyState, Modal } from '../components/Modal';
import { addDays, toDateKey } from '../utils/dates';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function HabitsWorkspace() {
  const habits = useWorkSphereStore((s) => s.habits);
  const addHabit = useWorkSphereStore((s) => s.addHabit);
  const deleteHabit = useWorkSphereStore((s) => s.deleteHabit);
  const toggleHabitCompletion = useWorkSphereStore((s) => s.toggleHabitCompletion);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);

  // Create form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Focus');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [customDays, setCustomDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [color, setColor] = useState<string>(LAVENDER_PALETTE[0].hex);

  const todayKey = toDateKey();
  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  const categories = useMemo(
    () => Array.from(new Set(activeHabits.map((h) => h.category))),
    [activeHabits]
  );

  const filteredHabits = useMemo(
    () =>
      categoryFilter === 'all'
        ? activeHabits
        : activeHabits.filter((h) => h.category === categoryFilter),
    [activeHabits, categoryFilter]
  );

  const last7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6)),
    [todayKey]
  );

  const heatmap = useMemo(() => buildHabitHeatmap(activeHabits, 12, todayKey), [activeHabits, todayKey]);

  const aggregatedMissedByDay = useMemo(() => {
    const totals = [0, 0, 0, 0, 0, 0, 0];
    for (const h of activeHabits) {
      const stats = computeHabitStats(h, todayKey);
      stats.missedByWeekday.forEach((count, i) => {
        totals[i] += count;
      });
    }
    return totals;
  }, [activeHabits, todayKey]);

  const heatmapFill = (intensity: 0 | 1 | 2 | 3 | 4) => {
    switch (intensity) {
      case 0:
        return 'var(--ws-surface-soft)';
      case 1:
        return '#EDE5FF';
      case 2:
        return '#C8B2FF';
      case 3:
        return '#A78BFA';
      case 4:
        return '#6D4CC3';
    }
  };

  const handleCreateHabit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addHabit({
      name: name.trim(),
      description,
      category,
      frequency,
      customDays,
      color,
    });
    setName('');
    setDescription('');
    setModalOpen(false);
    showToast('Habit added');
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              categoryFilter === 'all'
                ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm'
                : 'text-[var(--ws-text-secondary)]'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                categoryFilter === cat
                  ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm'
                  : 'text-[var(--ws-text-secondary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
        >
          <Plus className="h-4 w-4" />
          <span>New Habit</span>
        </button>
      </div>

      {/* Habit 7-Day Matrix */}
      {filteredHabits.length === 0 ? (
        <EmptyState
          title="No habits tracked yet"
          description="Create daily or custom weekly habits to monitor streaks and consistency patterns."
          actionLabel="Create Habit"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <section className="ws-card overflow-x-auto p-5">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--ws-border)] text-xs font-semibold text-[var(--ws-text-secondary)]">
                <th className="pb-3 pr-4">Habit</th>
                {last7Days.map((dk) => {
                  const d = new Date(`${dk}T12:00:00`);
                  return (
                    <th key={dk} className="pb-3 text-center font-mono">
                      <div>{d.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                      <div className={dk === todayKey ? 'text-[#6D4CC3]' : ''}>{d.getDate()}</div>
                    </th>
                  );
                })}
                <th className="pb-3 text-right">Streak</th>
                <th className="pb-3 text-right">30d Rate</th>
                <th className="pb-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ws-border)]">
              {filteredHabits.map((habit) => {
                const stats = computeHabitStats(habit, todayKey);
                return (
                  <tr key={habit.id}>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: habit.color }}
                        />
                        <div>
                          <p className="text-sm font-semibold text-[var(--ws-text)]">{habit.name}</p>
                          <p className="text-xs text-[var(--ws-text-secondary)]">
                            {habit.category} · {habit.frequency}
                          </p>
                        </div>
                      </div>
                    </td>
                    {last7Days.map((dk) => {
                      const done = Boolean(habit.completions[dk]);
                      return (
                        <td key={dk} className="py-3.5 text-center">
                          <button
                            type="button"
                            onClick={() => toggleHabitCompletion(habit.id, dk)}
                            aria-label={`Toggle ${habit.name} on ${dk}`}
                            className={`mx-auto flex h-8 w-8 items-center justify-center rounded-xl border transition-all ${
                              done
                                ? 'border-transparent text-white shadow-sm'
                                : 'border-[var(--ws-border)] bg-[var(--ws-bg)] text-transparent hover:border-[#A78BFA]'
                            }`}
                            style={done ? { backgroundColor: habit.color } : undefined}
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-3.5 text-right font-mono text-xs tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#6D4CC3] dark:text-[#D1C1FF]">
                        <Flame className="h-3.5 w-3.5" />
                        {stats.currentStreak}d
                      </span>
                      <span className="block text-[10px] text-[var(--ws-text-secondary)]">
                        Best {stats.longestStreak}d
                      </span>
                    </td>
                    <td className="py-3.5 text-right font-mono text-xs font-semibold tabular-nums text-[var(--ws-text)]">
                      {stats.completionRate30d}%
                    </td>
