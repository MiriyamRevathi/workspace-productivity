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
