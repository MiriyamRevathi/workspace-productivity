import React, { useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  Paperclip,
  Play,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import type { Priority, Recurrence, TaskStatus } from '../types/domain';
import { getUnresolvedDependencies, wouldCreateDependencyCycle } from './taskService';
import { formatMinutesHuman, formatTimeFromIso, generateId } from '../utils/dates';

export function TaskDetailPanel() {
  const selectedTaskId = useWorkSphereStore((s) => s.selectedTaskId);
  const setSelectedTaskId = useWorkSphereStore((s) => s.setSelectedTaskId);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const preferences = useWorkSphereStore((s) => s.preferences);

  const updateTask = useWorkSphereStore((s) => s.updateTask);
  const duplicateTask = useWorkSphereStore((s) => s.duplicateTask);
  const deleteTask = useWorkSphereStore((s) => s.deleteTask);
  const startTimer = useWorkSphereStore((s) => s.startTimer);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [newSubtask, setNewSubtask] = useState('');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newComment, setNewComment] = useState('');

  const task = tasks.find((t) => t.id === selectedTaskId);
  if (!task) return null;

  const blockers = getUnresolvedDependencies(task, tasks);

  const handleAddSubtask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtask.trim()) return;
    await updateTask(task.id, {
      subtasks: [
        ...task.subtasks,
        { id: generateId('sub'), title: newSubtask.trim(), completed: false },
      ],
    });
    setNewSubtask('');
  };

  const handleAddChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckItem.trim()) return;
    await updateTask(task.id, {
      checklist: [
        ...task.checklist,
        { id: generateId('chk'), text: newCheckItem.trim(), checked: false },
      ],
    });
    setNewCheckItem('');
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newTag.trim().toLowerCase();
    if (!cleaned || task.tags.includes(cleaned)) return;
    await updateTask(task.id, { tags: [...task.tags, cleaned] });
    setNewTag('');
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    await updateTask(task.id, {
      comments: [
        {
          id: generateId('cmt'),
          author: preferences.userName,
          text: newComment.trim(),
          createdAt: new Date().toISOString(),
        },
        ...task.comments,
      ],
    });
    setNewComment('');
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      showToast('Local attachments must be under 1.5 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      await updateTask(task.id, {
        attachments: [
          ...task.attachments,
          {
            id: generateId('att'),
            name: file.name,
            mimeType: file.type || 'application/octet-stream',
            size: file.size,
            dataUrl,
            addedAt: new Date().toISOString(),
          },
        ],
      });
      showToast(`Attached "${file.name}"`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex h-full flex-col p-5">
      {/* Header actions */}
      <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--ws-border)] pb-3">
        <span className="text-xs font-semibold text-[var(--ws-text-secondary)]">Task Inspector</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              startTimer({
                taskId: task.id,
                projectId: task.projectId,
                description: task.title,
              })
            }
            title="Start Timer"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] hover:text-[#6D4CC3]"
          >
            <Play className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => duplicateTask(task.id)}
            title="Duplicate Task"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] hover:text-[#6D4CC3]"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => updateTask(task.id, { archived: !task.archived })}
            title={task.archived ? 'Restore from Archive' : 'Archive Task'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] hover:text-[#6D4CC3]"
          >
            <Archive className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteTask(task.id)}
            title="Delete Task"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-error-text)] hover:bg-[#FCE7F3]"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedTaskId(null)}
            title="Close Inspector"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-5 pb-8">
        {/* Title & Description */}
        <div>
          <input
            type="text"
            value={task.title}
            onChange={(e) => updateTask(task.id, { title: e.target.value })}
            className="w-full bg-transparent font-display text-base font-bold text-[var(--ws-text)] focus:outline-none"
          />
          <textarea
            rows={3}
            value={task.description}
            onChange={(e) => updateTask(task.id, { description: e.target.value })}
            placeholder="Add description or notes..."
            className="mt-2 w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-3 text-xs text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
          />
        </div>

        {blockers.length > 0 && (
          <div className="rounded-xl border border-[#E8B86D] bg-[#E8B86D]/10 px-3.5 py-2.5 text-xs text-[var(--ws-warning-text)]">
            Waiting on {blockers.length} dependency: {blockers.map((b) => b.title).join(', ')}
          </div>
        )}

        {/* Properties Grid */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Status</label>
            <select
              value={task.status}
              onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
              className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-2 text-[var(--ws-text)]"
            >
              <option value="backlog">Backlog</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Completed</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Priority</label>
            <select
              value={task.priority}
              onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}
              className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-2 text-[var(--ws-text)]"
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Project</label>
            <select
              value={task.projectId ?? ''}
              onChange={(e) => updateTask(task.id, { projectId: e.target.value || null })}
              className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-2 text-[var(--ws-text)]"
            >
              <option value="">None</option>
              {projects
                .filter((p) => !p.archived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Recurrence</label>
            <select
              value={task.recurrence}
              onChange={(e) => updateTask(task.id, { recurrence: e.target.value as Recurrence })}
              className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-2 text-[var(--ws-text)]"
            >
              <option value="none">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Start Date</label>
            <input
              type="date"
              value={task.startDate ?? ''}
              onChange={(e) => updateTask(task.id, { startDate: e.target.value || null })}
              className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-2 text-[var(--ws-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Due Date</label>
            <input
              type="date"
              value={task.dueDate ?? ''}
              onChange={(e) => updateTask(task.id, { dueDate: e.target.value || null })}
              className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-2 text-[var(--ws-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Estimated (min)</label>
            <input
              type="number"
              min={0}
              value={task.estimatedMinutes}
              onChange={(e) => updateTask(task.id, { estimatedMinutes: Math.max(0, Number(e.target.value)) })}
              className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-2 font-mono tabular-nums text-[var(--ws-text)]"
            />
          </div>
          <div>
            <label className="mb-1 block text-[var(--ws-text-secondary)]">Actual Logged</label>
            <div className="flex h-[34px] items-center rounded-lg border border-[var(--ws-border)] bg-[var(--ws-surface-soft)] px-2.5 font-mono tabular-nums text-[var(--ws-text)]">
              {formatMinutesHuman(task.actualMinutes)}
            </div>
          </div>
        </div>

        {/* Subtasks */}
        <div className="border-t border-[var(--ws-border)] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[var(--ws-text)]">
              Subtasks ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length})
            </h4>
          </div>
          <div className="space-y-1.5">
            {task.subtasks.map((sub) => (
              <div key={sub.id} className="flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    updateTask(task.id, {
                      subtasks: task.subtasks.map((s) =>
                        s.id === sub.id ? { ...s, completed: !s.completed } : s
                      ),
                    })
                  }
                  className="flex min-w-0 items-center gap-2 text-left"
                >
                  {sub.completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--ws-success-text)]" />
                  ) : (
                    <Circle className="h-4 w-4 shrink-0 text-[var(--ws-text-secondary)]" />
                  )}
                  <span className={sub.completed ? 'line-through opacity-60' : ''}>{sub.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateTask(task.id, {
                      subtasks: task.subtasks.filter((s) => s.id !== sub.id),
                    })
                  }
                  className="text-[var(--ws-text-secondary)] hover:text-[var(--ws-error-text)]"
                  aria-label="Remove subtask"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddSubtask} className="mt-2 flex gap-2">
            <input
              type="text"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              placeholder="Add subtask..."
              className="flex-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-1.5 text-xs text-[var(--ws-text)]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[var(--ws-soft-lavender)] px-2.5 py-1.5 text-xs font-semibold text-[#6D4CC3]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* Checklist */}
        <div className="border-t border-[var(--ws-border)] pt-4">
          <h4 className="mb-2 text-xs font-semibold text-[var(--ws-text)]">
            Acceptance Checklist ({task.checklist.filter((c) => c.checked).length}/{task.checklist.length})
          </h4>
          <div className="space-y-1.5">
            {task.checklist.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                <label className="flex min-w-0 cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() =>
                      updateTask(task.id, {
                        checklist: task.checklist.map((c) =>
                          c.id === item.id ? { ...c, checked: !c.checked } : c
                        ),
                      })
                    }
                    className="accent-[#6D4CC3]"
                  />
                  <span className={item.checked ? 'line-through opacity-60' : ''}>{item.text}</span>
                </label>
                <button
                  type="button"
                  onClick={() =>
                    updateTask(task.id, {
                      checklist: task.checklist.filter((c) => c.id !== item.id),
                    })
                  }
                  className="text-[var(--ws-text-secondary)] hover:text-[var(--ws-error-text)]"
                  aria-label="Remove checklist item"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddChecklist} className="mt-2 flex gap-2">
            <input
              type="text"
              value={newCheckItem}
              onChange={(e) => setNewCheckItem(e.target.value)}
              placeholder="Add checklist verification..."
              className="flex-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-1.5 text-xs text-[var(--ws-text)]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[var(--ws-soft-lavender)] px-2.5 py-1.5 text-xs font-semibold text-[#6D4CC3]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>

        {/* Tags */}
        <div className="border-t border-[var(--ws-border)] pt-4">
          <h4 className="mb-2 text-xs font-semibold text-[var(--ws-text)]">Tags</h4>
          <div className="mb-2 flex flex-wrap gap-2 text-xs">
            {task.tags.length === 0 ? (
              <span className="text-[var(--ws-text-secondary)]">No tags</span>
            ) : (
              task.tags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() =>
                    updateTask(task.id, { tags: task.tags.filter((t) => t !== tag) })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#6D4CC3] hover:underline"
                >
                  <span>#{tag}</span>
                  <X className="h-3 w-3" />
                </button>
              ))
            )}
          </div>
          <form onSubmit={handleAddTag} className="flex gap-2">
            <input
              type="text"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              placeholder="Add tag..."
              className="flex-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-1.5 text-xs text-[var(--ws-text)]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[var(--ws-soft-lavender)] px-3 py-1.5 text-xs font-semibold text-[#6D4CC3]"
            >
              Add
            </button>
          </form>
        </div>

        {/* Dependencies */}
        <div className="border-t border-[var(--ws-border)] pt-4">
          <h4 className="mb-2 text-xs font-semibold text-[var(--ws-text)]">Dependencies</h4>
          <select
            value=""
            onChange={(e) => {
              const depId = e.target.value;
              if (!depId || task.dependencies.includes(depId)) return;
              if (wouldCreateDependencyCycle(tasks, task.id, depId)) {
                showToast('Cannot add dependency: circular reference detected');
                return;
              }
              updateTask(task.id, { dependencies: [...task.dependencies, depId] });
            }}
            className="w-full rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-1.5 text-xs text-[var(--ws-text)]"
          >
            <option value="">Add blocking task...</option>
            {tasks
              .filter(
                (other) =>
                  other.id !== task.id &&
                  !other.archived &&
                  !task.dependencies.includes(other.id) &&
                  !wouldCreateDependencyCycle(tasks, task.id, other.id)
              )
              .map((other) => (
                <option key={other.id} value={other.id}>
                  {other.title}
                </option>
              ))}
          </select>
          {task.dependencies.length > 0 && (
            <div className="mt-2 space-y-1">
              {task.dependencies.map((depId) => {
                const depTask = tasks.find((t) => t.id === depId);
                if (!depTask) return null;
                return (
                  <div key={depId} className="flex items-center justify-between text-xs">
                    <span className="truncate text-[var(--ws-text)]">
                      {depTask.title} ({depTask.status.replace('_', ' ')})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(task.id, {
                          dependencies: task.dependencies.filter((d) => d !== depId),
                        })
                      }
                      className="text-[var(--ws-text-secondary)] hover:text-[var(--ws-error-text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Local Attachments */}
        <div className="border-t border-[var(--ws-border)] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h4 className="text-xs font-semibold text-[var(--ws-text)]">
              Local Attachments ({task.attachments.length})
            </h4>
            <label className="flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#6D4CC3] hover:underline">
              <Paperclip className="h-3.5 w-3.5" />
              <span>Attach file</span>
              <input type="file" className="hidden" onChange={handleFileAttach} />
            </label>
          </div>
          {task.attachments.length > 0 && (
            <div className="space-y-1.5">
              {task.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-lg border border-[var(--ws-border)] px-2.5 py-1.5 text-xs"
                >
                  <span className="truncate">{att.name}</span>
                  <div className="flex items-center gap-2">
                    <a
                      href={att.dataUrl}
                      download={att.name}
                      className="text-[#6D4CC3] hover:underline"
                      aria-label={`Download ${att.name}`}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(task.id, {
                          attachments: task.attachments.filter((a) => a.id !== att.id),
                        })
                      }
                      className="text-[var(--ws-text-secondary)] hover:text-[var(--ws-error-text)]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Comments & History */}
        <div className="border-t border-[var(--ws-border)] pt-4">
          <h4 className="mb-2 text-xs font-semibold text-[var(--ws-text)]">
            Comments ({task.comments.length})
          </h4>
          <form onSubmit={handleAddComment} className="mb-3 flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Write a comment or progress update..."
              className="flex-1 rounded-lg border border-[var(--ws-border)] bg-[var(--ws-bg)] px-2.5 py-1.5 text-xs text-[var(--ws-text)]"
            />
            <button
              type="submit"
              aria-label="Post comment"
              className="rounded-lg bg-[#6D4CC3] px-2.5 py-1.5 text-white hover:bg-[#5B3BB0]"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
          <div className="space-y-2.5">
            {task.comments.map((cmt) => (
              <div
                key={cmt.id}
                className="rounded-xl bg-[var(--ws-surface-soft)] px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between text-[11px] text-[var(--ws-text-secondary)]">
                  <span className="font-semibold text-[var(--ws-text)]">{cmt.author}</span>
                  <span>{formatTimeFromIso(cmt.createdAt)}</span>
                </div>
                <p className="mt-1 text-[var(--ws-text)]">{cmt.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
