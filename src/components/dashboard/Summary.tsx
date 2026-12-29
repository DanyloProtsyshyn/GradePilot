import { Award, BookOpen, ClipboardCheck, GraduationCap, TrendingDown, TrendingUp } from 'lucide-react';
import { useGradePilot } from '../../context/GradeContext';

function AverageSparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values) - 1;
  const range = Math.max(...values) + 1 - min;
  const points = values.map((v, i) => [2 + i * 96 / (values.length - 1), 44 - (v - min) / range * 42]);
  const path = 'M' + points.map(([x, y]) => x + ',' + y).join(' L');
  return (
    <svg viewBox="0 0 100 46" aria-hidden="true" className="metric-graphic w-[34%]">
      <defs>
        <linearGradient id="mini-average" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9063f6" stopOpacity={0.26} />
          <stop offset="100%" stopColor="#9063f6" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={path + ' V46 H2 Z'} fill="url(#mini-average)" />
      <path d={path} fill="none" stroke="#915bfa" strokeWidth={2.3} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
    </svg>
  );
}

export function Summary() {
  const { data, overall, setActivePage } = useGradePilot();
  const hasGrades = overall.gradedSubjectsCount > 0;
  const goal = data.settings.targetGpa;
  const compared = overall.weeklyGpaHistory[Math.max(0, overall.weeklyGpaHistory.length - 3)];
  const delta = overall.gpaTrendDelta;
  const Trend = delta > 0 ? TrendingUp : TrendingDown;
  const subjects = overall.subjectAnalytics.filter((s) => s.currentPercentage !== null).slice(0, 8);
  const needingAttention = overall.attentionSubjects.length;
  const percent = Math.round(overall.completionRate);
  const remaining = overall.totalAssignments - overall.completedAssignments;

  return (
    <section className="grid grid-cols-2 gap-3 sm:gap-4 min-[900px]:grid-cols-4 xl:gap-5" aria-label="Semester summary">
      <button className="metric relative isolate overflow-hidden border-transparent bg-gradient-to-br from-[#4257e8] via-[#5057ef] to-[#7276fb] text-white shadow-indigo-500/15"
        onClick={() => setActivePage('gpa-calculator')} title="Open GPA calculator">
        <img src="/flight.svg" alt="" className="pointer-events-none absolute -right-0.5 bottom-0 -z-10 w-[50%] max-w-[180px] max-sm:w-[45%]" />
        <span className="metric-caption text-white"><span className="metric-icon bg-white/15"><GraduationCap size={20}/></span>Overall GPA</span>
        <span className="metric-value">
          {hasGrades ? overall.unweightedGpa.toFixed(2) : '—'}
          {delta !== 0 && (
            <span title={`Change since the week of ${compared.label}`} className="ml-2.5 hidden items-center gap-1 rounded-full bg-white/20 px-2 py-1 text-xs font-semibold tracking-normal sm:inline-flex">
              <Trend size={14} aria-hidden="true"/>{delta > 0 ? '+' : ''}{delta.toFixed(2)}
              <span className="sr-only">since the week of {compared.label}</span>
            </span>
          )}
        </span>
        <span className="metric-note text-white">
          {goal > 0 ? <>Target GPA <strong className="font-semibold">{goal.toFixed(2)}</strong></> : 'Unweighted GPA'}
        </span>
      </button>

      <button className="metric" onClick={() => setActivePage('analytics')} title="View grade analytics">
        <span className="metric-caption">
          <span className="metric-icon bg-[#f1ebff] text-violet-600 dark:bg-violet-400/15 dark:text-violet-300"><Award size={19}/></span>Average grade
        </span>
        <span className="metric-value">
          {hasGrades ? overall.overallAveragePercentage.toFixed(1) + '%' : '—'}
        </span>
        <span className="metric-note">
          {hasGrades ? <><strong className="mr-1 rounded-md bg-violet-50 px-1.5 py-0.5 font-semibold text-violet-700 dark:bg-violet-400/15 dark:text-violet-300">{overall.overallLetterGrade}</strong> Letter grade</> : 'No grades yet'}
        </span>
        <AverageSparkline values={overall.weeklyGpaHistory.map((week) => week.averagePercent)} />
      </button>

      <button className="metric" onClick={() => setActivePage('subjects')} title="View all subjects">
        <span className="metric-caption">
          <span className="metric-icon bg-[#dff8f2] text-teal-600 dark:bg-teal-400/15 dark:text-teal-300"><BookOpen size={18}/></span>Active subjects
        </span>
        <span className="metric-value">{overall.totalSubjects}</span>
        <span className="metric-note">{needingAttention ? `${needingAttention} need${needingAttention === 1 ? 's' : ''} attention` : hasGrades ? 'All on track' : 'No grades yet'}</span>
        <span className="metric-graphic subject-bars flex h-12 w-[34%] items-end justify-end gap-[6%]" aria-hidden="true">
          {subjects.map((s) => (
            <span key={s.subject.id} className="w-[12%] max-w-3 rounded-[3px] bg-gradient-to-t from-teal-300/70 to-teal-500"
              style={{ height: Math.min(100, s.currentPercentage!) + '%' }} />
          ))}
        </span>
      </button>

      <button className="metric" onClick={() => setActivePage('calendar')} title="View assignment calendar">
        <span className="metric-caption">
          <span className="metric-icon bg-orange-50 text-orange-500 dark:bg-orange-400/15 dark:text-orange-300"><ClipboardCheck size={19}/></span>Assignments
        </span>
        <span className="metric-value" aria-label={`${overall.completedAssignments} of ${overall.totalAssignments} completed`}>
          {overall.completedAssignments}
          <span className="ml-1.5 mt-2 text-[17px] font-medium tracking-tight text-slate-500 dark:text-slate-400">/ {overall.totalAssignments}</span>
        </span>
        <span className="metric-note">{remaining} open {!!overall.missingAssignments && <span className="text-rose-600 dark:text-rose-400"> · {overall.missingAssignments} missing</span>}</span>
        <span className="metric-graphic completion-ring grid h-[60px] w-[60px] place-items-center text-xs font-semibold" aria-hidden="true">
          <svg viewBox="0 0 60 60" fill="none" className="absolute inset-0 -rotate-90" strokeWidth="5.5">
            <circle cx="30" cy="30" r="26" className="stroke-orange-100 dark:stroke-slate-700"/>
            {percent > 0 && <circle cx="30" cy="30" r="26" stroke="#ff994d" strokeLinecap="round" pathLength="100" strokeDasharray={`${percent} 100`}/>}
          </svg>
          {percent}%
        </span>
      </button>
    </section>
  );
}
