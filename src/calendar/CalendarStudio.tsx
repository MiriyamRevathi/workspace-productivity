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
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `worksphere-calendar-${todayKey}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported calendar (.ics)');
  };

  const handleDropOnDay = async (e: React.DragEvent, targetDateKey: string, hour?: number) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('text/plain');
    if (raw.startsWith('task:')) {
      await scheduleTaskOnDate(raw.slice(5), targetDateKey, hour ?? 10);
    } else if (raw.startsWith('event:')) {
      await rescheduleEvent(raw.slice(6), targetDateKey, hour);
    }
  };

  const weekDayKeys = useMemo(() => {
    const ws = getStartOfWeek(anchorDate, preferences.weekStartsOn);
    return Array.from({ length: 7 }, (_, i) => toDateKey(new Date(ws.getTime() + i * 86400000)));
  }, [anchorDate, preferences.weekStartsOn]);

  const monthDayKeys = useMemo(() => {
    const startKey = toDateKey(rangeBounds.start);
    return Array.from({ length: 35 }, (_, i) => addDays(startKey, i));
  }, [rangeBounds.start]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] p-1">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Previous period"
              className="rounded-lg p-1.5 text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] hover:text-[#6D4CC3]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorDate(new Date())}
              className="rounded-lg px-2.5 py-1 text-xs font-semibold text-[var(--ws-text)] hover:bg-[var(--ws-soft-lavender)]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigate(1)}
              aria-label="Next period"
              className="rounded-lg p-1.5 text-[var(--ws-text-secondary)] hover:bg-[var(--ws-soft-lavender)] hover:text-[#6D4CC3]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="font-display text-base font-bold text-[var(--ws-text)]">
            {anchorDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-xl bg-[var(--ws-surface-soft)] p-1">
            {(['day', 'week', 'month', 'agenda'] as CalendarViewMode[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setMode(v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  mode === v
                    ? 'bg-[var(--ws-surface)] text-[#6D4CC3] shadow-sm dark:text-[#D1C1FF]'
                    : 'text-[var(--ws-text-secondary)]'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportICS}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface)] px-3 text-xs font-semibold text-[var(--ws-text)] hover:border-[#A78BFA]"
          >
            <Download className="h-3.5 w-3.5 text-[#6D4CC3]" />
            <span>Export ICS</span>
          </button>

          <button
            type="button"
            onClick={() => openNewEventModal()}
            className="flex h-9 items-center gap-1.5 rounded-xl bg-[#6D4CC3] px-3.5 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Event</span>
          </button>
        </div>
      </div>

      {/* Overlap Warning */}
      {overlaps.length > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-[#E8B86D] bg-[#E8B86D]/15 px-4 py-3 text-xs text-[var(--ws-warning-text)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Schedule overlap detected ({overlaps.length}): &ldquo;{overlaps[0].eventA.title}&rdquo; overlaps with
            &ldquo;{overlaps[0].eventB.title}&rdquo;. Drag either event onto another day to resolve.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Calendar Surface */}
        <div className="xl:col-span-9">
          {/* DAY VIEW */}
          {mode === 'day' && (
            <div className="ws-card p-5">
              <h3 className="mb-4 font-display text-sm font-bold text-[var(--ws-text)]">
                {anchorDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </h3>
              <div className="divide-y divide-[var(--ws-border)]">
                {Array.from({ length: 14 }, (_, idx) => idx + 7).map((hour) => {
                  const dateKey = toDateKey(anchorDate);
                  const slotEvents = expandedEvents.filter((evt) => {
                    const d = new Date(evt.start);
                    return toDateKey(d) === dateKey && d.getHours() === hour;
                  });
                  return (
                    <div
                      key={hour}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDropOnDay(e, dateKey, hour)}
                      className="grid min-h-[54px] grid-cols-[72px_1fr] items-start gap-3 py-2"
                    >
                      <span className="font-mono text-xs tabular-nums text-[var(--ws-text-secondary)]">
                        {String(hour).padStart(2, '0')}:00
                      </span>
                      <div className="space-y-1.5">
                        {slotEvents.map((evt) => (
                          <button
                            key={evt.instanceId}
                            type="button"
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', `event:${evt.id}`)}
                            onClick={() => openEditEventModal(evt)}
                            className="flex w-full items-center justify-between rounded-xl border border-[var(--ws-border)] bg-[var(--ws-soft-lavender)]/70 px-3.5 py-2 text-left text-xs hover:border-[#6D4CC3]"
                          >
                            <div>
                              <p className="font-semibold text-[var(--ws-text)]">{evt.title}</p>
                              <p className="text-[11px] text-[var(--ws-text-secondary)]">
                                {formatTimeFromIso(evt.start)} – {formatTimeFromIso(evt.end)} · {evt.category}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WEEK VIEW */}
          {mode === 'week' && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
              {weekDayKeys.map((dayKey) => {
                const d = new Date(`${dayKey}T12:00:00`);
                const dayEvents = expandedEvents.filter((e) => toDateKey(new Date(e.start)) === dayKey);
                const isToday = dayKey === todayKey;
                return (
                  <div
                    key={dayKey}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropOnDay(e, dayKey)}
                    className={`min-h-[380px] rounded-2xl border p-3 transition-colors ${
                      isToday
                        ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)]/35'
                        : 'border-[var(--ws-border)] bg-[var(--ws-surface)]'
                    }`}
                  >
                    <div className="mb-3 flex items-center justify-between border-b border-[var(--ws-border)] pb-2">
                      <div>
                        <p className="text-[11px] font-medium text-[var(--ws-text-secondary)]">
                          {d.toLocaleDateString('en-US', { weekday: 'short' })}
                        </p>
                        <p className={`font-mono text-sm font-bold ${isToday ? 'text-[#6D4CC3]' : 'text-[var(--ws-text)]'}`}>
                          {d.getDate()}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openNewEventModal(dayKey)}
                        aria-label={`Add event on ${dayKey}`}
                        className="rounded-md p-1 text-[var(--ws-text-secondary)] hover:bg-[var(--ws-surface-soft)] hover:text-[#6D4CC3]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="space-y-2">
                      {dayEvents.map((evt) => (
                        <button
                          key={evt.instanceId}
                          type="button"
                          draggable
                          onDragStart={(e) => e.dataTransfer.setData('text/plain', `event:${evt.id}`)}
                          onClick={() => openEditEventModal(evt)}
                          className="block w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-soft)] p-2.5 text-left transition-colors hover:border-[#6D4CC3]"
                        >
                          <p className="truncate text-xs font-semibold text-[var(--ws-text)]">{evt.title}</p>
                          <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[var(--ws-text-secondary)]">
                            {formatTimeFromIso(evt.start)} · {evt.category}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* MONTH VIEW */}
          {mode === 'month' && (
            <div className="ws-card p-4">
              <div className="mb-2 grid grid-cols-7 text-center text-xs font-semibold text-[var(--ws-text-secondary)]">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1.5">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {monthDayKeys.map((dayKey) => {
                  const dayEvents = expandedEvents.filter((e) => toDateKey(new Date(e.start)) === dayKey);
                  const d = new Date(`${dayKey}T12:00:00`);
                  const isToday = dayKey === todayKey;
                  const sameMonth = d.getMonth() === anchorDate.getMonth();
                  return (
                    <div
                      key={dayKey}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDropOnDay(e, dayKey)}
                      className={`min-h-[96px] rounded-xl border p-2 ${
                        isToday
                          ? 'border-[#6D4CC3] bg-[var(--ws-soft-lavender)]/35'
                          : 'border-[var(--ws-border)] bg-[var(--ws-surface)]'
                      } ${!sameMonth ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`font-mono text-xs font-semibold ${isToday ? 'text-[#6D4CC3]' : 'text-[var(--ws-text-secondary)]'}`}>
                          {d.getDate()}
                        </span>
                        <button
                          type="button"
                          onClick={() => openNewEventModal(dayKey)}
                          className="text-[var(--ws-text-secondary)] hover:text-[#6D4CC3]"
                          aria-label={`Add event on ${dayKey}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 2).map((evt) => (
                          <button
                            key={evt.instanceId}
                            type="button"
                            draggable
                            onDragStart={(e) => e.dataTransfer.setData('text/plain', `event:${evt.id}`)}
                            onClick={() => openEditEventModal(evt)}
                            className="block w-full truncate rounded-md bg-[var(--ws-soft-lavender)] px-1.5 py-0.5 text-left text-[10px] font-medium text-[#6D4CC3] dark:text-[#D1C1FF]"
                          >
                            {evt.title}
                          </button>
                        ))}
                        {dayEvents.length > 2 && (
                          <p className="text-[10px] text-[var(--ws-text-secondary)]">
                            +{dayEvents.length - 2} more
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* AGENDA VIEW */}
          {mode === 'agenda' && (
            <div className="ws-card divide-y divide-[var(--ws-border)] p-5">
              {expandedEvents.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--ws-text-secondary)]">
                  No events scheduled in the next 14 days.
                </p>
              ) : (
                expandedEvents.map((evt) => (
                  <div
                    key={evt.instanceId}
                    onClick={() => openEditEventModal(evt)}
                    className="flex cursor-pointer items-center justify-between gap-4 py-3 hover:text-[#6D4CC3]"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--ws-text)]">{evt.title}</p>
                      <p className="text-xs text-[var(--ws-text-secondary)]">
                        {formatShortDate(evt.start.slice(0, 10))} · {formatTimeFromIso(evt.start)} –{' '}
                        {formatTimeFromIso(evt.end)} · {evt.category}
                        {evt.recurrence !== 'none' ? ` · Repeats ${evt.recurrence}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[var(--ws-text-secondary)]">
                      Remind {evt.reminderMinutes}m
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Drag-to-Schedule Tasks Sidebar */}
        <aside className="ws-card p-5 xl:col-span-3">
          <h3 className="font-display text-sm font-bold text-[var(--ws-text)]">
            Drag Tasks to Schedule
          </h3>
          <p className="mt-1 text-xs text-[var(--ws-text-secondary)]">
            Drag any task onto a day column or click Schedule Today.
          </p>
          <div className="mt-4 space-y-2">
            {openTasksForScheduling.map((task) => (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', `task:${task.id}`)}
                className="cursor-grab rounded-xl border border-[var(--ws-border)] bg-[var(--ws-surface-soft)] p-3 active:cursor-grabbing"
              >
                <p className="truncate text-xs font-semibold text-[var(--ws-text)]">{task.title}</p>
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--ws-text-secondary)]">
                  <span className="capitalize">{task.priority}</span>
                  <button
                    type="button"
                    onClick={() => scheduleTaskOnDate(task.id, toDateKey(anchorDate), 11)}
                    className="font-semibold text-[#6D4CC3] hover:underline"
                  >
                    Schedule
                  </button>
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Create / Edit Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Schedule Event'}
      >
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Event Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Deep Work Architecture Session"
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Notes</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3.5 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Date</label>
              <input
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarCategory)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
              >
                <option value="work">Work</option>
                <option value="focus">Deep Focus</option>
                <option value="meeting">Meeting</option>
                <option value="personal">Personal</option>
                <option value="deadline">Deadline</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Recurrence</label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as Recurrence)}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
              >
                <option value="none">Does not repeat</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Reminder (min)</label>
              <input
                type="number"
                min={0}
                max={120}
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold">Linked Project</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full rounded-xl border border-[var(--ws-border)] bg-[var(--ws-bg)] px-3 py-2 text-sm"
            >
              <option value="">None</option>
              {projects
                .filter((p) => !p.archived)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </div>
          <div className="flex items-center justify-between border-t border-[var(--ws-border)] pt-4">
            {editingEvent ? (
              <button
                type="button"
                onClick={async () => {
                  await deleteEvent(editingEvent.id);
                  setModalOpen(false);
                }}
                className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--ws-error-text)] hover:bg-[#FCE7F3]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete Event</span>
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl border border-[var(--ws-border)] px-4 py-2 text-xs font-semibold text-[var(--ws-text-secondary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#6D4CC3] px-5 py-2 text-xs font-semibold text-white hover:bg-[#5B3BB0]"
              >
                {editingEvent ? 'Save Changes' : 'Schedule Event'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
