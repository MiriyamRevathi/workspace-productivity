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

