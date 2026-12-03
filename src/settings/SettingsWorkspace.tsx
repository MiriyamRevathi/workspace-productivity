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
