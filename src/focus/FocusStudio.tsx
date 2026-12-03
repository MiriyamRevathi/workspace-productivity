import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import type { FocusDistraction } from '../types/domain';
import { formatDurationSeconds, formatMinutesHuman, formatTimeFromIso, generateId, toDateKey } from '../utils/dates';

type FocusPhase = 'focus' | 'short_break' | 'long_break';
type AmbientMode = 'lavender_wave' | 'soft_paper' | 'dusk_plum';

export function FocusStudio() {
  const preferences = useWorkSphereStore((s) => s.preferences);
  const focusSessions = useWorkSphereStore((s) => s.focusSessions);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const recordFocusSession = useWorkSphereStore((s) => s.recordFocusSession);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [phase, setPhase] = useState<FocusPhase>('focus');
  const [focusDurationMins, setFocusDurationMins] = useState(preferences.pomodoroFocusMinutes);
  const [shortBreakMins, setShortBreakMins] = useState(preferences.pomodoroShortBreak);
  const [longBreakMins, setLongBreakMins] = useState(preferences.pomodoroLongBreak);
  const [remainingSec, setRemainingSec] = useState(preferences.pomodoroFocusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [sessionStartIso, setSessionStartIso] = useState<string | null>(null);

  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [ambientMode, setAmbientMode] = useState<AmbientMode>('lavender_wave');
  const [distractions, setDistractions] = useState<FocusDistraction[]>([]);
  const [distractionInput, setDistractionInput] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const totalPhaseSec =
    (phase === 'focus' ? focusDurationMins : phase === 'short_break' ? shortBreakMins : longBreakMins) * 60;

  // Ambient Canvas Animation (Strictly lavender, violet, pale pink, white)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (ambientMode === 'soft_paper') {
        ctx.fillStyle = '#F9F7FF';
        ctx.fillRect(0, 0, w, h);
        return;
      }

      const grad = ctx.createLinearGradient(0, 0, w, h);
      if (ambientMode === 'dusk_plum') {
        grad.addColorStop(0, '#29203F');
        grad.addColorStop(1, '#412B5B');
      } else {
        grad.addColorStop(0, '#EDE5FF');
        grad.addColorStop(0.55, '#F9F7FF');
        grad.addColorStop(1, '#FCE7F3');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Gentle harmonic lavender waves
      for (let layer = 0; layer < 3; layer += 1) {
        ctx.beginPath();
        const baseY = h * (0.58 + layer * 0.12);
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 14) {
          const y =
            baseY +
            Math.sin(x * 0.008 + t * (0.015 + layer * 0.005) + layer * 1.4) * (14 + layer * 4);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle =
          ambientMode === 'dusk_plum'
            ? `rgba(167, 139, 250, ${0.12 + layer * 0.06})`
            : `rgba(167, 139, 250, ${0.14 + layer * 0.06})`;
        ctx.fill();
      }

      t += 1;
      rafId = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [ambientMode]);

  // Countdown tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          if (phase === 'focus') {
            const taskObj = tasks.find((t) => t.id === selectedTaskId);
            void recordFocusSession({
              mode: focusDurationMins === 25 ? 'pomodoro' : 'custom',
              focusMinutes: focusDurationMins,
              breakMinutes: shortBreakMins,
              taskId: taskObj?.id ?? null,
              projectId: taskObj?.projectId ?? null,
              distractions,
              completed: true,
              startedAt: sessionStartIso ?? new Date().toISOString(),
              completedAt: new Date().toISOString(),
            });
            setDistractions([]);
            showToast(`Focus session complete (${focusDurationMins}m logged)`);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [
    running,
    phase,
    focusDurationMins,
    shortBreakMins,
    selectedTaskId,
    tasks,
    distractions,
    sessionStartIso,
    recordFocusSession,
    showToast,
  ]);

  const switchPhase = (nextPhase: FocusPhase) => {
    setRunning(false);
    setPhase(nextPhase);
    const mins =
      nextPhase === 'focus'
        ? focusDurationMins
        : nextPhase === 'short_break'
          ? shortBreakMins
          : longBreakMins;
    setRemainingSec(mins * 60);
  };

  const todayKey = toDateKey();
  const todayFocusMins = useMemo(
    () =>
      focusSessions
        .filter((s) => s.completed && toDateKey(new Date(s.completedAt)) === todayKey)
        .reduce((acc, s) => acc + s.focusMinutes, 0),
    [focusSessions, todayKey]
  );

  const goalPct = Math.min(
    100,
    Math.round((todayFocusMins / Math.max(1, preferences.dailyFocusGoalMinutes)) * 100)
  );

  const progressRatio = totalPhaseSec > 0 ? 1 - remainingSec / totalPhaseSec : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const isDarkAmbient = ambientMode === 'dusk_plum';

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main Focus Stage */}
        <section className="relative overflow-hidden rounded-2xl border border-[var(--ws-border)] xl:col-span-8">
          <canvas
            ref={canvasRef}
            width={900}
            height={520}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />

          <div
            className={`relative z-10 flex min-h-[470px] flex-col items-center justify-between p-7 text-center ${
              isDarkAmbient ? 'text-[#F4F0FF]' : 'text-[#29243A]'
            }`}
          >
            {/* Phase & Ambient Controls */}
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-xl bg-white/80 p-1 text-[#29243A] backdrop-blur-sm">
                {(
                  [
                    { id: 'focus', label: 'Focus' },
                    { id: 'short_break', label: 'Short Break' },
                    { id: 'long_break', label: 'Long Break' },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => switchPhase(p.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      phase === p.id ? 'bg-[#6D4CC3] text-white' : 'text-[#827B94]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1 rounded-xl bg-white/80 p-1 text-xs text-[#29243A] backdrop-blur-sm">
                {(
                  [
                    { id: 'lavender_wave', label: 'Lavender Wave' },
                    { id: 'soft_paper', label: 'Soft Paper' },
                    { id: 'dusk_plum', label: 'Dusk Plum' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAmbientMode(m.id)}
                    className={`rounded-lg px-2.5 py-1 font-medium ${
                      ambientMode === m.id ? 'bg-[#EDE5FF] text-[#6D4CC3]' : 'text-[#827B94]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* SVG Circular Timer */}
            <div className="my-4 flex flex-col items-center">
              <div className="relative flex h-60 w-60 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 240 240">
                  <circle
                    cx="120"
                    cy="120"
                    r={radius}
                    fill="none"
                    stroke={isDarkAmbient ? 'rgba(255,255,255,0.16)' : 'rgba(109,76,195,0.14)'}
                    strokeWidth="10"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r={radius}
                    fill="none"
                    stroke={isDarkAmbient ? '#B79CFF' : '#6D4CC3'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="font-mono text-5xl font-bold tabular-nums tracking-tight">
                    {formatDurationSeconds(remainingSec)}
                  </span>
                  <span className="mt-1 text-xs opacity-75 capitalize">
                    {phase.replace('_', ' ')}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (!running && !sessionStartIso) {
                      setSessionStartIso(new Date().toISOString());
                    }
                    setRunning(!running);
                  }}
                  className="flex h-11 items-center gap-2 rounded-xl bg-[#6D4CC3] px-6 text-sm font-semibold text-white shadow-md hover:bg-[#5B3BB0]"
                >
                  {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  <span>{running ? 'Pause' : 'Start Focus'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSessionStartIso(null);
                    setRemainingSec(totalPhaseSec);
                  }}
                  className="flex h-11 items-center gap-1.5 rounded-xl bg-white/85 px-4 text-xs font-semibold text-[#29243A] hover:bg-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset</span>
                </button>
                {phase === 'focus' && (
                  <button
                    type="button"
                    onClick={async () => {
                      setRunning(false);
                      const taskObj = tasks.find((t) => t.id === selectedTaskId);
                      await recordFocusSession({
                        mode: focusDurationMins === 25 ? 'pomodoro' : 'custom',
                        focusMinutes: focusDurationMins,
                        breakMinutes: shortBreakMins,
                        taskId: taskObj?.id ?? null,
                        projectId: taskObj?.projectId ?? null,
                        distractions,
                        completed: true,
                        startedAt: sessionStartIso ?? new Date().toISOString(),
                        completedAt: new Date().toISOString(),
                      });
                      setDistractions([]);
                      setSessionStartIso(null);
                      setRemainingSec(focusDurationMins * 60);
                      showToast(`Logged ${focusDurationMins}m focus session`);
                    }}
                    className="flex h-11 items-center gap-1.5 rounded-xl bg-white/85 px-4 text-xs font-semibold text-[#2E6B42] hover:bg-white"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Complete & Log</span>
                  </button>
                )}
              </div>
            </div>

            {/* Session Target & Custom Durations */}
            <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl bg-white/85 px-4 py-3 text-xs text-[#29243A] backdrop-blur-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-[#827B94]">Focus Task:</span>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="max-w-[240px] rounded-lg border border-[#EAE4F3] bg-white px-2.5 py-1 text-xs"
                >
                  <option value="">General deep work</option>
                  {tasks
                    .filter((t) => !t.archived && t.status !== 'done')
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex items-center gap-3 font-mono">
                <label className="flex items-center gap-1">
                  <span className="text-[#827B94]">Focus</span>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={focusDurationMins}
                    onChange={(e) => {
                      const val = Math.max(5, Number(e.target.value));
                      setFocusDurationMins(val);
                      if (phase === 'focus' && !running) setRemainingSec(val * 60);
                    }}
                    className="w-12 rounded-md border border-[#EAE4F3] px-1.5 py-0.5 text-center"
                  />
                  <span>m</span>
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-[#827B94]">Break</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={shortBreakMins}
                    onChange={(e) => {
                      const val = Math.max(1, Number(e.target.value));
                      setShortBreakMins(val);
                      if (phase === 'short_break' && !running) setRemainingSec(val * 60);
                    }}
                    className="w-12 rounded-md border border-[#EAE4F3] px-1.5 py-0.5 text-center"
                  />
                  <span>m</span>
                </label>
                <label className="flex items-center gap-1">
                  <span className="text-[#827B94]">Long</span>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={longBreakMins}
                    onChange={(e) => {
                      const val = Math.max(5, Number(e.target.value));
                      setLongBreakMins(val);
                      if (phase === 'long_break' && !running) setRemainingSec(val * 60);
                    }}
                    className="w-12 rounded-md border border-[#EAE4F3] px-1.5 py-0.5 text-center"
                  />
                  <span>m</span>
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side: Daily Focus Goal + Distraction Log + History */}
        <div className="space-y-5 xl:col-span-4">
          <section className="ws-card p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[var(--ws-text)]">
                Daily Focus Goal
              </h3>
              <span className="font-mono text-xs font-bold tabular-nums text-[#6D4CC3] dark:text-[#D1C1FF]">
                {goalPct}%
              </span>
            </div>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[var(--ws-text)]">
              {formatMinutesHuman(todayFocusMins)} /{' '}
              {formatMinutesHuman(preferences.dailyFocusGoalMinutes)}
            </p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--ws-surface-soft)]">
              <div
                className="h-full rounded-full ws-gradient-accent"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </section>

          <section className="ws-card p-5">
            <h3 className="font-display text-sm font-bold text-[var(--ws-text)]">
              Distraction Log
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ws-text-secondary)]">
              Park stray thoughts quickly without breaking flow.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!distractionInput.trim()) return;
                setDistractions((prev) => [
                  {
                    id: generateId('dis'),
                    note: distractionInput.trim(),
                    timestamp: new Date().toISOString(),
                  },
                  ...prev,
                ]);
                setDistractionInput('');
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={distractionInput}
                onChange={(e) => setDistractionInput(e.target.value)}
                placeholder="Log a distraction to review later..."
                className="flex-1 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-xl bg-[var(--ws-soft-lavender)] px-3 text-[#6D4CC3]"
                aria-label="Log distraction"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>
            <div className="mt-3 space-y-1.5">
              {distractions.length === 0 ? (
                <p className="text-xs text-[var(--ws-text-secondary)]">
                  Zero distractions captured in current session.
                </p>
              ) : (
                distractions.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-lg bg-[var(--ws-surface-soft)] px-3 py-1.5 text-xs"
                  >
                    <span>{d.note}</span>
                    <span className="font-mono text-[10px] text-[var(--ws-text-secondary)]">
                      {formatTimeFromIso(d.timestamp)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="ws-card p-5">
            <h3 className="mb-3 font-display text-sm font-bold text-[var(--ws-text)]">
              Recent Focus Sessions ({focusSessions.length})
            </h3>
            <div className="max-h-52 space-y-2.5 overflow-y-auto">
              {focusSessions.slice(0, 8).map((s) => {
                const proj = projects.find((p) => p.id === s.projectId);
                return (
                  <div
                    key={s.id}
                    className="flex items-center justify-between border-b border-[var(--ws-border)] pb-2 text-xs last:border-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[var(--ws-text)]">
                        {s.focusMinutes}m {s.mode.replace('_', ' ')}
                      </p>
                      <p className="truncate text-[11px] text-[var(--ws-text-secondary)]">
                        {proj?.name ?? 'General'} · {s.distractions.length} distractions
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ws-text-secondary)]">
                      {formatTimeFromIso(s.completedAt)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
