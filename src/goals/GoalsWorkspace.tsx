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
                            await updateGoal(goal.id, {
                              milestones: updatedMilestones,
                              completionHistory: [
                                ...goal.completionHistory.filter((pt) => pt.date !== toDateKey()),
                                { date: toDateKey(), progress: nextProgress },
                              ],
                            });
                          }}
                          className="flex w-full items-center gap-2.5 text-left text-xs hover:text-[#6D4CC3]"
                        >
                          {ms.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ws-success-text)]" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-[var(--ws-text-secondary)]" />
                          )}
                          <span className={ms.completed ? 'line-through opacity-60' : ''}>
                            {ms.title}
                          </span>
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!newMsVal.trim()) return;
                        await updateGoal(goal.id, {
                          milestones: [
                            ...goal.milestones,
                            {
                              id: generateId('gms'),
                              title: newMsVal.trim(),
                              completed: false,
                              dueDate: null,
                            },
                          ],
                        });
                        setMilestoneInputs((prev) => ({ ...prev, [goal.id]: '' }));
                      }}
                      className="mt-3 flex gap-2"
                    >
                      <input
                        type="text"
                        value={newMsVal}
                        onChange={(e) =>
                          setMilestoneInputs((prev) => ({ ...prev, [goal.id]: e.target.value }))
                        }
                        placeholder="Add milestone..."
                        className="flex-1 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-1.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-[var(--ws-soft-lavender)] px-3 py-1.5 text-xs font-semibold text-[#6D4CC3]"
                      >
                        Add
                      </button>
                    </form>
                  </div>
                </div>

                {/* Linked Projects & Progress Sparkline */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--ws-border)] pt-3 text-xs text-[var(--ws-text-secondary)]">
                  <span>
                    Projects:{' '}
                    {linkedProjects.length > 0
                      ? linkedProjects.map((p) => p.name).join(', ')
                      : 'None linked'}
                  </span>
                  <span className="font-mono tabular-nums">
                    {goal.completionHistory.length} checkpoints logged
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Goal">
        <form onSubmit={handleCreateGoal} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Goal Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Complete Architecture Certification"
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Horizon</label>
              <select
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
              >
                <option value="short_term">Short-Term</option>
                <option value="long_term">Long-Term</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Target Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {projects.filter((p) => !p.archived).length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Link Projects</label>
              <div className="space-y-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-3">
                {projects
                  .filter((p) => !p.archived)
                  .map((p) => {
                    const checked = linkedProjectIds.includes(p.id);
                    return (
                      <label key={p.id} className="flex cursor-pointer items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setLinkedProjectIds((prev) =>
                              checked ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                            )
                          }
                          className="accent-[#6D4CC3]"
                        />
                        <span>{p.name}</span>
                      </label>
                    );
                  })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[var(--ws-border)] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-[var(--ws-border)] px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#6D4CC3] px-5 py-2 text-xs font-semibold text-white"
            >
              Create Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
