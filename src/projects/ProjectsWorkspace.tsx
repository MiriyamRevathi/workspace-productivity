import React, { useMemo, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Circle,
  FolderKanban,
  GanttChart,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import {
  buildGanttTimeline,
  computeProjectProgress,
  validateProjectInput,
} from './projectService';
import { LAVENDER_PALETTE, type Project, type ProjectStatus } from '../types/domain';
import { EmptyState, Modal } from '../components/Modal';
import { TaskFormModal } from '../tasks/TaskFormModal';
import { addDays, formatShortDate, generateId, toDateKey } from '../utils/dates';

export function ProjectsWorkspace() {
  const projects = useWorkSphereStore((s) => s.projects);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const selectedProjectId = useWorkSphereStore((s) => s.selectedProjectId);
  const setSelectedProjectId = useWorkSphereStore((s) => s.setSelectedProjectId);
  const setSelectedTaskId = useWorkSphereStore((s) => s.setSelectedTaskId);
  const setActiveView = useWorkSphereStore((s) => s.setActiveView);

  const addProject = useWorkSphereStore((s) => s.addProject);
  const updateProject = useWorkSphereStore((s) => s.updateProject);
  const deleteProject = useWorkSphereStore((s) => s.deleteProject);
  const toggleTaskStatus = useWorkSphereStore((s) => s.toggleTaskStatus);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [tab, setTab] = useState<'overview' | 'gantt'>('overview');
  const [showArchived, setShowArchived] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  // Project create form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('active');
  const [color, setColor] = useState<string>(LAVENDER_PALETTE[0].hex);
  const [startDate, setStartDate] = useState(toDateKey());
  const [endDate, setEndDate] = useState(addDays(toDateKey(), 21));
  const [formErrors, setFormErrors] = useState<string[]>([]);

  // Detail milestone add state
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newMilestoneDate, setNewMilestoneDate] = useState(addDays(toDateKey(), 7));

  const visibleProjects = useMemo(
    () => projects.filter((p) => (showArchived ? p.archived : !p.archived)),
    [projects, showArchived]
  );

  const activeProject: Project | null = useMemo(() => {
    if (selectedProjectId) {
      const found = projects.find((p) => p.id === selectedProjectId);
      if (found) return found;
    }
    return visibleProjects[0] ?? null;
  }, [projects, selectedProjectId, visibleProjects]);

  const gantt = useMemo(() => buildGanttTimeline(projects, tasks), [projects, tasks]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateProjectInput({ name, startDate, endDate });
    if (!check.valid) {
      setFormErrors(check.errors);
      return;
    }
    const created = await addProject({
      name,
      description,
      status,
      color,
      startDate,
      endDate,
    });
    setSelectedProjectId(created.id);
    setCreateOpen(false);
    setName('');
    setDescription('');
    setFormErrors([]);
    showToast(`Created project "${created.name}"`);
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newMilestoneTitle.trim()) return;
    await updateProject(activeProject.id, {
      milestones: [
        ...activeProject.milestones,
        {
          id: generateId('ms'),
          title: newMilestoneTitle.trim(),
          dueDate: newMilestoneDate,
          completed: false,
        },
      ],
    });
    setNewMilestoneTitle('');
  };

  const projectTasks = activeProject
    ? tasks.filter((t) => t.projectId === activeProject.id && !t.archived)
    : [];

  return (
    <div className="mx-auto max-w-[1380px] space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'overview'
                ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm dark:text-[#D1C1FF]'
                : 'text-[var(--ws-text-secondary)]'
            }`}
          >
            <FolderKanban className="h-3.5 w-3.5" />
            <span>Projects & Dashboards</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('gantt')}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'gantt'
                ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm dark:text-[#D1C1FF]'
                : 'text-[var(--ws-text-secondary)]'
            }`}
          >
            <GanttChart className="h-3.5 w-3.5" />
            <span>Gantt Timeline</span>
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className={`h-9 rounded-xl border px-3.5 text-xs font-medium transition-colors ${
              showArchived
                ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)] text-[#6D4CC3]'
                : 'border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text-secondary)]'
            }`}
          >
            {showArchived ? 'Viewing Archived' : 'Archived Projects'}
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* GANTT TIMELINE VIEW */}
      {tab === 'gantt' && (
        <section className="ws-card overflow-x-auto p-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-[var(--ws-text)]">
                Portfolio Gantt Timeline
              </h2>
              <p className="text-xs text-[var(--ws-text-secondary)]">
                Span from {formatShortDate(gantt.windowStart)} to {formatShortDate(gantt.windowEnd)} ({gantt.totalDays} days)
              </p>
            </div>
          </div>

          {gantt.bars.length === 0 ? (
            <EmptyState
              title="No active projects to chart"
              description="Create a project with start and end dates to visualize your timeline."
              actionLabel="New Project"
              onAction={() => setCreateOpen(true)}
            />
          ) : (
            <div className="min-w-[760px] space-y-4">
              {gantt.bars.map((bar) => (
                <div
                  key={bar.id}
                  onClick={() => {
                    setSelectedProjectId(bar.id);
                    setTab('overview');
                  }}
                  className="grid cursor-pointer grid-cols-[220px_1fr] items-center gap-4 rounded-xl p-2 hover:bg-[var(--ws-surface-soft)]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--ws-text)]">{bar.label}</p>
                    <p className="font-mono text-[11px] tabular-nums text-[var(--ws-text-secondary)]">
                      {formatShortDate(bar.startDate)} – {formatShortDate(bar.endDate)} · {bar.progress}%
                    </p>
                  </div>
                  <div className="relative h-9 rounded-xl bg-[var(--ws-surface-soft)]">
                    <div
                      className="absolute top-1.5 h-6 overflow-hidden rounded-lg"
                      style={{
                        left: `${bar.leftPercent}%`,
                        width: `${bar.widthPercent}%`,
                        backgroundColor: `${bar.color}33`,
                        border: `1px solid ${bar.color}`,
                      }}
                    >
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${bar.progress}%`,
                          backgroundColor: bar.color,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* PROJECTS & DETAIL DASHBOARD */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Project List */}
          <div className="space-y-3 lg:col-span-4">
            {visibleProjects.length === 0 ? (
              <EmptyState
                title={showArchived ? 'No archived projects' : 'No projects yet'}
                description="Create your first project to organize milestones, tasks, and timelines."
                actionLabel={!showArchived ? 'New Project' : undefined}
                onAction={!showArchived ? () => setCreateOpen(true) : undefined}
              />
            ) : (
              visibleProjects.map((project) => {
                const stats = computeProjectProgress(project, tasks);
                const selected = activeProject?.id === project.id;
                return (
                  <button
                    key={project.id}
                    type="button"
                    onClick={() => setSelectedProjectId(project.id)}
                    className={`ws-card block w-full p-4 text-left transition-all ${
                      selected
                        ? 'border-[#6D4CC3] ring-2 ring-[#A78BFA]/30'
                        : 'hover:border-[#A78BFA]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <h3 className="truncate font-display text-sm font-bold text-[var(--ws-text)]">
                          {project.name}
                        </h3>
                      </div>
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#6D4CC3] dark:text-[#C8B2FF]">
                        {stats.percent}%
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--ws-text-secondary)]">
                      {project.description || 'No description'}
                    </p>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--ws-surface-soft)]">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${stats.percent}%`, backgroundColor: project.color }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] text-[var(--ws-text-secondary)]">
                      {project.status.replace('_', ' ')} · {stats.completedTasks}/{stats.totalTasks} tasks · Due{' '}
                      {formatShortDate(project.endDate)}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Project Detail Dashboard */}
          <div className="lg:col-span-8">
            {activeProject ? (
              <div className="ws-card space-y-6 p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--ws-border)] pb-5">
                  <div className="min-w-0 flex-1">
                    <input
                      type="text"
                      value={activeProject.name}
                      onChange={(e) => updateProject(activeProject.id, { name: e.target.value })}
                      className="w-full bg-transparent font-display text-xl font-bold text-[var(--ws-text)] focus:outline-none"
                    />
                    <textarea
                      rows={2}
                      value={activeProject.description}
                      onChange={(e) => updateProject(activeProject.id, { description: e.target.value })}
                      placeholder="Project description..."
                      className="mt-1.5 w-full bg-transparent text-sm text-[var(--ws-text-secondary)] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateProject(activeProject.id, { archived: !activeProject.archived })}
                      className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--ws-border)] px-3 text-xs font-medium text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)]"
                    >
                      {activeProject.archived ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Restore</span>
                        </>
                      ) : (
                        <>
                          <Archive className="h-3.5 w-3.5" />
                          <span>Archive</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProject(activeProject.id)}
                      className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--ws-border)] text-[var(--ws-error-text)] hover:bg-[#FCE7F3]"
                      aria-label="Delete project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Metadata & Color Picker */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs text-[var(--ws-text-secondary)]">Status</label>
                    <select
                      value={activeProject.status}
                      onChange={(e) =>
                        updateProject(activeProject.id, { status: e.target.value as ProjectStatus })
                      }
                      className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs font-medium text-[var(--ws-text)]"
                    >
                      <option value="planning">Planning</option>
                      <option value="active">Active</option>
                      <option value="on_hold">On Hold</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[var(--ws-text-secondary)]">Start Date</label>
                    <input
                      type="date"
                      value={activeProject.startDate}
                      onChange={(e) => updateProject(activeProject.id, { startDate: e.target.value })}
                      className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-xs text-[var(--ws-text)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[var(--ws-text-secondary)]">Target End</label>
                    <input
                      type="date"
                      value={activeProject.endDate}
                      onChange={(e) => updateProject(activeProject.id, { endDate: e.target.value })}
                      className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-xs text-[var(--ws-text)]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-[var(--ws-text-secondary)]">Color Theme</label>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {LAVENDER_PALETTE.map((swatch) => (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => updateProject(activeProject.id, { color: swatch.hex })}
                          title={swatch.name}
                          className={`h-6 w-6 rounded-full transition-transform ${
                            activeProject.color === swatch.hex ? 'scale-110 ring-2 ring-[#29243A] ring-offset-2' : ''
                          }`}
                          style={{ backgroundColor: swatch.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Milestones */}
                <div>
                  <h3 className="mb-3 font-display text-sm font-bold text-[var(--ws-text)]">
                    Milestones ({activeProject.milestones.filter((m) => m.completed).length}/
                    {activeProject.milestones.length})
                  </h3>
                  <div className="space-y-2">
                    {activeProject.milestones.map((ms) => (
                      <div
                        key={ms.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--ws-border)] px-3.5 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateProject(activeProject.id, {
                              milestones: activeProject.milestones.map((m) =>
                                m.id === ms.id ? { ...m, completed: !m.completed } : m
                              ),
                            })
                          }
                          className="flex min-w-0 items-center gap-2.5 text-left"
                        >
                          {ms.completed ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ws-success-text)]" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-[var(--ws-text-secondary)]" />
                          )}
                          <span className={`truncate text-sm ${ms.completed ? 'line-through opacity-60' : ''}`}>
                            {ms.title}
                          </span>
                        </button>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                          {formatShortDate(ms.dueDate)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddMilestone} className="mt-3 flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newMilestoneTitle}
                      onChange={(e) => setNewMilestoneTitle(e.target.value)}
                      placeholder="Add milestone title..."
                      className="flex-1 min-w-[200px] rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs text-[var(--ws-text)]"
                    />
                    <input
                      type="date"
                      value={newMilestoneDate}
                      onChange={(e) => setNewMilestoneDate(e.target.value)}
                      className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-xs text-[var(--ws-text)]"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[var(--ws-soft-lavender)] px-3.5 py-2 text-xs font-semibold text-[#6D4CC3] hover:bg-[#6D4CC3] hover:text-white"
                    >
                      Add Milestone
                    </button>
                  </form>
                </div>

                {/* Assigned Tasks */}
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-[var(--ws-text)]">
                      Project Tasks ({projectTasks.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setTaskModalOpen(true)}
                      className="flex items-center gap-1 text-xs font-semibold text-[#6D4CC3] hover:underline"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Project Task</span>
                    </button>
                  </div>
                  {projectTasks.length === 0 ? (
                    <p className="text-xs text-[var(--ws-text-secondary)]">
                      No tasks assigned to this project yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[var(--ws-border)] rounded-xl border border-[var(--ws-border)]">
                      {projectTasks.map((task) => (
                        <div key={task.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleTaskStatus(task.id)}
                              className="shrink-0 text-[var(--ws-text-secondary)] hover:text-[#6D4CC3]"
                            >
                              {task.status === 'done' ? (
                                <CheckCircle2 className="h-4 w-4 text-[var(--ws-success-text)]" />
                              ) : (
                                <Circle className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTaskId(task.id);
                                setActiveView('tasks');
                              }}
                              className={`truncate text-left text-sm font-medium hover:text-[#6D4CC3] ${
                                task.status === 'done' ? 'line-through opacity-60' : ''
                              }`}
                            >
                              {task.title}
                            </button>
                          </div>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                            {formatShortDate(task.dueDate)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Project Notes */}
                <div>
                  <label className="mb-1.5 block font-display text-sm font-bold text-[var(--ws-text)]">
                    Project Notes & Dependencies
                  </label>
                  <textarea
                    rows={4}
                    value={activeProject.notes}
                    onChange={(e) => updateProject(activeProject.id, { notes: e.target.value })}
                    placeholder="Capture scope decisions, risks, or links..."
                    className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-3.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
                  />
                </div>
              </div>
            ) : (
              <EmptyState
                title="Select or create a project"
                description="Choose a project from the list to inspect its milestones, assigned tasks, and notes."
                actionLabel="Create Project"
                onAction={() => setCreateOpen(true)}
              />
            )}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Project"
        subtitle="Organize milestones, tasks, and timeline schedules under one workspace."
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          {formErrors.length > 0 && (
            <div className="rounded-xl border border-[#E58C9C] bg-[#FCE7F3] px-4 py-2.5 text-xs text-[var(--ws-error-text)]">
              {formErrors.join(' ')}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Project Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Q1 Product Redesign"
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm"
              >
                <option value="planning">Planning</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-2 block text-xs font-semibold">Lavender Palette Color</label>
            <div className="flex flex-wrap gap-2">
              {LAVENDER_PALETTE.map((swatch) => (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => setColor(swatch.hex)}
                  className={`h-7 w-7 rounded-full ${
                    color === swatch.hex ? 'ring-2 ring-[#29243A] ring-offset-2' : ''
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                  title={swatch.name}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[var(--ws-border)] pt-4">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="rounded-xl border border-[var(--ws-border)] px-4 py-2 text-xs font-semibold text-[var(--ws-text-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#6D4CC3] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
            >
              Create Project
            </button>
          </div>
        </form>
      </Modal>

      <TaskFormModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        defaultProjectId={activeProject?.id ?? null}
      />
    </div>
  );
}
