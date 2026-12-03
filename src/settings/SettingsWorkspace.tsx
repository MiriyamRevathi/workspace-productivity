import React, { useState } from 'react';
import {
  Database,
  Download,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import type { Priority } from '../types/domain';
import { toDateKey } from '../utils/dates';

export function SettingsWorkspace() {
  const preferences = useWorkSphereStore((s) => s.preferences);
  const backups = useWorkSphereStore((s) => s.backups);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const notes = useWorkSphereStore((s) => s.notes);

  const updatePreferences = useWorkSphereStore((s) => s.updatePreferences);
  const createBackup = useWorkSphereStore((s) => s.createBackup);
  const restoreBackup = useWorkSphereStore((s) => s.restoreBackup);
  const deleteBackup = useWorkSphereStore((s) => s.deleteBackup);
  const exportJson = useWorkSphereStore((s) => s.exportJson);
  const importJson = useWorkSphereStore((s) => s.importJson);
  const loadSampleWorkspace = useWorkSphereStore((s) => s.loadSampleWorkspace);
  const resetWorkspace = useWorkSphereStore((s) => s.resetWorkspace);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [backupLabel, setBackupLabel] = useState('');
  const [confirmResetText, setConfirmResetText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const handleExport = async () => {
    const json = await exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `worksphere-backup-${toDateKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported WorkSphere JSON backup');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        await importJson(text);
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Failed to parse backup JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile & Theme */}
        <section className="ws-card space-y-5 p-6">
          <h2 className="font-display text-base font-bold text-[var(--ws-text)]">
            Profile & Theme Preferences
          </h2>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Display Name</label>
            <input
              type="text"
              value={preferences.userName}
              onChange={(e) => updatePreferences({ userName: e.target.value })}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold">Lavender Theme Appearance</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => updatePreferences({ theme: 'light' })}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition-colors ${
                  preferences.theme === 'light'
                    ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)] text-[#6D4CC3]'
                    : 'border-[var(--ws-border)] text-[var(--ws-text-secondary)]'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span>Light Lavender</span>
              </button>
              <button
                type="button"
                onClick={() => updatePreferences({ theme: 'dark' })}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition-colors ${
                  preferences.theme === 'dark'
                    ? 'border-[#A78BFA] bg-[var(--ws-soft-lavender)] text-[#D1C1FF]'
                    : 'border-[var(--ws-border)] text-[var(--ws-text-secondary)]'
                }`}
              >
                <Moon className="h-4 w-4" />
                <span>Dark Plum</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Week Starts On</label>
              <select
                value={preferences.weekStartsOn}
                onChange={(e) =>
                  updatePreferences({ weekStartsOn: Number(e.target.value) as 0 | 1 })
                }
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                <option value={1}>Monday</option>
                <option value={0}>Sunday</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Default Task Priority</label>
              <select
                value={preferences.defaultTaskPriority}
                onChange={(e) =>
                  updatePreferences({ defaultTaskPriority: e.target.value as Priority })
                }
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-xs"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
        </section>

        {/* Productivity & Focus Defaults */}
        <section className="ws-card space-y-5 p-6">
          <h2 className="font-display text-base font-bold text-[var(--ws-text)]">
            Productivity & Focus Defaults
          </h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Default Task Estimate (min)
              </label>
              <input
                type="number"
                min={5}
                max={480}
                value={preferences.defaultTaskEstimate}
                onChange={(e) =>
                  updatePreferences({ defaultTaskEstimate: Math.max(5, Number(e.target.value)) })
                }
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">
                Daily Focus Goal (min)
              </label>
              <input
                type="number"
                min={15}
                max={720}
                value={preferences.dailyFocusGoalMinutes}
                onChange={(e) =>
                  updatePreferences({
                    dailyFocusGoalMinutes: Math.max(15, Number(e.target.value)),
                  })
                }
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Pomodoro Focus (min)</label>
              <input
                type="number"
                min={5}
                max={120}
                value={preferences.pomodoroFocusMinutes}
                onChange={(e) =>
                  updatePreferences({
                    pomodoroFocusMinutes: Math.max(5, Number(e.target.value)),
                  })
                }
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Short Break (min)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={preferences.pomodoroShortBreak}
                onChange={(e) =>
                  updatePreferences({
                    pomodoroShortBreak: Math.max(1, Number(e.target.value)),
                  })
                }
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[var(--ws-surface-soft)] p-4 text-xs text-[var(--ws-text-secondary)]">
            <div className="flex items-center gap-2 font-semibold text-[var(--ws-text)]">
              <Database className="h-4 w-4 text-[#6D4CC3]" />
              <span>Local IndexedDB Storage Summary</span>
            </div>
            <p className="mt-1 font-mono tabular-nums">
              {tasks.length} tasks · {projects.length} projects · {notes.length} notes · All data stored locally in your browser.
            </p>
          </div>
        </section>
      </div>

      {/* Local Backups & Export/Import */}
      <section className="ws-card space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--ws-text)]">
              Local Backups, Export & Recovery
            </h2>
            <p className="text-xs text-[var(--ws-text-secondary)]">
              Create versioned local recovery points or transfer your workspace as portable JSON.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3.5 text-xs font-semibold text-[var(--ws-text)] hover:border-[#A78BFA]"
            >
              <Download className="h-3.5 w-3.5 text-[#6D4CC3]" />
              <span>Export JSON</span>
            </button>

            <label className="flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3.5 text-xs font-semibold text-[var(--ws-text)] hover:border-[#A78BFA]">
              <Upload className="h-3.5 w-3.5 text-[#6D4CC3]" />
              <span>Import JSON</span>
              <input type="file" accept=".json,application/json" onChange={handleImportFile} className="hidden" />
            </label>
          </div>
        </div>

        {importError && (
          <div className="rounded-xl border border-[#E58C9C] bg-[#FCE7F3] px-4 py-3 text-xs text-[var(--ws-error-text)]">
            {importError}
          </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await createBackup(backupLabel || `Manual Backup ${new Date().toLocaleTimeString()}`);
            setBackupLabel('');
          }}
          className="flex flex-wrap gap-2.5"
        >
          <input
            type="text"
            value={backupLabel}
            onChange={(e) => setBackupLabel(e.target.value)}
            placeholder="Snapshot label (e.g., Before Q1 Reset)"
            className="min-w-[220px] flex-1 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2 text-xs"
          />
          <button
            type="submit"
            className="flex h-9 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-4 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Create Local Snapshot</span>
          </button>
        </form>

        {backups.length > 0 && (
          <div className="divide-y divide-[var(--ws-border)] rounded-xl border border-[var(--ws-border)]">
            {backups.map((bkp) => (
              <div key={bkp.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                <div>
                  <p className="font-semibold text-[var(--ws-text)]">{bkp.label}</p>
                  <p className="font-mono text-[11px] text-[var(--ws-text-secondary)]">
                    {new Date(bkp.createdAt).toLocaleString()} · {bkp.itemCount} records
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => restoreBackup(bkp.id)}
                    className="flex items-center gap-1 rounded-lg bg-[var(--ws-soft-lavender)] px-3 py-1.5 font-semibold text-[#6D4CC3]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteBackup(bkp.id)}
                    aria-label="Delete snapshot"
                    className="rounded-lg p-1.5 text-[var(--ws-text-secondary)] hover:text-[var(--ws-error-text)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Reset / Re-seed Danger Zone */}
      <section className="ws-card border-[#E58C9C]/60 p-6">
        <h2 className="font-display text-base font-bold text-[var(--ws-error-text)]">
          Workspace Recovery & Reset
        </h2>
        <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
          Reload the initial sample dataset or permanently clear all active workspace records. Type{' '}
          <span className="font-mono font-bold text-[var(--ws-text)]">RESET</span> to enable clearing.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => loadSampleWorkspace()}
            className="rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-4 py-2 text-xs font-semibold text-[var(--ws-text)] hover:border-[#A78BFA]"
          >
            Reload Sample Workspace
          </button>

          <input
            type="text"
            value={confirmResetText}
            onChange={(e) => setConfirmResetText(e.target.value)}
            placeholder="Type RESET to confirm"
            className="w-44 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-xs"
          />

          <button
            type="button"
            disabled={confirmResetText !== 'RESET'}
            onClick={async () => {
              await resetWorkspace();
              setConfirmResetText('');
            }}
            className="rounded-xl bg-[#A63A50] px-4 py-2 text-xs font-semibold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
          >
            Reset All Data
          </button>
        </div>
      </section>
    </div>
  );
}
