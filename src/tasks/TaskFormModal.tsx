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
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            >
              <option value="">No project</option>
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
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            >
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            >
              <option value="backlog">Backlog</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Completed</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Recurrence
            </label>
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as Recurrence)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            >
              <option value="none">One-time</option>
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Estimated Duration (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={2400}
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 font-mono text-sm tabular-nums text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Tags (comma separated)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="design, deep-work, q1"
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm text-[var(--ws-text)] focus:border-[#6D4CC3] focus:outline-none"
            />
          </div>
        </div>

        {candidateDeps.length > 0 && (
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--ws-text)]">
              Blocked By (Dependencies)
            </label>
            <div className="max-h-28 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] p-2.5">
              {candidateDeps.slice(0, 12).map((dep) => {
                const checked = dependencies.includes(dep.id);
                return (
                  <label key={dep.id} className="flex cursor-pointer items-center gap-2 text-xs text-[var(--ws-text)]">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setDependencies((prev) =>
                          checked ? prev.filter((id) => id !== dep.id) : [...prev, dep.id]
                        )
                      }
                      className="accent-[#6D4CC3]"
                    />
                    <span className="truncate">{dep.title}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-[var(--ws-border)] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--ws-border)] px-4 py-2 text-xs font-semibold text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="rounded-xl bg-[#6D4CC3] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
          >
            {editingTask ? 'Save Changes' : 'Create Task'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
