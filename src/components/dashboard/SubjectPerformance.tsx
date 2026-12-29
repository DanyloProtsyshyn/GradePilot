import { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronRight, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useGradePilot } from '../../context/GradeContext';
import { Card } from '../ui/Primitives';
import { SubjectIcon } from '../ui/SubjectIcon';

export function SubjectPerformance() {
  const { overall, setActivePage, openSubjectDetail } = useGradePilot();
  const [filter, setFilter] = useState('All subjects');
  const rows = filter === 'Needs attention' ? overall.attentionSubjects
    : filter === 'Top subjects' ? overall.topSubjects : overall.subjectAnalytics;
  return (
    <Card className="p-4 sm:p-5 xl:px-6">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
        <h2 className="panel-title">Subject performance</h2>
        <button className="text-action" onClick={() => setActivePage('subjects')}>View all <ArrowRight size={14}/></button>
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        <div className="flex items-center gap-2 pb-2 pt-1 text-xs font-medium text-slate-500 dark:text-slate-400 sm:gap-4">
          <label className="relative flex items-center gap-1 rounded hover:text-brand-blue">
            {filter}<ChevronDown size={14}/>
            <select aria-label="Filter subject performance" value={filter} onChange={(e) => setFilter(e.target.value)} className="absolute inset-0 w-full cursor-pointer opacity-0">
              <option>All subjects</option><option>Needs attention</option><option>Top subjects</option>
            </select>
          </label>
          <span className="ml-auto w-12 text-right">Grade</span>
          <span className="hidden w-7 min-[420px]:block" />
          <span className="w-[65px] text-right">Trend</span>
          <span className="hidden w-4 sm:block" />
        </div>
        {rows.slice(0, 6).map((sa) => {
          const { subject, currentPercentage: pct, trendDelta } = sa;
          const Trend = trendDelta > 0 ? TrendingUp : TrendingDown;
          return (
            <button key={subject.id} className="panel-row min-h-[57px] gap-2 py-2 sm:gap-4"
              onClick={() => openSubjectDetail(subject.id)} title={`${subject.name} · ${sa.attentionReasons.join(' · ') || 'Target ' + subject.targetGrade + '%'}`}>
              <span className="flex min-w-0 flex-1 items-center gap-2.5 [overflow-wrap:anywhere]">
                <span className="hidden min-[360px]:block"><SubjectIcon subject={subject}/></span>
                <span className="break-words text-[13.5px] font-medium tracking-[-.01em]">{subject.name}</span>
              </span>
              <span className="hidden h-1.5 w-[20%] overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:max-[799px]:block xl:block">
                <span className="block h-full rounded-full" style={{ width: Math.min(pct ?? 0, 100) + '%', background: subject.color }} />
              </span>
              <span className="w-12 text-right text-[13px] font-semibold tabular-nums">{pct !== null ? pct.toFixed(1) + '%' : '—'}</span>
              <span className={`hidden w-7 min-[420px]:block rounded-md py-1 text-center text-xs font-semibold ${pct === null ? 'text-slate-500' : pct >= 90 ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300' : pct >= 80 ? 'bg-blue-50 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300' : 'bg-amber-50 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300'}`}>
                {sa.letterGrade}
              </span>
              <span className={`flex w-[65px] items-center justify-end gap-1 text-xs font-medium tabular-nums ${trendDelta > 0 ? 'text-emerald-700 dark:text-emerald-400' : trendDelta < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500'}`}>
                {trendDelta !== 0 ? <><Trend size={14}/>{trendDelta > 0 ? '+' : ''}{trendDelta.toFixed(1)}%</> : <Minus size={15}/>}
              </span>
              <ChevronRight size={16} className="hidden text-slate-400 sm:block"/>
            </button>
          );
        })}
        {!rows.length && <p className="py-6 text-sm text-slate-500">{filter === 'Top subjects' ? 'No grades yet.' : 'No subjects need attention.'}</p>}
      </div>
    </Card>
  );
}
