import type { ActiveTimer, Project, TimeEntry } from '../types/domain';
import { addDays, generateId, toDateKey } from '../utils/dates';

/**
 * Computes exact elapsed seconds for an active timer, resilient to browser reloads and tab suspension.
 */
export function computeElapsedSeconds(timer: ActiveTimer | null, nowMs: number = Date.now()): number {
  if (!timer) return 0;
  if (!timer.isRunning || timer.startedAt === null) {
    return Math.max(0, Math.floor(timer.accumulatedSeconds));
  }
  const deltaSec = Math.max(0, (nowMs - timer.startedAt) / 1000);
  return Math.floor(timer.accumulatedSeconds + deltaSec);
}

export function startNewTimer(params: {
  taskId?: string | null;
  projectId?: string | null;
  description: string;
  nowMs?: number;
}): ActiveTimer {
  return {
    id: 'active_timer_singleton',
    taskId: params.taskId ?? null,
    projectId: params.projectId ?? null,
    description: params.description.trim() || 'Focused work session',
    startedAt: params.nowMs ?? Date.now(),
    accumulatedSeconds: 0,
    isRunning: true,
  };
}

export function pauseTimerState(timer: ActiveTimer, nowMs: number = Date.now()): ActiveTimer {
  if (!timer.isRunning) return timer;
  return {
    ...timer,
    accumulatedSeconds: computeElapsedSeconds(timer, nowMs),
    startedAt: null,
    isRunning: false,
  };
}

export function resumeTimerState(timer: ActiveTimer, nowMs: number = Date.now()): ActiveTimer {
  if (timer.isRunning) return timer;
  return {
    ...timer,
    startedAt: nowMs,
    isRunning: true,
  };
}

export function finalizeTimerToEntry(timer: ActiveTimer, nowMs: number = Date.now()): TimeEntry {
  const durationSeconds = Math.max(1, computeElapsedSeconds(timer, nowMs));
  const endIso = new Date(nowMs).toISOString();
  const startIso = new Date(nowMs - durationSeconds * 1000).toISOString();
  return {
    id: generateId('tim'),
    taskId: timer.taskId,
    projectId: timer.projectId,
    description: timer.description,
    startTime: startIso,
    endTime: endIso,
    durationSeconds,
    manual: false,
    tags: [],
    createdAt: endIso,
  };
}

export interface ProjectTimeDistributionItem {
  projectId: string | null;
  projectName: string;
  color: string;
  totalSeconds: number;
  percent: number;
}

export function computeTimeByProject(
  entries: TimeEntry[],
  projects: Project[]
): ProjectTimeDistributionItem[] {
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const totals = new Map<string, number>();

  for (const entry of entries) {
    const key = entry.projectId ?? '__unassigned__';
    totals.set(key, (totals.get(key) ?? 0) + entry.durationSeconds);
  }

  const grandTotal = Array.from(totals.values()).reduce((a, b) => a + b, 0);
  const items: ProjectTimeDistributionItem[] = [];

  for (const [key, totalSeconds] of totals.entries()) {
    const project = key === '__unassigned__' ? null : projectMap.get(key) ?? null;
    items.push({
      projectId: project?.id ?? null,
      projectName: project?.name ?? 'General / Unassigned',
      color: project?.color ?? '#A78BFA',
      totalSeconds,
      percent: grandTotal > 0 ? Math.round((totalSeconds / grandTotal) * 100) : 0,
    });
  }

  return items.sort((a, b) => b.totalSeconds - a.totalSeconds);
}

export function computeDailyTrackedMinutes(
  entries: TimeEntry[],
  days = 7,
  todayKey: string = toDateKey()
): { dateKey: string; label: string; minutes: number }[] {
  const buckets = new Map<string, number>();
  for (let i = days - 1; i >= 0; i -= 1) {
    buckets.set(addDays(todayKey, -i), 0);
  }

  for (const entry of entries) {
    const key = toDateKey(new Date(entry.startTime));
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + entry.durationSeconds / 60);
    }
  }

  return Array.from(buckets.entries()).map(([dateKey, mins]) => {
    const d = new Date(`${dateKey}T12:00:00`);
    return {
      dateKey,
      label: d.toLocaleDateString('en-US', { weekday: 'short' }),
      minutes: Math.round(mins),
    };
  });
}
