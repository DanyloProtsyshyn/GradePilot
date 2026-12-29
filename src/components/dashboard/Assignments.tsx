import { ArrowRight, CheckCircle2, ChevronRight, FileText, Plus } from 'lucide-react';
import { useGradePilot } from '../../context/GradeContext';
import { getAssignmentPercentage } from '../../engine/gradeEngine';
import { dateFromKey, dateKey, shortDate } from '../../utils/dates';
import { Card, getGradeColorClass } from '../ui/Primitives';

export function Assignments({ recent = false }: { recent?: boolean }) {
  const { data, openAssignment, openQuickAddAssignment, setActivePage } = useGradePilot();
  const subjects = new Map(data.subjects.map((s) => [s.id, s]));
  const items = data.assignments
    .filter((a) => recent ? a.status === 'completed' : a.status !== 'completed')
    .sort((a, b) => recent ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date));
  const today = dateKey();

  return (
    <Card className="flex flex-col p-4 sm:p-5 xl:px-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
        <h2 className="panel-title flex items-center gap-2">
          {recent ? 'Recent grades' : 'Deadlines'}
          {!recent && <span className="rounded-md bg-indigo-50 px-2 text-xs font-semibold leading-[21px] text-brand-blue dark:bg-indigo-500/20 dark:text-indigo-300">{items.length}</span>}
        </h2>
        {recent ? (
          <button className="text-action" onClick={() => openQuickAddAssignment()}><Plus size={15}/> Add grade</button>
        ) : (
          <button className="text-action" onClick={() => setActivePage('calendar')}>View calendar <ArrowRight size={14}/></button>
        )}
      </div>
      {items.length ? (
        <div className="flex flex-1 flex-col divide-y divide-slate-100 dark:divide-slate-800">
          {items.slice(0, recent ? 6 : 5).map((item) => {
            const subject = subjects.get(item.subjectId);
            const date = dateFromKey(item.date);
            const missing = item.status === 'missing';
            const color = subject?.color ?? '#4855ed';
            const pct = getAssignmentPercentage(item);
            return (
              <div key={item.id} className="flex flex-1">
                <button type="button" onClick={() => openAssignment(item, !recent)}
                  title={`${recent ? 'Edit' : 'Record grade for'} ${item.title} · ${shortDate(item.date)}`}
                  className="panel-row min-h-[57px] py-2">
                  {recent ? (
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={{ color, backgroundColor: `color-mix(in srgb, ${color} 11%, transparent)` }}><FileText size={18}/></span>
                  ) : (
                    <time dateTime={item.date} className={`flex h-[42px] w-[42px] shrink-0 flex-col items-center justify-center rounded-[10px] font-semibold ${missing ? 'bg-rose-50 text-rose-600 dark:bg-rose-400/15 dark:text-rose-300' : 'bg-[#f3f5fa] text-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}>
                      <span className="text-[10px] uppercase leading-3 tracking-[.04em]">{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                      <span className="text-base leading-[18px] tracking-tight">{date.getDate()}</span>
                      {item.date < today && <span className="sr-only">Overdue</span>}
                    </time>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold tracking-[-.018em]">{item.title}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      {!recent && <span className="h-[7px] w-[7px] shrink-0 rounded-full" style={{ background: color }} />}
                      <span className="truncate">{subject?.name}{recent && ` · ${shortDate(item.date)}`}</span>
                      {missing && <span className="font-medium text-rose-600 dark:text-rose-400">· Missing</span>}
                      {!recent && !missing && item.date === today && <span className="font-semibold text-brand-blue dark:text-indigo-300">· Today</span>}
                    </span>
                  </span>
                  {recent ?
                    <span className={`font-semibold tabular-nums ${getGradeColorClass(pct)}`}>{pct !== null ? Number(pct.toFixed(1)) + '%' : '—'}</span>
                    : <ChevronRight size={16} className="text-slate-400"/>}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="flex min-h-36 flex-1 flex-col items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <CheckCircle2 size={24} className="text-teal-500"/>
          {recent ? 'No grades recorded yet.' : 'No open deadlines.'}
          {!recent && <button className="text-action" onClick={() => openQuickAddAssignment(undefined, today)}><Plus size={15}/>Add deadline</button>}
        </div>
      )}
    </Card>
  );
}
