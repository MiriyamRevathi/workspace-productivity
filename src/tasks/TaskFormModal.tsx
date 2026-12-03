import React, { useEffect, useState } from 'react';
import { Modal } from '../components/Modal';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import type { Priority, Recurrence, Task, TaskStatus } from '../types/domain';
import { validateTaskInput, wouldCreateDependencyCycle } from './taskService';
import { toDateKey } from '../utils/dates';

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultProjectId?: string | null;
  defaultStatus?: TaskStatus;
}

export function TaskFormModal({
  open,
  onClose,
  editingTask = null,
  defaultProjectId = null,
  defaultStatus = 'todo',
}: TaskFormModalProps) {
  const projects = useWorkSphereStore((s) => s.projects);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const preferences = useWorkSphereStore((s) => s.preferences);
  const addTask = useWorkSphereStore((s) => s.addTask);
  const updateTask = useWorkSphereStore((s) => s.updateTask);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState<string>('');
  const [status, setStatus] = useState<TaskStatus>(defaultStatus);
  const [priority, setPriority] = useState<Priority>(preferences.defaultTaskPriority);
  const [startDate, setStartDate] = useState<string>(toDateKey());
  const [dueDate, setDueDate] = useState<string>(toDateKey());
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(preferences.defaultTaskEstimate);
  const [tagsText, setTagsText] = useState('');
  const [dependencies, setDependencies] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setErrors([]);
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setProjectId(editingTask.projectId ?? '');
      setStatus(editingTask.status);
      setPriority(editingTask.priority);
      setStartDate(editingTask.startDate ?? '');
      setDueDate(editingTask.dueDate ?? '');
      setRecurrence(editingTask.recurrence);
      setEstimatedMinutes(editingTask.estimatedMinutes);
      setTagsText(editingTask.tags.join(', '));
      setDependencies(editingTask.dependencies);
    } else {
      setTitle('');
      setDescription('');
      setProjectId(defaultProjectId ?? '');
      setStatus(defaultStatus);
      setPriority(preferences.defaultTaskPriority);
      setStartDate(toDateKey());
      setDueDate(toDateKey());
      setRecurrence('none');
      setEstimatedMinutes(preferences.defaultTaskEstimate);
      setTagsText('');
      setDependencies([]);
    }
  }, [open, editingTask, defaultProjectId, defaultStatus, preferences]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateTaskInput({
      title,
      startDate: startDate || null,
      dueDate: dueDate || null,
      estimatedMinutes,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (editingTask) {
      await updateTask(editingTask.id, {
        title: title.trim(),
        description,
        projectId: projectId || null,
        status,
        priority,
        startDate: startDate || null,
        dueDate: dueDate || null,
        recurrence,
        estimatedMinutes: Number(estimatedMinutes) || 0,
        tags,
        dependencies,
      });
      showToast('Task updated');
    } else {
      await addTask({
        title: title.trim(),
        description,
        projectId: projectId || null,
        status,
        priority,
        startDate: startDate || null,
        dueDate: dueDate || null,
        recurrence,
        estimatedMinutes: Number(estimatedMinutes) || 0,
        tags,
        dependencies,
      });
      showToast('Task created');
    }
    onClose();
  };

  const candidateDeps = tasks.filter(
    (t) =>
      !t.archived &&
      (!editingTask || (t.id !== editingTask.id && !wouldCreateDependencyCycle(tasks, editingTask.id, t.id)))
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Edit Task' : 'Create New Task'}
      subtitle="All task details sync immediately to local IndexedDB storage."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.length > 0 && (
          <div className="rounded-xl border border-[#E58C9C] bg-[#FCE7F3] px-4 py-3 text-xs text-[var(--ws-error-text)]">
            {errors.join(' ')}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
            Task Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Prepare sprint review architecture deck"
            className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Context, acceptance criteria, or links..."
            className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Project
            </label>
