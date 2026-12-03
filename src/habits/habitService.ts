import type { Habit } from '../types/domain';
import { addDays, generateId, parseDateKey, toDateKey } from '../utils/dates';

export function createHabitEntity(partial: Partial<Habit> & { name: string }): Habit {
  return {
    id: partial.id ?? generateId('hab'),
    name: partial.name.trim(),
    description: partial.description ?? '',
    category: partial.category ?? 'Wellness',
    frequency: partial.frequency ?? 'daily',
    customDays: partial.customDays ?? [1, 2, 3, 4, 5],
    targetPerWeek: partial.targetPerWeek ?? 7,
    color: partial.color ?? '#6D4CC3',
    completions: partial.completions ?? {},
    archived: partial.archived ?? false,
    createdAt: partial.createdAt ?? new Date().toISOString(),
  };
}

export function isHabitScheduledForDate(habit: Habit, dateKey: string): boolean {
  if (habit.frequency === 'daily' || habit.frequency === 'weekly') return true;
  const day = parseDateKey(dateKey).getDay();
  return habit.customDays.includes(day);
}

export interface HabitStats {
  currentStreak: number;
  longestStreak: number;
  totalCompletions: number;
  completionRate30d: number;
  missedByWeekday: number[]; // index 0 = Sun ... 6 = Sat
}

export function computeHabitStats(habit: Habit, todayKey: string = toDateKey()): HabitStats {
  const completions = habit.completions;
  const totalCompletions = Object.values(completions).filter(Boolean).length;

  // Current streak counting backwards from today (if today isn't completed yet, allow streak ending yesterday)
  let currentStreak = 0;
  let cursor = completions[todayKey] ? todayKey : addDays(todayKey, -1);

  for (let i = 0; i < 365; i += 1) {
    if (!isHabitScheduledForDate(habit, cursor)) {
      cursor = addDays(cursor, -1);
      continue;
    }
    if (completions[cursor]) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  // Longest streak across the last 365 days
  let longestStreak = 0;
  let running = 0;
  for (let offset = 364; offset >= 0; offset -= 1) {
    const key = addDays(todayKey, -offset);
    if (!isHabitScheduledForDate(habit, key)) continue;
    if (completions[key]) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  // 30-day completion rate & missed-day weekday breakdown
  let scheduled30 = 0;
  let completed30 = 0;
  const missedByWeekday = [0, 0, 0, 0, 0, 0, 0];

  for (let offset = 29; offset >= 0; offset -= 1) {
    const key = addDays(todayKey, -offset);
    if (!isHabitScheduledForDate(habit, key)) continue;
    scheduled30 += 1;
    if (completions[key]) {
      completed30 += 1;
    } else if (offset > 0) {
      const dow = parseDateKey(key).getDay();
      missedByWeekday[dow] += 1;
    }
  }

  const completionRate30d = scheduled30 > 0 ? Math.round((completed30 / scheduled30) * 100) : 0;

  return {
    currentStreak,
    longestStreak,
    totalCompletions,
    completionRate30d,
    missedByWeekday,
  };
}

export interface HeatmapCell {
  dateKey: string;
  count: number;
  totalHabits: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

export function buildHabitHeatmap(
  habits: Habit[],
  weeks = 12,
  todayKey: string = toDateKey()
): HeatmapCell[] {
  const active = habits.filter((h) => !h.archived);
  const totalDays = weeks * 7;
  const cells: HeatmapCell[] = [];

  for (let offset = totalDays - 1; offset >= 0; offset -= 1) {
    const dateKey = addDays(todayKey, -offset);
    const totalHabits = active.length;
    const count = active.filter((h) => Boolean(h.completions[dateKey])).length;
    const ratio = totalHabits > 0 ? count / totalHabits : 0;

    let intensity: 0 | 1 | 2 | 3 | 4 = 0;
    if (ratio > 0 && ratio < 0.35) intensity = 1;
    else if (ratio >= 0.35 && ratio < 0.65) intensity = 2;
    else if (ratio >= 0.65 && ratio < 0.95) intensity = 3;
    else if (ratio >= 0.95) intensity = 4;

    cells.push({ dateKey, count, totalHabits, intensity });
  }

  return cells;
}
