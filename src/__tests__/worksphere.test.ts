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

