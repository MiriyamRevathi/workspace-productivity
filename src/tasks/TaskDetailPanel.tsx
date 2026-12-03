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
