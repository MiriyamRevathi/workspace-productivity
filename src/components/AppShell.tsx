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
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-[var(--ws-border)] px-4 py-3.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveView('settings');
              setMobileMenuOpen(false);
            }}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors hover:bg-[var(--ws-surface-soft)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full ws-gradient-accent font-display text-xs font-bold text-white shadow-xs">
              {(currentUser?.name ?? preferences.userName)
                .split(' ')
                .map((w) => w[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[var(--ws-text)]">
                {currentUser?.name ?? preferences.userName}
              </p>
              <p className="truncate text-xs text-[var(--ws-text-secondary)]">
                {currentUser?.email ?? 'Local Workspace'}
              </p>
            </div>
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                signOutAccount();
              }}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--ws-border)] text-[var(--ws-text-secondary)] transition-colors hover:border-[#F43F5E]/50 hover:bg-[#FFE4E6] hover:text-[#E11D48] dark:hover:bg-[#3F1D2B] dark:hover:text-[#FDA4AF]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen w-full bg-[var(--ws-bg)] text-[var(--ws-text)]">
      {/* Desktop Sidebar */}
      <aside
        style={{ width: `${sidebarWidth}px` }}
        className="relative hidden shrink-0 border-r border-[var(--ws-border)] bg-[var(--ws-surface)] lg:block"
      >
        <div className="sticky top-0 h-screen">{renderSidebarContent()}</div>
        <div
          onMouseDown={startResizeSidebar}
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize sidebar"
          className="absolute right-0 top-0 h-full w-1 cursor-col-resize transition-colors hover:bg-[#A78BFA]/50"
        />
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 flex bg-[#29243A]/40 lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <aside className="h-full w-64 border-r border-[var(--ws-border)] bg-[var(--ws-surface)] shadow-xl">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Toolbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-6 border-b border-[var(--ws-border)] bg-[var(--ws-surface)]/95 px-5 backdrop-blur-sm lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[var(--ws-text-secondary)] sm:inline whitespace-nowrap">
                WorkSphere
              </span>
              <span className="hidden text-[var(--ws-text-secondary)] sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="truncate font-display text-base font-bold text-[var(--ws-text)]">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {activeTimer && (
              <div className="hidden items-center gap-2 rounded-xl border border-[#A78BFA]/50 bg-[var(--ws-soft-lavender)] px-3 py-1.5 text-xs md:flex">
                <button
                  type="button"
                  onClick={() => setActiveView('time')}
                  className="max-w-[150px] truncate font-medium text-[var(--ws-text)]"
                >
                  {activeTimer.description}
                </button>
                <span className="font-mono font-semibold tabular-nums text-[#6D4CC3] dark:text-[#D1C1FF]">
                  {formatDurationSeconds(elapsedSec)}
                </span>
                {activeTimer.isRunning ? (
                  <button
                    type="button"
                    onClick={() => pauseTimer()}
                    aria-label="Pause timer"
                    className="rounded-md p-1 text-[#6D4CC3] hover:bg-white/60"
                  >
                    <Pause className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => resumeTimer()}
                    aria-label="Resume timer"
                    className="rounded-md p-1 text-[#6D4CC3] hover:bg-white/60"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => stopTimer()}
                  aria-label="Stop and save timer"
                  className="rounded-md p-1 text-[#A63A50] hover:bg-white/60"
                >
                  <Square className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              aria-label="Open Command Center"
              className="flex h-10 items-center gap-2 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 text-xs font-medium text-[var(--ws-text-secondary)] transition-colors hover:border-[#7C3AED] hover:text-[var(--ws-text)] whitespace-nowrap shrink-0"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Command</span>
            </button>

            <button
              type="button"
              onClick={onQuickCreateTask}
              className="flex h-10 items-center gap-2 rounded-xl ws-gradient-accent px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </button>
          </div>
        </header>

        {/* Central Viewport + Optional Right Inspector */}
        <div className="flex min-w-0 flex-1">
          <main className="min-w-0 flex-1 px-5 py-6 lg:px-8 lg:py-7">{children}</main>
          {rightPanel && (
            <aside className="hidden w-[390px] shrink-0 border-l border-[var(--ws-border)] bg-[var(--ws-surface)] xl:block">
              <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">{rightPanel}</div>
            </aside>
          )}
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#A78BFA]/40 bg-[#29243A] px-4 py-3 text-sm font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
