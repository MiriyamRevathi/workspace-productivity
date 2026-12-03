import React, { useMemo, useState } from 'react';
import { CheckCircle2, Circle, Plus, Target, Trash2 } from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { computeGoalProgress } from './goalService';
import type { GoalHorizon, GoalStatus } from '../types/domain';
import { EmptyState, Modal } from '../components/Modal';
import { addDays, formatShortDate, generateId, toDateKey } from '../utils/dates';

export function GoalsWorkspace() {
  const goals = useWorkSphereStore((s) => s.goals);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);

  const addGoal = useWorkSphereStore((s) => s.addGoal);
  const updateGoal = useWorkSphereStore((s) => s.updateGoal);
  const deleteGoal = useWorkSphereStore((s) => s.deleteGoal);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [horizonFilter, setHorizonFilter] = useState<'all' | GoalHorizon>('all');
  const [modalOpen, setModalOpen] = useState(false);

  // Create form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [horizon, setHorizon] = useState<GoalHorizon>('short_term');
  const [deadline, setDeadline] = useState(addDays(toDateKey(), 30));
  const [linkedProjectIds, setLinkedProjectIds] = useState<string[]>([]);
  const [milestoneInputs, setMilestoneInputs] = useState<Record<string, string>>({});

  const visibleGoals = useMemo(
    () => (horizonFilter === 'all' ? goals : goals.filter((g) => g.horizon === horizonFilter)),
    [goals, horizonFilter]
  );

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addGoal({
      title: title.trim(),
      description,
      horizon,
      deadline,
      linkedProjectIds,
    });
    setTitle('');
    setDescription('');
    setLinkedProjectIds([]);
    setModalOpen(false);
    showToast('Goal created');
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
          {(
            [
              { id: 'all', label: 'All Goals' },
              { id: 'short_term', label: 'Short-Term' },
              { id: 'long_term', label: 'Long-Term' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setHorizonFilter(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                horizonFilter === tab.id
                  ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm'
                  : 'text-[var(--ws-text-secondary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex h-9 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
        >
          <Plus className="h-4 w-4" />
          <span>New Goal</span>
        </button>
      </div>

      {visibleGoals.length === 0 ? (
        <EmptyState
          title="No goals defined"
          description="Set short-term and long-term goals linked to projects and milestones to measure real execution progress."
          actionLabel="Create Goal"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {visibleGoals.map((goal) => {
            const prog = computeGoalProgress(goal, tasks, projects);
            const linkedProjects = projects.filter((p) => goal.linkedProjectIds.includes(p.id));
            const newMsVal = milestoneInputs[goal.id] ?? '';

            return (
              <article key={goal.id} className="ws-card flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[var(--ws-text-secondary)]">
                        {goal.horizon === 'long_term' ? 'Long-Term Goal' : 'Short-Term Goal'} · Target{' '}
                        {formatShortDate(goal.deadline)}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-bold text-[var(--ws-text)]">
                        {goal.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={goal.status}
                        onChange={(e) =>
                          updateGoal(goal.id, { status: e.target.value as GoalStatus })
                        }
                        aria-label="Goal status"
                        className="rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2 py-1 text-xs"
                      >
                        <option value="active">Active</option>
                        <option value="achieved">Achieved</option>
                        <option value="paused">Paused</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteGoal(goal.id)}
                        aria-label={`Delete goal ${goal.title}`}
                        className="rounded-lg p-1.5 text-[var(--ws-text-secondary)] hover:bg-[#FCE7F3] hover:text-[var(--ws-error-text)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="mt-2 text-sm text-[var(--ws-text-secondary)]">{goal.description}</p>
                  )}

                  {/* Computed Progress Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[var(--ws-text-secondary)]">
                        Overall Progress
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#6D4CC3] dark:text-[#D1C1FF]">
                        {prog.percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--ws-surface-soft)]">
                      <div
                        className="h-full rounded-full ws-gradient-accent transition-all"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--ws-text-secondary)]">
                      {prog.completedMilestones}/{prog.totalMilestones} milestones ·{' '}
                      {prog.completedLinkedTasks}/{prog.totalLinkedTasks} linked tasks ·{' '}
                      {prog.linkedProjectsCount} linked projects
                    </p>
                  </div>

                  {/* Milestones */}
                  <div className="mt-5 border-t border-[var(--ws-border)] pt-4">
                    <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-[var(--ws-text)]">
                      <Target className="h-3.5 w-3.5 text-[#6D4CC3]" />
                      <span>Milestones</span>
                    </h4>
                    <div className="space-y-2">
                      {goal.milestones.map((ms) => (
                        <button
                          key={ms.id}
                          type="button"
                          onClick={async () => {
                            const updatedMilestones = goal.milestones.map((m) =>
                              m.id === ms.id ? { ...m, completed: !m.completed } : m
                            );
                            const nextProgress = computeGoalProgress(
                              { ...goal, milestones: updatedMilestones },
                              tasks,
                              projects
                            ).percent;
