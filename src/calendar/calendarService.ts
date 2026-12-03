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

export interface EventOverlap {
  eventA: ExpandedCalendarEvent;
  eventB: ExpandedCalendarEvent;
}

export function detectEventOverlaps(events: ExpandedCalendarEvent[]): EventOverlap[] {
  const timed = events
    .filter((e) => !e.allDay)
    .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());

  const overlaps: EventOverlap[] = [];
  for (let i = 0; i < timed.length; i += 1) {
    const a = timed[i];
    const aEnd = new Date(a.end).getTime();
    for (let j = i + 1; j < timed.length; j += 1) {
      const b = timed[j];
      const bStart = new Date(b.start).getTime();
      if (bStart < aEnd) {
        overlaps.push({ eventA: a, eventB: b });
      } else {
        break;
      }
    }
  }
  return overlaps;
}

export function rescheduleEventToDate(
  event: CalendarEvent,
  targetDateKey: string,
  newHour?: number
): CalendarEvent {
  const oldStart = new Date(event.start);
  const oldEnd = new Date(event.end);
  const durationMs = Math.max(30 * 60 * 1000, oldEnd.getTime() - oldStart.getTime());

  const [y, m, d] = targetDateKey.split('-').map(Number);
  const nextStart = new Date(
    y,
    (m || 1) - 1,
    d || 1,
    newHour !== undefined ? newHour : oldStart.getHours(),
    newHour !== undefined ? 0 : oldStart.getMinutes()
  );
  const nextEnd = new Date(nextStart.getTime() + durationMs);

  return {
    ...event,
    start: nextStart.toISOString(),
    end: nextEnd.toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function formatIcsDate(iso: string): string {
  const d = new Date(iso);
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function exportEventsToICS(events: CalendarEvent[]): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WorkSphere//Personal Productivity OS//EN',
    'CALSCALE:GREGORIAN',
  ];

  for (const evt of events) {
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${evt.id}@worksphere.local`);
    lines.push(`DTSTAMP:${formatIcsDate(evt.updatedAt)}`);
    lines.push(`DTSTART:${formatIcsDate(evt.start)}`);
    lines.push(`DTEND:${formatIcsDate(evt.end)}`);
    lines.push(`SUMMARY:${escapeIcsText(evt.title)}`);
    if (evt.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(evt.description)}`);
    }
    if (evt.recurrence !== 'none') {
      lines.push(`RRULE:FREQ=${evt.recurrence.toUpperCase()}`);
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}
