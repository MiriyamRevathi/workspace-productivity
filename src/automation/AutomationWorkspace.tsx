import React, { useState } from 'react';
import { Play, Plus, Power, Trash2, Workflow } from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { validateAutomationRule } from './automationEngine';
import type { AutomationActionType, AutomationTrigger, Priority } from '../types/domain';
import { EmptyState, Modal } from '../components/Modal';
import { formatTimeFromIso } from '../utils/dates';

const TRIGGER_LABELS: Record<AutomationTrigger, string> = {
  task_overdue: 'When a task becomes overdue',
  deadline_approaching: 'When a task deadline approaches',
  task_completed: 'When a task is completed',
  habit_missed: 'When a habit was missed yesterday',
  task_created: 'When a new task is created',
};

const ACTION_LABELS: Record<AutomationActionType, string> = {
  mark_review: 'Flag task & move to In Review',
  highlight_task: 'Highlight task in priorities',
  update_project_progress: 'Sync & auto-complete finished project',
  create_reminder_event: 'Create calendar reminder event',
  add_tag: 'Add tag to task',
};

export function AutomationWorkspace() {
  const rules = useWorkSphereStore((s) => s.automationRules);
  const logs = useWorkSphereStore((s) => s.automationLogs);
  const projects = useWorkSphereStore((s) => s.projects);

  const addAutomationRule = useWorkSphereStore((s) => s.addAutomationRule);
  const updateAutomationRule = useWorkSphereStore((s) => s.updateAutomationRule);
  const deleteAutomationRule = useWorkSphereStore((s) => s.deleteAutomationRule);
  const runAutomationsNow = useWorkSphereStore((s) => s.runAutomationsNow);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [trigger, setTrigger] = useState<AutomationTrigger>('deadline_approaching');
  const [priority, setPriority] = useState<Priority | 'any'>('any');
  const [projectId, setProjectId] = useState<string>('any');
  const [daysBefore, setDaysBefore] = useState(2);
  const [action, setAction] = useState<AutomationActionType>('highlight_task');
  const [actionValue, setActionValue] = useState('');
  const [errors, setErrors] = useState<string[]>([]);

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const candidate = {
      name,
      description,
      enabled: true,
      trigger,
      condition: {
        priority,
        projectId,
        daysBefore: trigger === 'deadline_approaching' ? daysBefore : undefined,
      },
      action,
      actionValue,
    };
    const check = validateAutomationRule(candidate);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    await addAutomationRule(candidate);
    setErrors([]);
    setName('');
    setDescription('');
    setActionValue('');
    setModalOpen(false);
    showToast('Automation rule created');
  };

  return (
    <div className="mx-auto max-w-[1360px] space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--ws-text)]">
            Event–Condition–Action Workflows
          </h2>
          <p className="text-xs text-[var(--ws-text-secondary)]">
            Local deterministic rules evaluate automatically when tasks update or whenever you run a manual pass.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              const count = await runAutomationsNow();
              showToast(
                count > 0
                  ? `Automation pass executed ${count} action(s)`
                  : 'All enabled rules checked — no new actions needed'
              );
            }}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3.5 text-xs font-semibold text-[var(--ws-text)] hover:border-[#A78BFA]"
          >
            <Play className="h-3.5 w-3.5 text-[#6D4CC3]" />
            <span>Run Rules Now</span>
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
          >
            <Plus className="h-4 w-4" />
            <span>New Rule</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Rules List */}
        <section className="space-y-3 lg:col-span-7">
          {rules.length === 0 ? (
            <EmptyState
              title="No workflow rules configured"
              description="Build local event-condition-action rules to highlight deadlines, flag overdue items, or create habit reminders."
              actionLabel="Create First Rule"
              onAction={() => setModalOpen(true)}
            />
          ) : (
            rules.map((rule) => (
              <div key={rule.id} className="ws-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Workflow className="h-4 w-4 shrink-0 text-[#6D4CC3]" />
                      <h3 className="truncate font-display text-sm font-bold text-[var(--ws-text)]">
                        {rule.name}
                      </h3>
                    </div>
                    {rule.description && (
                      <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
                        {rule.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateAutomationRule(rule.id, { enabled: !rule.enabled })}
                      className={`flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors ${
                        rule.enabled
                          ? 'bg-[var(--ws-soft-lavender)] text-[#6D4CC3]'
                          : 'border border-[var(--ws-border)] text-[var(--ws-text-secondary)]'
                      }`}
                    >
                      <Power className="h-3.5 w-3.5" />
                      <span>{rule.enabled ? 'Enabled' : 'Paused'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAutomationRule(rule.id)}
                      aria-label={`Delete rule ${rule.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ws-text-secondary)] hover:bg-[#FCE7F3] hover:text-[var(--ws-error-text)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2 rounded-xl bg-[var(--ws-surface-soft)] p-3 text-xs sm:grid-cols-2">
                  <div>
                    <span className="text-[var(--ws-text-secondary)]">Trigger: </span>
                    <span className="font-medium text-[var(--ws-text)]">
                      {TRIGGER_LABELS[rule.trigger]}
                      {rule.trigger === 'deadline_approaching' && rule.condition.daysBefore !== undefined
                        ? ` (${rule.condition.daysBefore}d)`
                        : ''}
                    </span>
                  </div>
                  <div>
                    <span className="text-[var(--ws-text-secondary)]">Action: </span>
                    <span className="font-medium text-[var(--ws-text)]">
                      {ACTION_LABELS[rule.action]}
                      {rule.action === 'add_tag' && rule.actionValue ? ` (#${rule.actionValue})` : ''}
                    </span>
                  </div>
                </div>

                <p className="mt-2.5 font-mono text-[11px] tabular-nums text-[var(--ws-text-secondary)]">
                  Executed {rule.runCount} time(s) ·{' '}
                  {rule.lastRunAt ? `Last run ${formatTimeFromIso(rule.lastRunAt)}` : 'Not triggered yet'}
                </p>
              </div>
            ))
          )}
        </section>

        {/* Execution History */}
        <section className="ws-card p-6 lg:col-span-5">
          <h3 className="mb-3 font-display text-base font-bold text-[var(--ws-text)]">
            Execution History ({logs.length})
          </h3>
          {logs.length === 0 ? (
            <p className="py-6 text-sm text-[var(--ws-text-secondary)]">
              No automation executions recorded yet. Click &ldquo;Run Rules Now&rdquo; to evaluate your workspace.
            </p>
          ) : (
            <div className="max-h-[540px] divide-y divide-[var(--ws-border)] overflow-y-auto">
              {logs.map((log) => (
                <div key={log.id} className="py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--ws-text)]">{log.ruleName}</span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--ws-text-secondary)]">
                      {formatTimeFromIso(log.timestamp)}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--ws-text-secondary)]">{log.message}</p>
                  <p className="mt-0.5 text-[11px] font-medium text-[#6D4CC3] dark:text-[#C8B2FF]">
                    Target: {log.targetLabel}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Create Rule Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Build Automation Rule"
        subtitle="Define a trigger event, optional condition filter, and local workspace action."
      >
        <form onSubmit={handleCreateRule} className="space-y-4">
          {errors.length > 0 && (
            <div className="rounded-xl border border-[#E58C9C] bg-[#FCE7F3] px-4 py-2.5 text-xs text-[var(--ws-error-text)]">
              {errors.join(' ')}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Rule Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Tag urgent approaching deadlines"
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">1. Trigger Event</label>
              <select
                value={trigger}
                onChange={(e) => setTrigger(e.target.value as AutomationTrigger)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                {Object.entries(TRIGGER_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">2. Action</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as AutomationActionType)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                {Object.entries(ACTION_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Priority Condition</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority | 'any')}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                <option value="any">Any priority</option>
                <option value="urgent">Urgent only</option>
                <option value="high">High only</option>
                <option value="medium">Medium only</option>
                <option value="low">Low only</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Project Scope</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                <option value="any">All projects</option>
                {projects
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>
            {trigger === 'deadline_approaching' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Days Before Due</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={daysBefore}
                  onChange={(e) => setDaysBefore(Number(e.target.value))}
                  className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-xs"
                />
              </div>
            )}
          </div>

          {action === 'add_tag' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Tag to Apply</label>
              <input
                type="text"
                value={actionValue}
                onChange={(e) => setActionValue(e.target.value)}
                placeholder="e.g., attention"
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2 text-xs"
              />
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
              Save Rule
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
