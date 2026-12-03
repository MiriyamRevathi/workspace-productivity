import React, { useEffect, useState } from 'react';
import { useWorkSphereStore } from './store/useWorkSphereStore';
import { AppShell } from './components/AppShell';
import { CommandPalette } from './search/CommandPalette';
import { LoginModal } from './auth/LoginModal';
import { LandingPage } from './landing/LandingPage';
import { HomeDashboard } from './dashboard/HomeDashboard';
import { TasksWorkspace } from './tasks/TasksWorkspace';
import { TaskDetailPanel } from './tasks/TaskDetailPanel';
import { TaskFormModal } from './tasks/TaskFormModal';
import { ProjectsWorkspace } from './projects/ProjectsWorkspace';
import { CalendarStudio } from './calendar/CalendarStudio';
import { NotesWorkspace } from './notes/NotesWorkspace';
import { HabitsWorkspace } from './habits/HabitsWorkspace';
import { GoalsWorkspace } from './goals/GoalsWorkspace';
import { TimeTrackingWorkspace } from './time-tracking/TimeTrackingWorkspace';
import { FocusStudio } from './focus/FocusStudio';
import { AutomationWorkspace } from './automation/AutomationWorkspace';
import { AnalyticsWorkspace } from './analytics/AnalyticsWorkspace';
import { TemplatesWorkspace } from './templates/TemplatesWorkspace';
import { ReviewsWorkspace } from './reviews/ReviewsWorkspace';
import { SettingsWorkspace } from './settings/SettingsWorkspace';

export default function App() {
  const hydrated = useWorkSphereStore((s) => s.hydrated);
  const hydrate = useWorkSphereStore((s) => s.hydrate);
  const currentUser = useWorkSphereStore((s) => s.currentUser);
  const showLanding = useWorkSphereStore((s) => s.showLanding);
  const activeView = useWorkSphereStore((s) => s.activeView);
  const selectedTaskId = useWorkSphereStore((s) => s.selectedTaskId);
  const preferences = useWorkSphereStore((s) => s.preferences);
  const toastMessage = useWorkSphereStore((s) => s.toastMessage);

  const [quickTaskOpen, setQuickTaskOpen] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  // Keep dark-plum theme synced even while on the Landing Page
  useEffect(() => {
    const root = document.documentElement;
    if (preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [preferences.theme]);

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--ws-bg)] text-[var(--ws-text)]">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ws-gradient-accent font-display text-lg font-extrabold text-white shadow-md">
            W
          </div>
          <p className="mt-4 font-display text-sm font-semibold">
            Loading WorkSphere...
          </p>
          <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
            Restoring local IndexedDB storage
          </p>
        </div>
      </div>
    );
  }

  // Enforce login gate: unauthenticated users always view the Creative Posts Landing Page
  const shouldRenderLanding = showLanding || !currentUser;

  const renderWorkspace = () => {
    switch (activeView) {
      case 'dashboard':
        return <HomeDashboard onQuickCreateTask={() => setQuickTaskOpen(true)} />;
      case 'tasks':
        return <TasksWorkspace />;
      case 'projects':
        return <ProjectsWorkspace />;
      case 'calendar':
        return <CalendarStudio />;
      case 'notes':
        return <NotesWorkspace />;
      case 'habits':
        return <HabitsWorkspace />;
      case 'goals':
        return <GoalsWorkspace />;
      case 'time':
        return <TimeTrackingWorkspace />;
      case 'focus':
        return <FocusStudio />;
      case 'automation':
        return <AutomationWorkspace />;
      case 'analytics':
        return <AnalyticsWorkspace />;
      case 'templates':
        return <TemplatesWorkspace />;
      case 'reviews':
        return <ReviewsWorkspace />;
      case 'settings':
        return <SettingsWorkspace />;
      default:
        return <HomeDashboard onQuickCreateTask={() => setQuickTaskOpen(true)} />;
    }
  };

  return (
    <>
      {shouldRenderLanding ? (
        <>
          <LandingPage />
          {toastMessage && (
            <div
              role="status"
              className="fixed bottom-5 right-5 z-50 rounded-xl border border-[#EC4899]/40 bg-[#1E1333] px-4 py-3 text-sm font-medium text-white shadow-lg"
            >
              {toastMessage}
            </div>
          )}
        </>
      ) : (
        <>
          <AppShell
            onQuickCreateTask={() => setQuickTaskOpen(true)}
            rightPanel={
              activeView === 'tasks' && selectedTaskId ? <TaskDetailPanel /> : undefined
            }
          >
            {renderWorkspace()}
          </AppShell>

          <CommandPalette />

          <TaskFormModal
            open={quickTaskOpen}
            onClose={() => setQuickTaskOpen(false)}
          />
        </>
      )}

      <LoginModal />
    </>
  );
}
