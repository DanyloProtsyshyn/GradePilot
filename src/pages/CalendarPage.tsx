import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, Plus } from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { CATEGORY_LABELS } from '../engine/gradeEngine';
import { Assignment } from '../types/grade';
import { Badge, Card, EmptyState, Modal } from '../components/ui/Primitives';
import { dateFromKey, dateKey, shortDate } from '../utils/dates';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const isBeforeToday = (key: string) => key < dateKey();

export const CalendarPage: React.FC = () => {
  const { data, openAssignment, setActivePage, openQuickAddAssignment } =
    useGradePilot();
  const [day, setDay] = useState<string | null>(null);
  const [cursor, setCursor] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const subjectMap = useMemo(
    () => new Map(data.subjects.map((subject) => [subject.id, subject])),
    [data.subjects]
  );
  const itemsByDate = useMemo(() => {
    const map = new Map<string, Assignment[]>();
    data.assignments.forEach((assignment) =>
      map.set(assignment.date, [...(map.get(assignment.date) ?? []), assignment])
    );
    return map;
  }, [data.assignments]);
  const calendarDays = useMemo(() => {
    const firstWeekday = cursor.getDay();
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return Array.from({ length: Math.ceil((firstWeekday + daysInMonth) / 7) * 7 }, (_, index) => {
      const day = index - firstWeekday + 1;
      return day >= 1 && day <= daysInMonth
        ? new Date(cursor.getFullYear(), cursor.getMonth(), day)
        : null;
    });
  }, [cursor]);
  const upcoming = useMemo(
    () =>
      data.assignments
        .filter((assignment) => assignment.status !== 'completed')
        .sort((a, b) => a.date.localeCompare(b.date)),
    [data.assignments]
  );

  if (data.subjects.length === 0)
    return (
      <EmptyState
        icon={<CalendarDays className="h-6 w-6" />}
        title="Your deadline calendar is ready"
        description="Add a subject and an upcoming assignment to start planning your week."
        action={
          <button
            type="button"
            onClick={() => setActivePage('subjects')}
            className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Add a subject
          </button>
        }
      />
    );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-.04em] sm:text-[30px]">
            Deadline Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Select a date to plan work or review assignments.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge variant="blue">
            {upcoming.length} open item{upcoming.length === 1 ? '' : 's'}
          </Badge>
          <button
            type="button"
            onClick={() => openQuickAddAssignment(undefined, dateKey())}
            className="action"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add deadline
          </button>
        </div>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 p-4 dark:border-slate-800 sm:p-5">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="text-center">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h2>
              <button
                type="button"
                onClick={() =>
                  setCursor(new Date(new Date().getFullYear(), new Date().getMonth(), 1))
                }
                className="mt-0.5 text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
              >
                Jump to today
              </button>
            </div>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            role="group"
            aria-label={cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            className="grid grid-cols-7 border-l border-t border-slate-100 dark:border-slate-800"
          >
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="border-b border-r border-slate-100 bg-slate-50 px-1 py-2 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 sm:text-xs"
              >
                {day}
              </div>
            ))}
            {calendarDays.map((date, index) => {
              if (!date)
                return (
                  <div
                    key={`blank-${index}`}
                    aria-hidden="true"
                    className="min-h-14 border-b border-r border-slate-100 bg-slate-50/40 dark:border-slate-800 dark:bg-slate-900/30 sm:min-h-28"
                  />
                );
              const key = dateKey(date);
              const items = itemsByDate.get(key) ?? [];
              const today = key === dateKey();
              const formattedDate = date.toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              });
              return (
                <div
                  key={key}
                  onClick={() => openQuickAddAssignment(undefined, key)}
                  className="group relative min-h-14 cursor-pointer border-b border-r border-slate-100 p-1 transition-colors hover:bg-blue-50/40 dark:border-slate-800 dark:hover:bg-blue-950/20 sm:min-h-28 sm:p-1.5"
                >
                  <div className="hidden items-center justify-between gap-1 sm:flex">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                        today
                          ? 'bg-[#2563EB] text-white'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {date.getDate()}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openQuickAddAssignment(undefined, key);
                      }}
                      aria-label={`Add deadline on ${formattedDate}`}
                      title={`Add deadline on ${formattedDate}`}
                      className="flex h-5 w-5 items-center justify-center rounded-md text-slate-500 opacity-70 transition hover:bg-blue-100 hover:text-[#2563EB] focus:opacity-100 group-hover:opacity-100 dark:text-slate-400 dark:hover:bg-blue-900/60 dark:hover:text-blue-300 sm:opacity-0"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={items.length ? `View ${items.length} assignments on ${formattedDate}` : `Add deadline for ${formattedDate}`}
                    className="flex min-h-12 w-full flex-col items-center justify-center gap-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-slate-800 sm:hidden"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (items.length) setDay(key);
                      else openQuickAddAssignment(undefined, key);
                    }}
                  >
                    <span className={`grid h-6 w-6 place-items-center rounded-full text-xs font-medium ${today ? 'bg-brand-blue text-white' : ''}`}>
                      {date.getDate()}
                    </span>
                    <span className="flex h-1.5 gap-0.5">
                      {items.slice(0, 3).map((item) => (
                        <span key={item.id} className={`h-1.5 w-1.5 rounded-full ${item.status === 'completed' ? 'bg-slate-300 dark:bg-slate-500' : isBeforeToday(key) || item.status === 'missing' ? 'bg-rose-500' : 'bg-brand-blue'}`}/>
                      ))}
                    </span>
                  </button>
                  <div className="mt-1 hidden space-y-1 sm:block">
                    {items.slice(0, 2).map((item) => {
                      const subject = subjectMap.get(item.subjectId);
                      const overdue = item.status !== 'completed' && isBeforeToday(item.date);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={`${item.title} — ${subject?.name ?? 'Subject'}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            openAssignment(item);
                          }}
                          className={`block w-full truncate rounded px-1 py-0.5 text-left text-[9px] font-medium sm:text-[11px] ${
                            item.status === 'completed'
                              ? 'bg-slate-100 text-slate-500 line-through dark:bg-slate-800 dark:text-slate-400'
                              : overdue
                                ? 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300'
                                : 'text-white'
                          }`}
                          style={
                            item.status === 'completed' || overdue
                              ? undefined
                              : { backgroundColor: subject?.color ?? '#2563EB' }
                          }
                        >
                          {item.title}
                        </button>
                      );
                    })}
                    {items.length > 2 && (
                      <button type="button" onClick={(e) => { e.stopPropagation(); setDay(key); }}
                        className="px-1 text-[11px] font-semibold text-brand-blue hover:underline dark:text-indigo-300">
                        +{items.length - 2} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap justify-center gap-3 px-1 py-3 text-[11px] text-slate-500 dark:text-slate-400 sm:hidden">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-brand-blue"/>Upcoming</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500"/>Overdue</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-500"/>Graded</span>
          </div>
        </Card>

        <Card className="h-fit p-4 sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            <h2 className="font-semibold text-slate-900 dark:text-white">Open assignments</h2>
          </div>
          <div className="space-y-3">
            {upcoming.map((item) => {
              const subject = subjectMap.get(item.subjectId);
              const overdue = isBeforeToday(item.date);
              const missing = item.status === 'missing';
              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-100 p-3 dark:border-slate-800"
                >
                  <div className="flex gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: subject?.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                        {subject?.name} · {CATEGORY_LABELS[item.category]}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-medium ${
                        overdue || missing
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {shortDate(item.date)}{missing ? ' · Missing' : overdue ? ' · Overdue' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => openAssignment(item, true)}
                      aria-label={`Record grade for ${item.title}`}
                      className="text-action"
                    >
                      Record grade
                    </button>
                  </div>
                </div>
              );
            })}
            {upcoming.length === 0 && (
              <div className="py-5 text-center text-sm text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-emerald-500" aria-hidden="true" />
                Nothing pending.
              </div>
            )}
          </div>
          {data.assignments.some((item) => item.status === 'missing') && (
            <div className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <CircleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Missing work needs a score before it can be completed.
            </div>
          )}
        </Card>
      </div>
      {day && (
        <Modal open onClose={() => setDay(null)} title={dateFromKey(day).toLocaleDateString('en-US', { dateStyle: 'long' })}>
          <div className="mb-4 divide-y divide-slate-100 dark:divide-slate-800">
            {itemsByDate.get(day)?.map((item) => (
              <button key={item.id} type="button" className="panel-row py-3" onClick={() => { setDay(null); openAssignment(item); }}>
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subjectMap.get(item.subjectId)?.color }}/>
                <span className="min-w-0 flex-1 break-words font-semibold">
                  {item.title}
                  <span className="block text-xs font-normal text-slate-500 dark:text-slate-400">
                    {subjectMap.get(item.subjectId)?.name} · {item.status === 'completed' ? 'Graded' : item.status === 'missing' ? 'Missing' : isBeforeToday(day) ? 'Overdue' : 'Upcoming'}
                  </span>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          <button className="action w-full" onClick={() => { setDay(null); openQuickAddAssignment(undefined, day); }}>
            <Plus size={16}/> Add deadline
          </button>
        </Modal>
      )}
    </div>
  );
};
