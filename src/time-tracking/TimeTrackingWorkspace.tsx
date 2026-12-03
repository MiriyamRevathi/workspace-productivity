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

