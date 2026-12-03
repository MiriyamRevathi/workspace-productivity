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

      {/* KANBAN BOARD VIEW */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          {TASK_STATUS_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            const isOver = dragOverCol === col.id;
            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(col.id);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
                  if (id) {
                    await updateTask(id, { status: col.id });
                  }
                  setDraggedTaskId(null);
                }}
                className={`flex min-h-[420px] flex-col rounded-2xl border p-3.5 transition-colors ${
                  isOver
                    ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)]/60'
                    : 'border-[var(--ws-border)] bg-[var(--ws-surface-soft)]/70'
                }`}
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-xs font-bold text-[var(--ws-text)]">
                      {col.label}
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                      {colTasks.length}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal(col.id)}
                    aria-label={`Add task to ${col.label}`}
                    className="rounded-lg p-1 text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface)] hover:text-[#6D4CC3]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex-1 space-y-2.5">
                  {colTasks.map((task) => {
                    const project = task.projectId ? projectMap.get(task.projectId) : null;
                    const sub = getSubtaskCompletion(task);
                    const blockers = getUnresolvedDependencies(task, tasks);
                    const overdue = isTaskOverdue(task, todayKey);
                    const selected = selectedTaskId === task.id;
                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedTaskId(task.id);
                          e.dataTransfer.setData('text/plain', task.id);
                        }}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`cursor-pointer rounded-xl border bg-[var(--ws-surface)] p-3.5 transition-all ${
                          selected
                            ? 'border-[#6D4CC3] ring-2 ring-[#A78BFA]/30'
                            : 'border-[var(--ws-border)] hover:border-[#A78BFA]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p
                            className={`text-sm font-semibold leading-snug text-[var(--ws-text)] ${
                              task.status === 'done' ? 'line-through opacity-65' : ''
                            }`}
                          >
                            {task.title}
                          </p>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--ws-text-secondary)]">
                          <span className={`capitalize ${priorityTextColor(task.priority)}`}>
                            {task.priority}
                          </span>
                          {project && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[120px]">{project.name}</span>
                            </>
                          )}
                          {task.dueDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className={overdue ? 'font-medium text-[var(--ws-error-text)]' : 'tabular-nums'}>
                                {formatShortDate(task.dueDate)}
                              </span>
                            </>
                          )}
                        </div>

                        {(sub.total > 0 || blockers.length > 0 || task.flaggedForReview) && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--ws-text-secondary)]">
                            {sub.total > 0 && (
                              <span className="font-mono tabular-nums">
                                {sub.done}/{sub.total} subtasks
                              </span>
                            )}
                            {blockers.length > 0 && (
                              <span className="text-[var(--ws-warning-text)]">
                                Blocked ({blockers.length})
                              </span>
                            )}
                            {task.flaggedForReview && (
                              <span className="text-[var(--ws-error-text)]">Needs review</span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LIST VIEW */}
      {viewMode === 'list' && filteredTasks.length > 0 && (
        <div className="ws-card overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--ws-border)] text-xs font-semibold text-[var(--ws-text-secondary)]">
                <th className="px-5 py-3.5">Task</th>
                <th className="px-4 py-3.5">Project</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5">Priority</th>
                <th className="px-4 py-3.5">Due Date</th>
                <th className="px-4 py-3.5 text-right">Est / Actual</th>
                <th className="px-4 py-3.5 text-right">Timer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ws-border)]">
              {filteredTasks.map((task) => {
                const project = task.projectId ? projectMap.get(task.projectId) : null;
                const overdue = isTaskOverdue(task, todayKey);
                return (
                  <tr
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className={`cursor-pointer transition-colors ${
                      selectedTaskId === task.id
                        ? 'bg-[var(--ws-soft-lavender)]/60'
                        : 'hover:bg-[var(--ws-surface-soft)]/70'
                    }`}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleTaskStatus(task.id);
                          }}
                          aria-label={`Toggle completion for ${task.title}`}
                          className="shrink-0 text-[var(--ws-text-secondary)] hover:text-[#6D4CC3]"
                        >
                          {task.status === 'done' ? (
                            <CheckCircle2 className="h-4.5 w-4.5 text-[var(--ws-success-text)]" />
                          ) : (
                            <Circle className="h-4.5 w-4.5" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <p
                            className={`truncate font-medium text-[var(--ws-text)] ${
                              task.status === 'done' ? 'line-through opacity-60' : ''
                            }`}
                          >
                            {task.title}
                          </p>
                          {task.tags.length > 0 && (
                            <p className="text-xs text-[var(--ws-text-secondary)]">
                              {task.tags.map((t) => `#${t}`).join(' · ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[var(--ws-text-secondary)]">
                      {project?.name ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs capitalize text-[var(--ws-text)]">
                      {task.status.replace('_', ' ')}
                    </td>
                    <td className={`px-4 py-3 text-xs capitalize ${priorityTextColor(task.priority)}`}>
                      {task.priority}
                    </td>
                    <td
                      className={`px-4 py-3 font-mono text-xs tabular-nums ${
                        overdue ? 'font-semibold text-[var(--ws-error-text)]' : 'text-[var(--ws-text-secondary)]'
                      }`}
                    >
                      {formatShortDate(task.dueDate)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                      {formatMinutesHuman(task.estimatedMinutes)} / {formatMinutesHuman(task.actualMinutes)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startTimer({
                            taskId: task.id,
                            projectId: task.projectId,
                            description: task.title,
                          });
                        }}
                        aria-label={`Start timer for ${task.title}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] hover:text-[#6D4CC3]"
                      >
                        <Play className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* PRIORITY MATRIX VIEW */}
      {viewMode === 'priority' && filteredTasks.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {(['urgent', 'high', 'medium', 'low'] as Priority[]).map((level) => {
            const items = filteredTasks.filter((t) => t.priority === level);
            return (
              <section key={level} className="ws-card p-5">
                <div className="mb-3 flex items-center justify-between border-b border-[var(--ws-border)] pb-2.5">
                  <h3 className={`font-display text-sm font-bold capitalize ${priorityTextColor(level)}`}>
                    {level} Priority
                  </h3>
                  <span className="font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                    {items.length} tasks
                  </span>
                </div>
                {items.length === 0 ? (
                  <p className="py-4 text-xs text-[var(--ws-text-secondary)]">No tasks at this priority.</p>
                ) : (
                  <div className="divide-y divide-[var(--ws-border)]">
                    {items.map((task) => (
                      <button
                        key={task.id}
                        type="button"
                        onClick={() => setSelectedTaskId(task.id)}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:text-[#6D4CC3]"
                      >
                        <span className={`truncate text-sm font-medium ${task.status === 'done' ? 'line-through opacity-60' : ''}`}>
                          {task.title}
                        </span>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                          {formatShortDate(task.dueDate)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* TIMELINE VIEW */}
      {viewMode === 'timeline' && filteredTasks.length > 0 && (
        <div className="ws-card overflow-x-auto p-5">
          <div className="min-w-[820px]">
            <div className="mb-3 grid grid-cols-[240px_1fr] items-center border-b border-[var(--ws-border)] pb-2 text-xs text-[var(--ws-text-secondary)]">
              <span className="font-semibold">Task Schedule (21-Day Window)</span>
              <div className="grid grid-cols-7 text-center font-mono text-[11px]">
                {[0, 3, 6, 9, 12, 15, 18].map((offset) => (
                  <span key={offset}>{formatShortDate(addDays(timelineWindow.startKey, offset))}</span>
                ))}
              </div>
            </div>
            <div className="space-y-2.5">
              {filteredTasks.map((task) => {
                const start = task.startDate ?? task.dueDate ?? todayKey;
                const end = task.dueDate ?? start;
                const leftDays = Math.max(0, Math.min(timelineWindow.totalDays - 1, diffDays(timelineWindow.startKey, start)));
                const spanDays = Math.max(1, Math.min(timelineWindow.totalDays - leftDays, diffDays(start, end) + 1));
                const leftPct = (leftDays / timelineWindow.totalDays) * 100;
                const widthPct = Math.max(5, (spanDays / timelineWindow.totalDays) * 100);
                const project = task.projectId ? projectMap.get(task.projectId) : null;
                return (
                  <div
                    key={task.id}
                    onClick={() => setSelectedTaskId(task.id)}
                    className="grid cursor-pointer grid-cols-[240px_1fr] items-center gap-3 rounded-lg py-1 hover:bg-[var(--ws-surface-soft)]"
                  >
                    <span className="truncate px-2 text-xs font-medium text-[var(--ws-text)]">
                      {task.title}
                    </span>
                    <div className="relative h-7 rounded-lg bg-[var(--ws-surface-soft)]">
                      <div
                        className="absolute top-1 flex h-5 items-center overflow-hidden rounded-md px-2 text-[10px] font-semibold text-white"
                        style={{
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          backgroundColor: project?.color ?? '#6D4CC3',
                          opacity: task.status === 'done' ? 0.55 : 0.92,
                        }}
                      >
                        <span className="truncate">{formatShortDate(end)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="ws-card overflow-hidden p-4">
          <div className="mb-2 grid grid-cols-7 text-center text-xs font-semibold text-[var(--ws-text-secondary)]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((cell) => {
              const dayTasks = filteredTasks.filter((t) => t.dueDate === cell.dateKey);
              const isToday = cell.dateKey === todayKey;
              return (
                <div
                  key={cell.dateKey}
                  className={`min-h-[104px] rounded-xl border p-2 ${
                    isToday
                      ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)]/40'
                      : 'border-[var(--ws-border)] bg-[var(--ws-surface)]'
                  } ${!cell.inCurrentMonth ? 'opacity-50' : ''}`}
                >
                  <span className={`font-mono text-xs font-semibold ${isToday ? 'text-[#6D4CC3]' : 'text-[var(--ws-text-secondary)]'}`}>
                    {cell.dayNum}
                  </span>
                  <div className="mt-1.5 space-y-1">
                    {dayTasks.slice(0, 3).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTaskId(t.id)}
                        className="block w-full truncate rounded-md bg-[var(--ws-soft-lavender)] px-1.5 py-0.5 text-left text-[11px] font-medium text-[#6D4CC3] hover:bg-[#6D4CC3] hover:text-white dark:text-[#D1C1FF]"
                      >
                        {t.title}
                      </button>
                    ))}
                    {dayTasks.length > 3 && (
                      <p className="text-[10px] text-[var(--ws-text-secondary)]">
                        +{dayTasks.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <TaskFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingTask={editingTask}
        defaultStatus={modalDefaultStatus}
      />
    </div>
  );
}
