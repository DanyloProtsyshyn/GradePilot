import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, CircleAlert, FlaskConical, Plus, Sparkles, TrendingUp } from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { Card, EmptyState } from '../components/ui/Primitives';
import { FadeSlide, MOTION_EASE } from '../components/ui/MotionPrimitives';
import { SubjectModal } from '../components/modals/SubjectModal';
import { Summary } from '../components/dashboard/Summary';
import { GradeChart } from '../components/dashboard/GradeChart';
import { Assignments } from '../components/dashboard/Assignments';
import { SubjectPerformance } from '../components/dashboard/SubjectPerformance';

const colors = ['#5061f4', '#14b8a6', '#9b6cf5', '#f7a547', '#ec6898', '#0ea5e9', '#8292af', '#54be77', '#e16548'];

function Insights() {
  const { overall, setActivePage, openSubjectDetail } = useGradePilot();
  const graded = overall.completedAssignments + overall.missingAssignments;
  if (!graded) return null;
  return (
    <div className="overview-grid">
      <Card className="p-4 sm:p-5 xl:px-6">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="panel-title">Academic insights</h2>
          <button className="text-action" onClick={() => setActivePage('assistant')}><Sparkles size={15}/>Ask AI</button>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {overall.insights.map(({ type, title, description, id, subjectId }) => {
            const Icon = type === 'positive' ? TrendingUp : type === 'info' ? Sparkles : CircleAlert;
            const content = <>
              <Icon size={18} className={type === 'positive' ? 'text-teal-500' : type === 'danger' ? 'text-rose-500' : type === 'info' ? 'text-indigo-500' : 'text-amber-500'}/>
              <span><span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{description}</span>
              </span>
            </>;
            return subjectId ? (
              <button key={id} onClick={() => openSubjectDetail(subjectId)} className="panel-row items-start py-3">{content}</button>
            ) : <div key={id} className="flex items-start gap-3 py-3 text-sm">{content}</div>;
          })}
        </div>
      </Card>
      <Card className="p-4 sm:p-5 xl:px-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="panel-title">Grade breakdown</h2>
          <button className="text-action" onClick={() => setActivePage('analytics')}>Analytics <ArrowRight size={14}/></button>
        </div>
        <div className="mb-5 flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          {overall.categoryPerformance.map((cat, index) => (
            <motion.span
              key={cat.category}
              title={cat.label + ' · ' + cat.totalWeightShare + '%'}
              initial={{ width: 0 }}
              animate={{ width: cat.totalWeightShare + '%' }}
              transition={{ duration: 0.6, delay: 0.1 + index * 0.04, ease: MOTION_EASE }}
              style={{ background: colors[index] }}
            />
          ))}
        </div>
        <div className="grid grid-cols-[1fr_auto_auto] items-center gap-x-5 gap-y-3 text-[13px] tabular-nums">
          <span className="text-xs text-slate-500 dark:text-slate-400">Category</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">Weight</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">Average</span>
          {overall.categoryPerformance.map((cat, index) => (
            <div key={cat.category} className="contents">
              <span className="flex items-center gap-2 font-medium"><span className="h-2 w-2 rounded-full" style={{ background: colors[index] }} />{cat.label}</span>
              <span className="text-right text-slate-500 dark:text-slate-400">{cat.totalWeightShare}%</span>
              <strong className="text-right font-semibold">{cat.averagePercent}%</strong>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function DashboardPage() {
  const { data, setActivePage, openQuickAddAssignment, addSubject } = useGradePilot();
  const [addingSubject, setAddingSubject] = useState(false);
  const name = data.settings.studentName.trim().split(/\s+/)[0];
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  if (!data.subjects.length) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome to GradePilot</h1>
        <EmptyState icon={<BookOpen size={24}/>} title="Add your first subject"
          description="Set a target grade, then add scores or deadlines as you go."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <button className="action" onClick={() => setAddingSubject(true)}><Plus size={16}/>Add subject</button>
              <button className="action-secondary" onClick={() => setActivePage('settings')}>Import or restore data</button>
            </div>
          }/>
        <SubjectModal open={addingSubject} onClose={() => setAddingSubject(false)} onSave={addSubject} />
      </div>
    );
  }

  return (
    <div className="space-y-4 xl:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-1">
        <div className="min-w-0">
          <h1 className="text-[26px] font-bold leading-tight tracking-[-.045em] sm:text-[30px]">
            Welcome back{name && `, ${name}`}!
          </h1>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 text-[13px] text-slate-500 dark:text-slate-400 sm:text-sm">
            {today}
            {data.settings.schoolName && <span className="hidden items-center gap-2.5 min-[860px]:flex lg:max-[1100px]:hidden"><span className="h-[3px] w-[3px] rounded-full bg-slate-400" />{data.settings.schoolName}</span>}
          </p>
        </div>
        <div className="flex gap-2.5 max-sm:hidden">
          <button type="button" onClick={() => setActivePage('simulator')} className="action-secondary">
            <FlaskConical size={16} className="text-brand-blue dark:text-indigo-300" />Simulate grade
          </button>
          <button type="button" onClick={() => openQuickAddAssignment()} className="action">
            <Plus size={18} />Add assignment
          </button>
        </div>
      </div>
      <Summary />
      <FadeSlide delay={0.12} className="overview-grid">
        <GradeChart />
        <Assignments />
      </FadeSlide>
      <FadeSlide delay={0.18} className="overview-grid">
        <SubjectPerformance />
        <Assignments recent />
      </FadeSlide>
      <FadeSlide delay={0.24}>
        <Insights />
      </FadeSlide>
    </div>
  );
}
