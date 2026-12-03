import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  createNextRecurringTask,
  createTaskEntity,
  duplicateTaskEntity,
  getUnresolvedDependencies,
  validateTaskInput,
  wouldCreateDependencyCycle,
} from '../tasks/taskService';
import {
  buildGanttTimeline,
  computeProjectProgress,
  createProjectEntity,
  validateProjectInput,
} from '../projects/projectService';
import {
  createEventEntity,
  detectEventOverlaps,
  expandRecurringEvents,
  exportEventsToICS,
  rescheduleEventToDate,
} from '../calendar/calendarService';
import {
  createNoteEntity,
  extractInternalLinks,
  findBacklinks,
} from '../notes/noteService';
import {
  buildHabitHeatmap,
  computeHabitStats,
  createHabitEntity,
} from '../habits/habitService';
import { computeGoalProgress, createGoalEntity } from '../goals/goalService';
import {
  computeElapsedSeconds,
  computeTimeByProject,
  finalizeTimerToEntry,
  pauseTimerState,
  resumeTimerState,
  startNewTimer,
} from '../time-tracking/timerService';
import {
  evaluateAutomationRules,
  validateAutomationRule,
} from '../automation/automationEngine';
import { globalSearch } from '../search/searchService';
import { computeFullAnalytics } from '../analytics/analyticsService';
import {
  clearAllWorkspaceData,
  createBackupSnapshot,
  exportWorkspacePayload,
  importWorkspacePayload,
  loadFullState,
  putItem,
  resetDbConnection,
} from '../persistence/db';
import { addDays } from '../utils/dates';
import {
  createLocalAuthRecord,
  validateRegistrationInput,
  verifyLocalCredentials,
} from '../auth/authService';
import { createInitialCreativePosts } from '../landing/creativePostsSeed';

describe('WorkSphere Productivity OS — Domain & Persistence Suite', () => {
  const today = '2026-11-26';

  beforeEach(async () => {
    resetDbConnection();
  });

  it('validates and executes Task CRUD, duplication, dependencies, and recurrence', () => {
    expect(validateTaskInput({ title: '' }).valid).toBe(false);
    expect(
      validateTaskInput({ title: 'Valid', startDate: '2026-11-28', dueDate: '2026-11-26' }).valid
    ).toBe(false);

    const taskA = createTaskEntity({
      id: 't_a',
      title: 'Design Schema',
      dueDate: today,
      recurrence: 'weekly',
    });
    const taskB = createTaskEntity({
      id: 't_b',
      title: 'Implement Persistence',
      dependencies: ['t_a'],
    });
    const taskC = createTaskEntity({
      id: 't_c',
      title: 'Verify Backups',
      dependencies: ['t_b'],
    });

    const all = [taskA, taskB, taskC];
    // Cycle detection: adding t_c as dependency of t_a would form a cycle t_a -> t_c -> t_b -> t_a
    expect(wouldCreateDependencyCycle(all, 't_a', 't_c')).toBe(true);
    expect(wouldCreateDependencyCycle(all, 't_c', 't_a')).toBe(false);

    // Unresolved dependencies
    expect(getUnresolvedDependencies(taskB, all).map((t) => t.id)).toEqual(['t_a']);

    // Recurrence spawns next weekly task
    const nextTask = createNextRecurringTask(taskA);
    expect(nextTask).not.toBeNull();
    expect(nextTask?.dueDate).toBe(addDays(today, 7));
    expect(nextTask?.status).toBe('todo');

    // Duplication resets status and appends (Copy)
    const dup = duplicateTaskEntity({ ...taskA, status: 'done' });
    expect(dup.title).toContain('(Copy)');
    expect(dup.status).toBe('todo');
  });

  it('validates Project CRUD, calculates derived progress, and builds Gantt layout', () => {
    expect(
      validateProjectInput({ name: 'Launch', startDate: '2026-12-10', endDate: '2026-12-01' }).valid
    ).toBe(false);

    const project = createProjectEntity({
      id: 'p_1',
      name: 'Core Platform',
      startDate: '2026-11-20',
      endDate: '2026-12-10',
      milestones: [
        { id: 'm1', title: 'Alpha', dueDate: '2026-11-25', completed: true },
        { id: 'm2', title: 'Beta', dueDate: '2026-12-05', completed: false },
      ],
    });

    const tasks = [
      createTaskEntity({ title: 'T1', projectId: 'p_1', status: 'done' }),
      createTaskEntity({ title: 'T2', projectId: 'p_1', status: 'in_progress', dueDate: '2026-11-24' }),
    ];

    const progress = computeProjectProgress(project, tasks, today);
    expect(progress.totalTasks).toBe(2);
    expect(progress.completedTasks).toBe(1);
    expect(progress.overdueTasks).toBe(1);
    expect(progress.percent).toBe(50); // 1 done task + 1 done milestone out of 4 units

    const gantt = buildGanttTimeline([project], tasks);
    expect(gantt.bars).toHaveLength(1);
    expect(gantt.bars[0].progress).toBe(50);
  });

  it('expands recurring calendar events, detects overlaps, reschedules, and exports ICS', () => {
    const evt1 = createEventEntity({
      id: 'e1',
      title: 'Daily Standup',
      start: '2026-11-26T09:00:00.000Z',
      end: '2026-11-26T09:30:00.000Z',
      recurrence: 'daily',
    });
    const evt2 = createEventEntity({
      id: 'e2',
      title: 'Design Sync',
      start: '2026-11-26T09:15:00.000Z',
      end: '2026-11-26T10:00:00.000Z',
      recurrence: 'none',
    });

    const expanded = expandRecurringEvents(
      [evt1, evt2],
      new Date('2026-11-26T00:00:00.000Z'),
      new Date('2026-11-28T23:59:59.000Z')
    );
    expect(expanded.length).toBe(4); // 3 daily occurrences + 1 one-off

    const overlaps = detectEventOverlaps(expanded);
    expect(overlaps.length).toBe(1);

    const moved = rescheduleEventToDate(evt2, '2026-11-29', 14);
    expect(moved.start.slice(0, 10)).toBe('2026-11-29');

    const ics = exportEventsToICS([evt1, evt2]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('RRULE:FREQ=DAILY');
    expect(ics).toContain('SUMMARY:Design Sync');
  });

  it('extracts note wiki-links and resolves backlinks accurately', () => {
    const noteA = createNoteEntity({
      id: 'n1',
      title: 'System Architecture',
      notebookId: 'nb1',
      content: 'Core hub note.',
    });
    const noteB = createNoteEntity({
      id: 'n2',
      title: 'Weekly Plan',
      notebookId: 'nb1',
      content: 'Review [[System Architecture]] and [[Deep Work]].',
    });

    expect(extractInternalLinks(noteB.content)).toEqual(['System Architecture', 'Deep Work']);
    const backlinks = findBacklinks(noteA, [noteA, noteB]);
    expect(backlinks.map((n) => n.id)).toEqual(['n2']);
  });

  it('calculates habit streaks, missed-day stats, and 12-week heatmap', () => {
    const habit = createHabitEntity({
      name: 'Deep Reading',
      frequency: 'daily',
      completions: {
        [today]: true,
        [addDays(today, -1)]: true,
        [addDays(today, -2)]: true,
        [addDays(today, -5)]: true,
        [addDays(today, -6)]: true,
      },
    });

    const stats = computeHabitStats(habit, today);
    expect(stats.currentStreak).toBe(3);
    expect(stats.longestStreak).toBe(3);
    expect(stats.totalCompletions).toBe(5);

    const heatmap = buildHabitHeatmap([habit], 12, today);
    expect(heatmap).toHaveLength(84);
    expect(heatmap[heatmap.length - 1].intensity).toBe(4);
  });

  it('calculates goal progress across milestones, linked tasks, and linked projects', () => {
    const project = createProjectEntity({ id: 'p_g', name: 'Launch' });
    const tasks = [
      createTaskEntity({ id: 't_1', title: 'Done Task', projectId: 'p_g', status: 'done' }),
      createTaskEntity({ id: 't_2', title: 'Open Task', projectId: 'p_g', status: 'todo' }),
    ];
    const goal = createGoalEntity({
      title: 'Ship Release',
      deadline: '2026-12-31',
      milestones: [
        { id: 'gm1', title: 'M1', completed: true, dueDate: null },
        { id: 'gm2', title: 'M2', completed: false, dueDate: null },
      ],
      linkedProjectIds: ['p_g'],
      linkedTaskIds: ['t_1', 't_2'],
    });

    const prog = computeGoalProgress(goal, tasks, [project]);
    expect(prog.percent).toBe(50);
    expect(prog.completedMilestones).toBe(1);
    expect(prog.completedLinkedTasks).toBe(1);
  });

  it('maintains reliable refresh-safe timer math across pause, resume, and finalize', () => {
    const t0 = 1_700_000_000_000;
    const running = startNewTimer({ description: 'Architecture Review', projectId: 'p1', nowMs: t0 });
    expect(computeElapsedSeconds(running, t0 + 90_000)).toBe(90);

    const paused = pauseTimerState(running, t0 + 90_000);
    expect(paused.isRunning).toBe(false);
    // Still 90s even 5 minutes later while paused
    expect(computeElapsedSeconds(paused, t0 + 390_000)).toBe(90);

    const resumed = resumeTimerState(paused, t0 + 390_000);
    expect(computeElapsedSeconds(resumed, t0 + 420_000)).toBe(120);

    const entry = finalizeTimerToEntry(resumed, t0 + 420_000);
    expect(entry.durationSeconds).toBe(120);

    const dist = computeTimeByProject([entry], [createProjectEntity({ id: 'p1', name: 'Core' })]);
    expect(dist[0].percent).toBe(100);
  });

  it('validates and executes workflow automation rules and logs actions', () => {
    expect(validateAutomationRule({ name: '', trigger: 'task_overdue', action: 'mark_review' }).valid).toBe(false);

    const overdueTask = createTaskEntity({
      id: 't_ov',
      title: 'Overdue Report',
      dueDate: addDays(today, -2),
      status: 'todo',
    });

    const result = evaluateAutomationRules({
      rules: [
        {
          id: 'r1',
          name: 'Flag Overdue',
          description: '',
          enabled: true,
          trigger: 'task_overdue',
          condition: { priority: 'any', projectId: 'any' },
          action: 'mark_review',
          actionValue: '',
          runCount: 0,
          lastRunAt: null,
          createdAt: new Date().toISOString(),
        },
      ],
      tasks: [overdueTask],
      projects: [],
      habits: [],
      events: [],
      todayKey: today,
    });

    expect(result.logs).toHaveLength(1);
    expect(result.updatedTasks[0].flaggedForReview).toBe(true);
    expect(result.updatedTasks[0].status).toBe('review');
    expect(result.updatedRules[0].runCount).toBe(1);
  });

  it('searches across tasks, projects, notes, events, habits, and goals', () => {
    const results = globalSearch('lavender', {
      tasks: [createTaskEntity({ title: 'Audit lavender palette' })],
      projects: [createProjectEntity({ name: 'Lavender Design Kit' })],
      notes: [createNoteEntity({ title: 'Color Spec', notebookId: 'nb1', content: 'Uses lavender tokens' })],
      events: [],
      habits: [],
      goals: [],
    });

    expect(results.length).toBe(3);
    expect(results.map((r) => r.entityType)).toContain('project');
    expect(results.map((r) => r.entityType)).toContain('task');
    expect(results.map((r) => r.entityType)).toContain('note');
  });

  it('persists, exports, imports, and backs up full workspace data in IndexedDB', async () => {
    const testDb = `worksphere_test_${Date.now()}`;
    await clearAllWorkspaceData(testDb);

    const project = createProjectEntity({ id: 'p_persist', name: 'Persisted Project' });
    const task = createTaskEntity({ id: 't_persist', title: 'Persisted Task', projectId: 'p_persist' });

    await putItem('projects', project, testDb);
    await putItem('tasks', task, testDb);

    const loaded = await loadFullState(testDb);
    expect(loaded.projects).toHaveLength(1);
    expect(loaded.tasks).toHaveLength(1);
    expect(loaded.tasks[0].title).toBe('Persisted Task');

    const snapshot = await createBackupSnapshot('Pre-migration', testDb);
    expect(snapshot.itemCount).toBe(2);

    const exported = await exportWorkspacePayload(testDb);
    expect(exported.tasks[0].id).toBe('t_persist');

    await clearAllWorkspaceData(testDb);
    const cleared = await loadFullState(testDb);
    expect(cleared.tasks).toHaveLength(0);

    await importWorkspacePayload(exported, testDb);
    const restored = await loadFullState(testDb);
    expect(restored.tasks).toHaveLength(1);
    expect(restored.projects[0].name).toBe('Persisted Project');
  });

  it('computes real productivity analytics accurately from stored data', () => {
    const project = createProjectEntity({ id: 'p_an', name: 'Analytics Proj' });
    const tasks = [
      createTaskEntity({ title: 'Done 1', projectId: 'p_an', status: 'done', completedAt: `${today}T10:00:00.000Z` }),
      createTaskEntity({ title: 'Overdue 1', projectId: 'p_an', status: 'todo', dueDate: addDays(today, -1) }),
    ];
    const report = computeFullAnalytics({
      tasks,
      projects: [project],
      habits: [createHabitEntity({ name: 'Walk', completions: { [today]: true } })],
      goals: [],
      timeEntries: [
        {
          id: 'te1',
          taskId: null,
          projectId: 'p_an',
          description: 'Build',
          startTime: `${today}T09:00:00.000Z`,
          endTime: `${today}T10:00:00.000Z`,
          durationSeconds: 3600,
          manual: false,
          tags: [],
          createdAt: `${today}T10:00:00.000Z`,
        },
      ],
      focusSessions: [
        {
          id: 'fs1',
          mode: 'pomodoro',
          focusMinutes: 25,
          breakMinutes: 5,
          taskId: null,
          projectId: 'p_an',
          distractions: [],
          completed: true,
          startedAt: `${today}T09:00:00.000Z`,
          completedAt: `${today}T09:25:00.000Z`,
        },
      ],
      todayKey: today,
    });

    expect(report.tasksTotal).toBe(2);
    expect(report.tasksCompleted).toBe(1);
    expect(report.tasksOverdue).toBe(1);
    expect(report.completionRatePercent).toBe(50);
    expect(report.todayFocusMinutes).toBe(25);
    expect(report.totalTrackedMinutes).toBe(60);
    expect(report.projectTimeDistribution[0].projectName).toBe('Analytics Proj');
  });

  it('validates registration, hashes passwords with PBKDF2, and verifies local credentials', async () => {
    expect(
      validateRegistrationInput({ name: 'A', email: 'maya@example.com', password: 'password123' }).valid
    ).toBe(false);
    expect(
      validateRegistrationInput({ name: 'Maya Lin', email: 'bad-email', password: 'password123' }).valid
    ).toBe(false);
    expect(
      validateRegistrationInput({ name: 'Maya Lin', email: 'maya@example.com', password: 'short' }).valid
    ).toBe(false);

    const created = await createLocalAuthRecord(
      { name: 'Maya Lin', email: 'Maya@Example.com', password: 'strong-passphrase-2026' },
      []
    );
    expect(created.error).toBeUndefined();
    expect(created.record).toBeDefined();
    expect(created.record!.email).toBe('maya@example.com');
    expect(created.record!.passwordHashHex).not.toContain('strong-passphrase-2026');
    expect(created.record!.saltHex.length).toBe(32);

    const duplicate = await createLocalAuthRecord(
      { name: 'Maya Clone', email: 'maya@example.com', password: 'another-strong-password' },
      [created.record!]
    );
    expect(duplicate.record).toBeUndefined();
    expect(duplicate.error).toBeTruthy();

    const wrongPass = await verifyLocalCredentials(
      'maya@example.com',
      'wrong-password-123',
      [created.record!]
    );
    expect(wrongPass.user).toBeUndefined();
    expect(wrongPass.error).toBeTruthy();

    const validLogin = await verifyLocalCredentials(
      'MAYA@EXAMPLE.COM',
      'strong-passphrase-2026',
      [created.record!]
    );
    expect(validLogin.error).toBeUndefined();
    expect(validLogin.user?.email).toBe('maya@example.com');
    expect(validLogin.user?.name).toBe('Maya Lin');
  });

  it('persists creative posts and local auth accounts in IndexedDB v2', async () => {
    const testDb = `worksphere_v2_test_${Date.now()}`;
    await clearAllWorkspaceData(testDb);

    const seedPosts = createInitialCreativePosts();
    expect(seedPosts.length).toBeGreaterThanOrEqual(6);

    const authResult = await createLocalAuthRecord(
      { name: 'Devon Ortiz', email: 'devon@studio.local', password: 'studio-pass-2026' },
      []
    );
    expect(authResult.record).toBeDefined();

    await putItem('authUsers', authResult.record!, testDb);
    await putItem('creativePosts', seedPosts[0], testDb);

    const loaded = await loadFullState(testDb);
    expect(loaded.authUsers).toHaveLength(1);
    expect(loaded.authUsers[0].email).toBe('devon@studio.local');
    expect(loaded.creativePosts).toHaveLength(1);
    expect(loaded.creativePosts[0].id).toBe(seedPosts[0].id);
  });
});
