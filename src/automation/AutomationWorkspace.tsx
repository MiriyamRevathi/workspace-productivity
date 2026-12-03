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

