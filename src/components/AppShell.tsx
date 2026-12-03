import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  CheckSquare,
  Clock,
  ClipboardCheck,
  Compass,
  Flame,
  FolderKanban,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Newspaper,
  Pause,
  Play,
  Plus,
  Search,
  Settings,
  Square,
  Target,
  Workflow,
  X,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import type { WorkspaceView } from '../types/domain';
import { computeElapsedSeconds } from '../time-tracking/timerService';
import { formatDurationSeconds } from '../utils/dates';

interface NavGroup {
  label: string;
  items: { id: WorkspaceView; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Home Dashboard', icon: LayoutDashboard },
      { id: 'tasks', label: 'Tasks', icon: CheckSquare },
      { id: 'projects', label: 'Projects', icon: FolderKanban },
      { id: 'calendar', label: 'Calendar Studio', icon: Calendar },
      { id: 'notes', label: 'Knowledge Base', icon: BookOpen },
    ],
  },
  {
    label: 'Execution',
    items: [
      { id: 'habits', label: 'Habit Tracker', icon: Flame },
      { id: 'goals', label: 'Goals & Milestones', icon: Target },
      { id: 'time', label: 'Time Tracking', icon: Clock },
      { id: 'focus', label: 'Focus Studio', icon: Compass },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { id: 'automation', label: 'Automation', icon: Workflow },
      { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      { id: 'templates', label: 'Templates', icon: LayoutTemplate },
      { id: 'reviews', label: 'Review Studio', icon: ClipboardCheck },
      { id: 'settings', label: 'Settings & Data', icon: Settings },
    ],
  },
];

const VIEW_TITLES: Record<WorkspaceView, string> = {
  dashboard: 'Home Dashboard',
  tasks: 'Task Management',
  projects: 'Project Management',
  calendar: 'Calendar Studio',
  notes: 'Notes & Knowledge Base',
  habits: 'Habit Tracker',
  goals: 'Goals & Milestones',
  time: 'Time Tracking',
  focus: 'Focus Studio',
  automation: 'Workflow Automation',
  analytics: 'Productivity Analytics',
  templates: 'Templates Library',
  reviews: 'Review & Planning Studio',
  settings: 'Settings & Data Management',
};

interface AppShellProps {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
  onQuickCreateTask: () => void;
}

export function AppShell({ children, rightPanel, onQuickCreateTask }: AppShellProps) {
  const activeView = useWorkSphereStore((s) => s.activeView);
  const setActiveView = useWorkSphereStore((s) => s.setActiveView);
  const setCommandPaletteOpen = useWorkSphereStore((s) => s.setCommandPaletteOpen);
  const activeTimer = useWorkSphereStore((s) => s.activeTimer);
  const pauseTimer = useWorkSphereStore((s) => s.pauseTimer);
  const resumeTimer = useWorkSphereStore((s) => s.resumeTimer);
  const stopTimer = useWorkSphereStore((s) => s.stopTimer);
  const toastMessage = useWorkSphereStore((s) => s.toastMessage);
  const preferences = useWorkSphereStore((s) => s.preferences);
  const currentUser = useWorkSphereStore((s) => s.currentUser);
  const setShowLanding = useWorkSphereStore((s) => s.setShowLanding);
  const signOutAccount = useWorkSphereStore((s) => s.signOutAccount);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(248);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Sync dark-plum class on html element
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  // Live refresh-safe timer ticker
  useEffect(() => {
    if (!activeTimer) {
      setElapsedSec(0);
      return;
    }
    setElapsedSec(computeElapsedSeconds(activeTimer));
    if (!activeTimer.isRunning) return;

    const id = window.setInterval(() => {
      setElapsedSec(computeElapsedSeconds(activeTimer));
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTimer]);

  const startResizeSidebar = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = sidebarWidth;
    const onMove = (ev: MouseEvent) => {
      const next = Math.min(310, Math.max(210, startW + (ev.clientX - startX)));
      setSidebarWidth(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between px-5 py-5">
        <button
          type="button"
          onClick={() => {
            setActiveView('dashboard');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ws-gradient-accent text-sm font-extrabold text-white shadow-sm">
            W
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-[var(--ws-text)] whitespace-nowrap">
            WorkSphere
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-2 px-4 pb-3">
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-soft)] px-3 py-2 text-xs text-[var(--ws-text-secondary)] transition-colors hover:border-[#7C3AED] hover:text-[var(--ws-text)]"
        >
          <span className="flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-[#7C3AED]" />
            <span>Search or jump...</span>
          </span>
          <span className="font-mono text-[11px] opacity-80">Ctrl K</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setShowLanding(true);
            setMobileMenuOpen(false);
          }}
          className="flex w-full items-center justify-between rounded-xl border border-[#EC4899]/25 bg-[#FCE7F3]/50 px-3 py-2 text-xs font-semibold text-[#9D174D] transition-colors hover:border-[#EC4899]/60 hover:bg-[#FCE7F3] dark:bg-[#3A1C33] dark:text-[#F9A8D4]"
        >
          <span className="flex items-center gap-2 whitespace-nowrap">
            <Newspaper className="h-3.5 w-3.5 text-[#EC4899]" />
            <span>Creative Posts</span>
          </span>
          <span className="text-[11px] opacity-75">Feed</span>
        </button>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6" aria-label="Primary Workspace Navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-[var(--ws-text-secondary)]">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--ws-soft-lavender)] font-semibold text-[#7C3AED] shadow-xs dark:text-[#C4B5FD]'
                        : 'text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)] hover:text-[var(--ws-text)]'
                    }`}
                  >
