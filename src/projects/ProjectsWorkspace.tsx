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

