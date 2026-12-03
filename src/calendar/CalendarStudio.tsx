import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Trash2,
} from 'lucide-react';
import { useWorkSphereStore } from '../store/useWorkSphereStore';
import {
  CALENDAR_CATEGORY_META,
  detectEventOverlaps,
  expandRecurringEvents,
  exportEventsToICS,
} from './calendarService';
import type { CalendarCategory, CalendarEvent, Recurrence } from '../types/domain';
import { Modal } from '../components/Modal';
import {
  addDays,
  formatShortDate,
  formatTimeFromIso,
  getStartOfWeek,
  toDateKey,
} from '../utils/dates';

type CalendarViewMode = 'day' | 'week' | 'month' | 'agenda';

export function CalendarStudio() {
  const events = useWorkSphereStore((s) => s.events);
  const tasks = useWorkSphereStore((s) => s.tasks);
  const projects = useWorkSphereStore((s) => s.projects);
  const preferences = useWorkSphereStore((s) => s.preferences);

  const addEvent = useWorkSphereStore((s) => s.addEvent);
  const updateEvent = useWorkSphereStore((s) => s.updateEvent);
  const deleteEvent = useWorkSphereStore((s) => s.deleteEvent);
  const rescheduleEvent = useWorkSphereStore((s) => s.rescheduleEvent);
  const scheduleTaskOnDate = useWorkSphereStore((s) => s.scheduleTaskOnDate);
  const showToast = useWorkSphereStore((s) => s.showToast);

  const [mode, setMode] = useState<CalendarViewMode>('week');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Event form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dateStr, setDateStr] = useState(toDateKey());
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [category, setCategory] = useState<CalendarCategory>('work');
  const [recurrence, setRecurrence] = useState<Recurrence>('none');
  const [reminderMinutes, setReminderMinutes] = useState(15);
  const [projectId, setProjectId] = useState('');

  const todayKey = toDateKey();

  const rangeBounds = useMemo(() => {
    const start = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate());
    const end = new Date(start.getTime());

    if (mode === 'day') {
      end.setHours(23, 59, 59, 999);
      return { start, end };
    }
    if (mode === 'week') {
      const ws = getStartOfWeek(anchorDate, preferences.weekStartsOn);
      const we = new Date(ws.getTime() + 6 * 86400000);
      we.setHours(23, 59, 59, 999);
      return { start: ws, end: we };
    }
    if (mode === 'month') {
      const first = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
      const gridStart = new Date(first.getTime() - first.getDay() * 86400000);
      const gridEnd = new Date(gridStart.getTime() + 34 * 86400000);
      gridEnd.setHours(23, 59, 59, 999);
      return { start: gridStart, end: gridEnd };
    }
    // agenda: next 14 days
    const agendaEnd = new Date(start.getTime() + 14 * 86400000);
    agendaEnd.setHours(23, 59, 59, 999);
    return { start, end: agendaEnd };
  }, [anchorDate, mode, preferences.weekStartsOn]);

  const expandedEvents = useMemo(
    () => expandRecurringEvents(events, rangeBounds.start, rangeBounds.end),
    [events, rangeBounds]
  );

  const overlaps = useMemo(() => detectEventOverlaps(expandedEvents), [expandedEvents]);

  const openTasksForScheduling = useMemo(
    () => tasks.filter((t) => !t.archived && t.status !== 'done').slice(0, 10),
    [tasks]
  );

  const navigate = (direction: -1 | 1) => {
    const next = new Date(anchorDate.getTime());
    if (mode === 'day') next.setDate(next.getDate() + direction);
    else if (mode === 'week' || mode === 'agenda') next.setDate(next.getDate() + direction * 7);
    else next.setMonth(next.getMonth() + direction);
    setAnchorDate(next);
  };

  const openNewEventModal = (defaultDate = toDateKey(anchorDate)) => {
    setEditingEvent(null);
    setTitle('');
    setDescription('');
    setDateStr(defaultDate);
    setStartTime('10:00');
    setEndTime('11:00');
    setCategory('work');
    setRecurrence('none');
    setReminderMinutes(15);
    setProjectId('');
    setModalOpen(true);
  };

  const openEditEventModal = (evt: CalendarEvent) => {
    const orig = events.find((e) => e.id === evt.id) ?? evt;
    setEditingEvent(orig);
    setTitle(orig.title);
    setDescription(orig.description);
    const s = new Date(orig.start);
    const e = new Date(orig.end);
    setDateStr(toDateKey(s));
    setStartTime(`${String(s.getHours()).padStart(2, '0')}:${String(s.getMinutes()).padStart(2, '0')}`);
    setEndTime(`${String(e.getHours()).padStart(2, '0')}:${String(e.getMinutes()).padStart(2, '0')}`);
    setCategory(orig.category);
    setRecurrence(orig.recurrence);
    setReminderMinutes(orig.reminderMinutes);
    setProjectId(orig.projectId ?? '');
    setModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const [y, m, d] = dateStr.split('-').map(Number);
    const [sh, sm] = startTime.split(':').map(Number);
    const [eh, em] = endTime.split(':').map(Number);
    const startIso = new Date(y, m - 1, d, sh, sm).toISOString();
    const endDateObj = new Date(y, m - 1, d, eh, em);
    if (endDateObj.getTime() <= new Date(startIso).getTime()) {
      endDateObj.setHours(sh + 1, sm);
    }

    if (editingEvent) {
      await updateEvent(editingEvent.id, {
        title: title.trim(),
        description,
        start: startIso,
        end: endDateObj.toISOString(),
        category,
        recurrence,
        reminderMinutes,
        projectId: projectId || null,
        color: CALENDAR_CATEGORY_META[category].color,
      });
      showToast('Event updated');
    } else {
      await addEvent({
        title: title.trim(),
        description,
        start: startIso,
        end: endDateObj.toISOString(),
        category,
        recurrence,
        reminderMinutes,
        projectId: projectId || null,
      });
      showToast('Event scheduled');
    }
    setModalOpen(false);
  };

  const handleExportICS = () => {
    const ics = exportEventsToICS(events);
