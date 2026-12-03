import type { CalendarCategory, CalendarEvent } from '../types/domain';
import { generateId } from '../utils/dates';

export const CALENDAR_CATEGORY_META: Record<
  CalendarCategory,
  { label: string; color: string; bg: string }
> = {
  work: { label: 'Work', color: '#6D4CC3', bg: '#EDE5FF' },
  meeting: { label: 'Meeting', color: '#9D5BD2', bg: '#F3EEFF' },
  focus: { label: 'Deep Focus', color: '#A78BFA', bg: '#EDE5FF' },
  personal: { label: 'Personal', color: '#D96B98', bg: '#FCE7F3' },
  deadline: { label: 'Deadline', color: '#B0445A', bg: '#FCE7F3' },
};

export interface ExpandedCalendarEvent extends CalendarEvent {
  instanceId: string;
  isRecurringInstance: boolean;
}

export function createEventEntity(
  partial: Partial<CalendarEvent> & { title: string; start: string; end: string }
): CalendarEvent {
  const now = new Date().toISOString();
  const category = partial.category ?? 'work';
  return {
    id: partial.id ?? generateId('evt'),
    title: partial.title.trim(),
    description: partial.description ?? '',
    start: partial.start,
    end: partial.end,
    allDay: partial.allDay ?? false,
    category,
    recurrence: partial.recurrence ?? 'none',
    reminderMinutes: partial.reminderMinutes ?? 15,
    taskId: partial.taskId ?? null,
    projectId: partial.projectId ?? null,
    color: partial.color ?? CALENDAR_CATEGORY_META[category].color,
    createdAt: partial.createdAt ?? now,
    updatedAt: partial.updatedAt ?? now,
  };
}

export function expandRecurringEvents(
  events: CalendarEvent[],
  rangeStart: Date,
  rangeEnd: Date
): ExpandedCalendarEvent[] {
  const results: ExpandedCalendarEvent[] = [];
  const startMs = rangeStart.getTime();
  const endMs = rangeEnd.getTime();

  for (const evt of events) {
    const baseStart = new Date(evt.start);
    const baseEnd = new Date(evt.end);
    const durationMs = Math.max(15 * 60 * 1000, baseEnd.getTime() - baseStart.getTime());

    if (evt.recurrence === 'none') {
      if (baseEnd.getTime() >= startMs && baseStart.getTime() <= endMs) {
        results.push({ ...evt, instanceId: evt.id, isRecurringInstance: false });
      }
      continue;
    }

    const cursor = new Date(baseStart.getTime());
    let safety = 0;
    while (cursor.getTime() <= endMs && safety < 180) {
      safety += 1;
      const instEndMs = cursor.getTime() + durationMs;
      if (instEndMs >= startMs && cursor.getTime() <= endMs) {
        results.push({
          ...evt,
          instanceId: `${evt.id}_${cursor.toISOString()}`,
          start: cursor.toISOString(),
          end: new Date(instEndMs).toISOString(),
          isRecurringInstance: safety > 1,
        });
      }

      if (evt.recurrence === 'daily') {
        cursor.setDate(cursor.getDate() + 1);
      } else if (evt.recurrence === 'weekly') {
        cursor.setDate(cursor.getDate() + 7);
      } else if (evt.recurrence === 'monthly') {
        cursor.setMonth(cursor.getMonth() + 1);
      } else {
        break;
      }
    }
  }

  return results.sort((a, b) => a.start.localeCompare(b.start));
}

