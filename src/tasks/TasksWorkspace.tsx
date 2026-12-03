import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  Circle,
  Columns3,
  GanttChart,
  Layers,
  List,
  Play,
  Plus,
  Search,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import type { Priority, Task, TaskStatus } from '../types/domain';
import {
  getSubtaskCompletion,
  getUnresolvedDependencies,
  isTaskOverdue,
  PRIORITY_ORDER,
  TASK_STATUS_COLUMNS,
} from './taskService';
import { TaskFormModal } from './TaskFormModal';
import { EmptyState } from '../components/Modal';
import { addDays, diffDays, formatMinutesHuman, formatShortDate, toDateKey } from '../utils/dates';

type TaskViewMode = 'list' | 'kanban' | 'calendar' | 'timeline' | 'priority';

export function TasksWorkspace() {
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const selectedTaskId = useWorkSphereStore((s) => s.selectedTaskId);
  const setSelectedTaskId = useWorkSphereStore((s) => s.setSelectedTaskId);
  const toggleTaskStatus = useWorkSphereStore((s) => s.toggleTaskStatus);
  const updateTask = useWorkSphereStore((s) => s.updateTask);
  const startTimer = useWorkSphereStore((s) => s.startTimer);

  const [viewMode, setViewMode] = useState<TaskViewMode>('kanban');
  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDefaultStatus, setModalDefaultStatus] = useState<TaskStatus>('todo');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  const todayKey = toDateKey();
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return tasks
      .filter((t) => (showArchived ? t.archived : !t.archived))
      .filter((t) => (projectFilter === 'all' ? true : t.projectId === projectFilter))
      .filter((t) => (priorityFilter === 'all' ? true : t.priority === priorityFilter))
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q) ||
          t.tags.some((tag) => tag.toLowerCase().includes(q))
      )
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);
  }, [tasks, showArchived, projectFilter, priorityFilter, searchQuery]);

  const openCreateModal = (status: TaskStatus = 'todo') => {
    setEditingTask(null);
    setModalDefaultStatus(status);
    setModalOpen(true);
  };

  const priorityTextColor = (p: Priority) => {
    if (p === 'urgent') return 'text-[var(--ws-error-text)] font-semibold';
    if (p === 'high') return 'text-[var(--ws-warning-text)] font-semibold';
    if (p === 'medium') return 'text-[#6D4CC3] dark:text-[#C8B2FF]';
    return 'text-[var(--ws-text-secondary)]';
  };

  // Calendar grid dates for Task Calendar view (35 days starting this week's Monday)
  const calendarDays = useMemo(() => {
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const offset = firstOfMonth.getDay();
    const start = new Date(firstOfMonth);
    start.setDate(firstOfMonth.getDate() - offset);
    return Array.from({ length: 35 }, (_, i) => {
      const d = new Date(start.getTime() + i * 86400000);
      return {
        dateKey: toDateKey(d),
        dayNum: d.getDate(),
        inCurrentMonth: d.getMonth() === now.getMonth(),
      };
    });
  }, []);

  // Timeline window for Task Timeline view
  const timelineWindow = useMemo(() => {
    const startKey = addDays(todayKey, -3);
    const totalDays = 21;
    const days = Array.from({ length: totalDays }, (_, i) => addDays(startKey, i));
    return { startKey, totalDays, days };
  }, [todayKey]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* View Switcher & Filters Toolbar */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
          {(
            [
              { id: 'kanban', label: 'Kanban', icon: Columns3 },
              { id: 'list', label: 'List', icon: List },
              { id: 'priority', label: 'Priority', icon: Layers },
              { id: 'timeline', label: 'Timeline', icon: GanttChart },
              { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setViewMode(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm dark:text-[#D1C1FF]'
                    : 'text-[var(--ws-text-secondary)] hover:text-[var(--ws-text)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ws-text-secondary)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks or tags..."
              className="h-9 w-48 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] pl-8 pr-3 text-xs text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            />
          </div>

          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            aria-label="Filter by project"
            className="h-9 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 text-xs text-[var(--ws-text)]"
          >
            <option value="all">All Projects</option>
            {projects
              .filter((p) => !p.archived)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="h-9 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 text-xs text-[var(--ws-text)]"
          >
            <option value="all">All Priorities</option>
            <option value="urgent">Urgent</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <button
            type="button"
            onClick={() => setShowArchived(!showArchived)}
            className={`h-9 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
              showArchived
                ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)] text-[#6D4CC3]'
                : 'border-[var(--ws-border)] bg-[var(--ws-surface)] text-[var(--ws-text-secondary)]'
            }`}
          >
            {showArchived ? 'Showing Archived' : 'Archive'}
          </button>

          <button
            type="button"
            onClick={() => openCreateModal('todo')}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-3.5 text-xs font-semibold text-white hover:bg-[#5B3BB0] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      {filteredTasks.length === 0 && viewMode !== 'kanban' ? (
        <EmptyState
          title="No tasks match your filters"
          description="Create a new task or adjust your search and project filters to view workspace tasks."
          actionLabel="Create Task"
          onAction={() => openCreateModal('todo')}
        />
      ) : null}

