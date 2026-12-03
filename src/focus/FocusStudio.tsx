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
