import type {
  CalendarEvent,
  Goal,
  Habit,
  Note,
  Project,
  Task,
  WorkspaceView,
} from '../types/domain';

export interface SearchResultItem {
  id: string;
  entityType: 'task' | 'project' | 'note' | 'event' | 'habit' | 'goal';
  title: string;
  subtitle: string;
  targetView: WorkspaceView;
  score: number;
}

export interface SearchCorpus {
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  events: CalendarEvent[];
  habits: Habit[];
  goals: Goal[];
}

function scoreMatch(query: string, text: string, weight = 1): number {
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  const t = text.toLowerCase();
  if (t === q) return 100 * weight;
  if (t.startsWith(q)) return 80 * weight;
  const idx = t.indexOf(q);
  if (idx !== -1) return Math.max(30, 65 - idx) * weight;

  // Token match
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((tok) => t.includes(tok))) {
    return 45 * weight;
  }
  return 0;
}

export function globalSearch(query: string, corpus: SearchCorpus, limit = 24): SearchResultItem[] {
  const q = query.trim();
  if (!q) return [];

  const results: SearchResultItem[] = [];

  for (const task of corpus.tasks) {
    if (task.archived) continue;
    const s = Math.max(
      scoreMatch(q, task.title, 1.3),
      scoreMatch(q, task.description, 0.7),
      scoreMatch(q, task.tags.join(' '), 0.9)
    );
    if (s > 0) {
      results.push({
        id: task.id,
        entityType: 'task',
        title: task.title,
        subtitle: `${task.priority} priority · ${task.status.replace('_', ' ')}${task.dueDate ? ` · Due ${task.dueDate}` : ''}`,
        targetView: 'tasks',
        score: s,
      });
    }
  }

  for (const project of corpus.projects) {
    if (project.archived) continue;
    const s = Math.max(
      scoreMatch(q, project.name, 1.3),
      scoreMatch(q, project.description, 0.7),
      scoreMatch(q, project.notes, 0.5)
    );
    if (s > 0) {
      results.push({
        id: project.id,
        entityType: 'project',
        title: project.name,
        subtitle: `${project.status.replace('_', ' ')} · ${project.startDate} to ${project.endDate}`,
        targetView: 'projects',
        score: s,
      });
    }
  }

  for (const note of corpus.notes) {
    const s = Math.max(
      scoreMatch(q, note.title, 1.25),
      scoreMatch(q, note.content, 0.65),
      scoreMatch(q, note.tags.join(' '), 0.9)
    );
    if (s > 0) {
      results.push({
        id: note.id,
        entityType: 'note',
        title: note.title,
        subtitle: note.tags.length > 0 ? note.tags.join(' · ') : 'Knowledge Base Note',
        targetView: 'notes',
        score: s,
      });
    }
  }

  for (const evt of corpus.events) {
    const s = Math.max(scoreMatch(q, evt.title, 1.2), scoreMatch(q, evt.description, 0.6));
    if (s > 0) {
      results.push({
        id: evt.id,
        entityType: 'event',
        title: evt.title,
        subtitle: `${evt.category} · ${evt.start.slice(0, 10)}`,
        targetView: 'calendar',
        score: s,
      });
    }
  }

  for (const habit of corpus.habits) {
    if (habit.archived) continue;
    const s = Math.max(scoreMatch(q, habit.name, 1.1), scoreMatch(q, habit.category, 0.8));
    if (s > 0) {
      results.push({
        id: habit.id,
        entityType: 'habit',
        title: habit.name,
        subtitle: `${habit.category} · ${habit.frequency}`,
        targetView: 'habits',
        score: s,
      });
    }
  }

  for (const goal of corpus.goals) {
    const s = Math.max(scoreMatch(q, goal.title, 1.15), scoreMatch(q, goal.description, 0.6));
    if (s > 0) {
      results.push({
        id: goal.id,
        entityType: 'goal',
        title: goal.title,
        subtitle: `${goal.horizon === 'long_term' ? 'Long-term' : 'Short-term'} goal · Target ${goal.deadline}`,
        targetView: 'goals',
        score: s,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
