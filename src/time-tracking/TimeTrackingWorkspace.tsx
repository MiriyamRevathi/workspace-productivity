import React, { useEffect, useMemo, useState } from 'react';
import { Pause, Play, Plus, Square, Trash2 } from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import {
  computeDailyTrackedMinutes,
  computeElapsedSeconds,
  computeTimeByProject,
} from './timerService';
import {
  formatDurationSeconds,
  formatMinutesHuman,
  formatShortDate,
  formatTimeFromIso,
  toDateKey,
} from '../utils/dates';

export function TimeTrackingWorkspace() {
  const activeTimer = useWorkSphereStore((s) => s.activeTimer);
  const timeEntries = useWorkSphereStore((s) => s.timeEntries);
  const projects = useWorkSphereStore((s) => s.projects);
  const tasks = useWorkSphereStore((s) => s.tasks);

  const startTimer = useWorkSphereStore((s) => s.startTimer);
  const pauseTimer = useWorkSphereStore((s) => s.pauseTimer);
  const resumeTimer = useWorkSphereStore((s) => s.resumeTimer);
  const stopTimer = useWorkSphereStore((s) => s.stopTimer);
  const addManualTimeEntry = useWorkSphereStore((s) => s.addManualTimeEntry);
  const deleteTimeEntry = useWorkSphereStore((s) => s.deleteTimeEntry);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [taskId, setTaskId] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);

  // Manual entry form
  const [manualDesc, setManualDesc] = useState('');
  const [manualProjectId, setManualProjectId] = useState('');
  const [manualMinutes, setManualMinutes] = useState(45);
  const [manualDate, setManualDate] = useState(toDateKey());

  useEffect(() => {
    if (!activeTimer) {
      setElapsedSec(0);
      return;
    }
    setElapsedSec(computeElapsedSeconds(activeTimer));
    if (!activeTimer.isRunning) return;
    const id = window.setInterval(() => {
      setElapsedSec(computeElapsedSeconds(activeTimer));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  const distribution = useMemo(
    () => computeTimeByProject(timeEntries, projects),
    [timeEntries, projects]
  );
  const dailySeries = useMemo(() => computeDailyTrackedMinutes(timeEntries, 7), [timeEntries]);

  const totalSecondsAll = useMemo(
    () => timeEntries.reduce((acc, e) => acc + e.durationSeconds, 0),
    [timeEntries]
  );
  const todaySeconds = useMemo(() => {
    const today = toDateKey();
    return timeEntries
      .filter((e) => toDateKey(new Date(e.startTime)) === today)
      .reduce((acc, e) => acc + e.durationSeconds, 0);
  }, [timeEntries]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const taskObj = tasks.find((t) => t.id === taskId);
    await startTimer({
      description: description.trim() || taskObj?.title || 'Focused work session',
      projectId: projectId || taskObj?.projectId || null,
      taskId: taskId || null,
    });
    setDescription('');
  };

  const handleManualAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualDesc.trim() || manualMinutes <= 0) return;
    const start = new Date(`${manualDate}T10:00:00`);
    const end = new Date(start.getTime() + manualMinutes * 60 * 1000);
    await addManualTimeEntry({
      description: manualDesc.trim(),
      projectId: manualProjectId || null,
      taskId: null,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      durationSeconds: manualMinutes * 60,
      tags: ['manual'],
    });
    setManualDesc('');
    showToast('Manual time entry saved');
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      {/* Live Timer Bar */}
      <section className="ws-card ws-gradient-hero p-6">
        {activeTimer ? (
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div>
              <p className="text-xs font-semibold text-[#6D4CC3] dark:text-[#D1C1FF]">
                {activeTimer.isRunning ? 'Timer Active (Persists Across Reloads)' : 'Timer Paused'}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-[var(--ws-text)]">
                {activeTimer.description}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-3xl font-bold tabular-nums text-[var(--ws-text)]">
                {formatDurationSeconds(elapsedSec)}
              </span>
              {activeTimer.isRunning ? (
                <button
                  type="button"
                  onClick={() => pauseTimer()}
                  className="flex h-10 items-center gap-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-4 text-xs font-semibold text-[var(--ws-text)]"
                >
                  <Pause className="h-4 w-4 text-[#6D4CC3]" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => resumeTimer()}
                  className="flex h-10 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white"
                >
                  <Play className="h-4 w-4" />
                  <span>Resume</span>
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await stopTimer();
                  showToast('Time entry saved');
                }}
                className="flex h-10 items-center gap-1.5 rounded-xl bg-[#A63A50] px-4 text-xs font-semibold text-white hover:opacity-90"
              >
                <Square className="h-4 w-4" />
                <span>Stop & Save</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleStart} className="grid grid-cols-1 gap-3 lg:grid-cols-12">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What are you working on right now?"
              className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-4 py-2.5 text-sm text-[var(--ws-text)] lg:col-span-5"
            />
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 py-2.5 text-xs text-[var(--ws-text)] lg:col-span-3"
            >
              <option value="">Project (optional)</option>
              {projects
                .filter((p) => !p.archived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
            <select
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 py-2.5 text-xs text-[var(--ws-text)] lg:col-span-2"
            >
              <option value="">Task (optional)</option>
              {tasks
                .filter((t) => !t.archived && t.status !== 'done')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </select>
            <button
              type="submit"
              className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white hover:bg-[#5B3BB0] lg:col-span-2"
            >
              <Play className="h-4 w-4" />
              <span>Start Timer</span>
            </button>
          </form>
        )}
      </section>

      {/* Summary & Distribution Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="ws-card p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
                Weekly Tracked Hours
              </h3>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Today: {formatMinutesHuman(todaySeconds / 60)} · Total logged:{' '}
                {formatMinutesHuman(totalSecondsAll / 60)}
              </p>
            </div>
          </div>
          {(() => {
            const maxVal = Math.max(60, ...dailySeries.map((d) => d.minutes));
            return (
              <div className="grid grid-cols-7 gap-3 pt-2">
                {dailySeries.map((day) => {
                  const pct = Math.max(8, Math.round((day.minutes / maxVal) * 100));
                  return (
                    <div key={day.dateKey} className="flex flex-col items-center gap-1.5">
                      <span className="font-mono text-[11px] tabular-nums text-[var(--ws-text-secondary)]">
                        {day.minutes > 0 ? formatMinutesHuman(day.minutes) : '—'}
                      </span>
                      <div className="flex h-28 w-full items-end rounded-xl bg-[var(--ws-surface-soft)] p-1.5">
                        <div
                          className="w-full rounded-lg bg-[#6D4CC3]"
                          style={{ height: `${pct}%`, opacity: day.minutes > 0 ? 0.9 : 0.2 }}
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

        <section className="ws-card p-6 lg:col-span-5">
          <h3 className="font-display text-base font-bold text-[var(--ws-text)]">
            Time Distribution by Project
          </h3>
          <div className="mt-4 space-y-3.5">
            {distribution.length === 0 ? (
              <p className="text-sm text-[var(--ws-text-secondary)]">No time entries recorded yet.</p>
            ) : (
              distribution.map((item) => (
                <div key={item.projectName}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate font-medium text-[var(--ws-text)]">
                      {item.projectName}
                    </span>
                    <span className="font-mono tabular-nums text-[var(--ws-text-secondary)]">
                      {formatMinutesHuman(item.totalSeconds / 60)} ({item.percent}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--ws-surface-soft)]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${item.percent}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Manual Time Entry + History Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="ws-card p-6 lg:col-span-4">
          <h3 className="mb-4 font-display text-base font-bold text-[var(--ws-text)]">
            Log Manual Time
          </h3>
          <form onSubmit={handleManualAdd} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold">Activity Description</label>
              <input
                type="text"
                required
                value={manualDesc}
                onChange={(e) => setManualDesc(e.target.value)}
                placeholder="e.g., Client workshop prep"
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Project</label>
              <select
                value={manualProjectId}
                onChange={(e) => setManualProjectId(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                <option value="">General / Unassigned</option>
                {projects
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Minutes</label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Date</label>
                <input
                  type="date"
                  value={manualDate}
                  onChange={(e) => setManualDate(e.target.value)}
                  className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#6D4CC3] py-2.5 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Entry</span>
            </button>
          </form>
        </section>

        <section className="ws-card overflow-x-auto p-6 lg:col-span-8">
          <h3 className="mb-4 font-display text-base font-bold text-[var(--ws-text)]">
            Recent Time Entries ({timeEntries.length})
          </h3>
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--ws-border)] text-[var(--ws-text-secondary)]">
                <th className="pb-2.5">Description</th>
                <th className="pb-2.5">Project</th>
                <th className="pb-2.5">When</th>
                <th className="pb-2.5 text-right">Duration</th>
                <th className="pb-2.5 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ws-border)]">
              {timeEntries.slice(0, 15).map((entry) => {
                const project = projects.find((p) => p.id === entry.projectId);
                return (
                  <tr key={entry.id}>
                    <td className="py-3 font-medium text-[var(--ws-text)]">{entry.description}</td>
                    <td className="py-3 text-[var(--ws-text-secondary)]">{project?.name ?? 'General'}</td>
                    <td className="py-3 font-mono tabular-nums text-[var(--ws-text-secondary)]">
                      {formatShortDate(entry.startTime.slice(0, 10))} · {formatTimeFromIso(entry.startTime)}
                    </td>
                    <td className="py-3 text-right font-mono font-semibold tabular-nums text-[#6D4CC3] dark:text-[#D1C1FF]">
                      {formatDurationSeconds(entry.durationSeconds)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteTimeEntry(entry.id)}
                        aria-label="Delete time entry"
                        className="rounded-lg p-1 text-[var(--ws-text-secondary)] hover:text-[var(--ws-error-text)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
