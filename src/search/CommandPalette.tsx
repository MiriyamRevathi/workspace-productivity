import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  Compass,
  FileText,
  FolderKanban,
  Plus,
  Repeat,
  Search,
  Target,
  Timer,
  Workflow,
  X,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import { globalSearch } from './searchService';
import type { WorkspaceView } from '../types/domain';
import { toDateKey } from '../utils/dates';

interface QuickCommand {
  id: string;
  label: string;
  hint: string;
  action: () => void;
}

export function CommandPalette() {
  const open = useWorkSphereStore((s) => s.commandPaletteOpen);
  const setOpen = useWorkSphereStore((s) => s.setCommandPaletteOpen);
  const setActiveView = useWorkSphereStore((s) => s.setActiveView);
  const setSelectedTaskId = useWorkSphereStore((s) => s.setSelectedTaskId);
  const setSelectedProjectId = useWorkSphereStore((s) => s.setSelectedProjectId);
  const setSelectedNoteId = useWorkSphereStore((s) => s.setSelectedNoteId);

  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const notes = useWorkSphereStore((s) => s.notes);
  const events = useWorkSphereStore((s) => s.events);
  const habits = useWorkSphereStore((s) => s.habits);
  const goals = useWorkSphereStore((s) => s.goals);
  const notebooks = useWorkSphereStore((s) => s.notebooks);

  const addTask = useWorkSphereStore((s) => s.addTask);
  const addNote = useWorkSphereStore((s) => s.addNote);
  const startTimer = useWorkSphereStore((s) => s.startTimer);
  const runAutomationsNow = useWorkSphereStore((s) => s.runAutomationsNow);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [open, setOpen]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const searchResults = useMemo(
    () => globalSearch(query, { tasks, projects, notes, events, habits, goals }, 14),
    [query, tasks, projects, notes, events, habits, goals]
  );

  const quickCommands: QuickCommand[] = useMemo(() => {
    const navItems: { label: string; view: WorkspaceView }[] = [
      { label: 'Go to Home Dashboard', view: 'dashboard' },
      { label: 'Go to Tasks Workspace', view: 'tasks' },
      { label: 'Go to Projects & Gantt', view: 'projects' },
      { label: 'Go to Calendar Studio', view: 'calendar' },
      { label: 'Go to Knowledge Base Notes', view: 'notes' },
      { label: 'Go to Habit Tracker', view: 'habits' },
      { label: 'Go to Goals & Milestones', view: 'goals' },
      { label: 'Go to Time Tracking', view: 'time' },
      { label: 'Go to Focus Studio', view: 'focus' },
      { label: 'Go to Workflow Automation', view: 'automation' },
      { label: 'Go to Productivity Analytics', view: 'analytics' },
      { label: 'Go to Templates Library', view: 'templates' },
      { label: 'Go to Review & Planning Studio', view: 'reviews' },
      { label: 'Go to Settings & Data', view: 'settings' },
    ];

    const base: QuickCommand[] = [
      {
        id: 'cmd_new_task',
        label: query.trim() ? `Create Task: "${query.trim()}"` : 'Quick Create Task for Today',
        hint: 'Task',
        action: async () => {
          const title = query.trim() || 'New Priority Task';
          const created = await addTask({ title, dueDate: toDateKey() });
          setActiveView('tasks');
          setSelectedTaskId(created.id);
          setOpen(false);
        },
      },
      {
        id: 'cmd_new_note',
        label: query.trim() ? `Create Note: "${query.trim()}"` : 'Create New Knowledge Note',
        hint: 'Note',
        action: async () => {
          const notebookId = notebooks[0]?.id ?? 'nb_systems';
          const created = await addNote({
            title: query.trim() || 'Untitled Note',
            notebookId,
            content: `# ${query.trim() || 'Untitled Note'}\n\n`,
          });
          setActiveView('notes');
          setSelectedNoteId(created.id);
          setOpen(false);
        },
      },
      {
        id: 'cmd_start_timer',
        label: 'Start Live Time Tracker',
        hint: 'Timer',
        action: async () => {
          await startTimer({ description: query.trim() || 'Focused work block' });
          setActiveView('time');
          setOpen(false);
        },
      },
      {
        id: 'cmd_run_auto',
        label: 'Run Workflow Automations Now',
        hint: 'Automation',
        action: async () => {
          const count = await runAutomationsNow();
          showToast(count > 0 ? `Automation executed ${count} action(s)` : 'All rules up to date');
          setOpen(false);
        },
      },
      ...navItems.map((n) => ({
        id: `nav_${n.view}`,
        label: n.label,
        hint: 'Navigate',
        action: () => {
          setActiveView(n.view);
          setOpen(false);
        },
      })),
    ];

    if (!query.trim()) return base.slice(0, 10);
    const q = query.toLowerCase();
    return base.filter(
      (c) =>
        c.id === 'cmd_new_task' ||
        c.id === 'cmd_new_note' ||
        c.label.toLowerCase().includes(q) ||
        c.hint.toLowerCase().includes(q)
    );
  }, [
    query,
    addTask,
    addNote,
    notebooks,
    startTimer,
    runAutomationsNow,
    showToast,
    setActiveView,
    setSelectedTaskId,
    setSelectedNoteId,
    setOpen,
  ]);

  const combinedItems = useMemo(() => {
    const items: { id: string; kind: 'result' | 'command'; title: string; subtitle: string; badge: string; onSelect: () => void }[] = [];

    for (const r of searchResults) {
      items.push({
        id: `res_${r.entityType}_${r.id}`,
        kind: 'result',
        title: r.title,
        subtitle: r.subtitle,
        badge: r.entityType,
        onSelect: () => {
          setActiveView(r.targetView);
          if (r.entityType === 'task') setSelectedTaskId(r.id);
          if (r.entityType === 'project') setSelectedProjectId(r.id);
          if (r.entityType === 'note') setSelectedNoteId(r.id);
          setOpen(false);
        },
      });
    }

    for (const c of quickCommands) {
      items.push({
        id: c.id,
        kind: 'command',
        title: c.label,
        subtitle: c.hint,
        badge: c.hint,
        onSelect: c.action,
      });
    }

    return items;
  }, [
    searchResults,
    quickCommands,
    setActiveView,
    setSelectedTaskId,
    setSelectedProjectId,
    setSelectedNoteId,
    setOpen,
  ]);

  if (!open) return null;

  const renderIcon = (badge: string) => {
    switch (badge) {
      case 'task':
      case 'Task':
        return <CheckSquare className="h-4 w-4 text-[#6D4CC3]" />;
      case 'project':
        return <FolderKanban className="h-4 w-4 text-[#9D5BD2]" />;
      case 'note':
      case 'Note':
        return <FileText className="h-4 w-4 text-[#6D4CC3]" />;
      case 'event':
        return <Calendar className="h-4 w-4 text-[#D96B98]" />;
      case 'habit':
        return <Repeat className="h-4 w-4 text-[#8EBF9C]" />;
      case 'goal':
        return <Target className="h-4 w-4 text-[#E8B86D]" />;
      case 'Timer':
        return <Timer className="h-4 w-4 text-[#6D4CC3]" />;
      case 'Automation':
        return <Workflow className="h-4 w-4 text-[#6D4CC3]" />;
      case 'Navigate':
        return <Compass className="h-4 w-4 text-[var(--ws-text-secondary)]" />;
      default:
        return <Plus className="h-4 w-4 text-[#6D4CC3]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#29243A]/45 px-4 pt-[10vh] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="WorkSphere Command Center"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--ws-border)] bg-[var(--ws-surface)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--ws-border)] px-5 py-4">
          <Search className="h-5 w-5 text-[#6D4CC3]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((i) => Math.min(combinedItems.length - 1, i + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((i) => Math.max(0, i - 1));
              } else if (e.key === 'Enter' && combinedItems[activeIndex]) {
                e.preventDefault();
                combinedItems[activeIndex].onSelect();
              } else if (e.key === 'Escape') {
                setOpen(false);
              }
            }}
            placeholder="Search tasks, projects, notes, events, or type a command..."
            className="w-full bg-transparent text-sm text-[var(--ws-text)] placeholder:text-[var(--ws-text-secondary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] hover:text-[var(--ws-violet)]"
            aria-label="Close command palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {combinedItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--ws-text-secondary)]">
              No matching records or commands found.
            </div>
          ) : (
            combinedItems.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors ${
                    selected
                      ? 'bg-[var(--ws-soft-lavender)] text-[var(--ws-text)]'
                      : 'text-[var(--ws-text)] hover:bg-[var(--ws-surface-soft)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--ws-surface-soft)]">
                      {renderIcon(item.badge)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="truncate text-xs text-[var(--ws-text-secondary)]">{item.subtitle}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--ws-text-secondary)]" />
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--ws-border)] bg-[var(--ws-surface-soft)] px-5 py-2.5 text-xs text-[var(--ws-text-secondary)]">
          <span>Use Up/Down arrows and Enter to select</span>
          <span className="font-mono">Esc to close</span>
        </div>
      </div>
    </div>
  );
}
