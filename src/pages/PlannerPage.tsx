import React, { useMemo, useState } from 'react';
import { CalendarCheck, Clock3, CircleAlert, CheckCircle2 } from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { CATEGORY_LABELS } from '../engine/gradeEngine';
import { Card, EmptyState, ProgressBar } from '../components/ui/Primitives';
import { dateFromKey, dateKey } from '../utils/dates';

function allocateStudyMinutes(totalMinutes: number, count: number): number[] {
  if (count <= 0) return [];
  if (count === 1) return [totalMinutes];
  const baseWeights = count === 2 ? [0.58, 0.42] : [0.45, 0.33, 0.22].slice(0, count);
  const weightSum = baseWeights.reduce((sum, w) => sum + w, 0);
  const step = 5;
  const allocated = baseWeights.map((w) =>
    Math.max(step, Math.round((totalMinutes * (w / weightSum)) / step) * step)
  );
  // Adjust remainder so the sum strictly equals totalMinutes.
  let diff = totalMinutes - allocated.reduce((sum, m) => sum + m, 0);
  let i = 0;
  while (diff !== 0 && i < 100) {
    const idx = diff > 0 ? i % allocated.length : allocated.length - 1 - (i % allocated.length);
    const delta = diff > 0 ? Math.min(step, diff) : Math.max(-step, diff);
    if (allocated[idx] + delta >= step || diff > 0) {
      allocated[idx] += delta;
      diff -= delta;
    }
    i += 1;
  }
  return allocated;
}

export const PlannerPage: React.FC = () => {
  const { data, overall, openSubjectDetail, setActivePage } = useGradePilot();
  const [minutes, setMinutes] = useState(90);
  const plan = useMemo(() => {
    const subjects = new Map(data.subjects.map((subject) => [subject.id, subject]));
    const today = dateKey();
    const pending = data.assignments.filter((item) => item.status !== 'completed').sort((a, b) => {
      const priority = (item: typeof a) => (item.status === 'missing' ? -10000 : 0) + (item.date < today ? -1000 : 0) + dateFromKey(item.date).getTime() / 1e12;
      return priority(a) - priority(b);
    }).slice(0, 3);
    const durations = allocateStudyMinutes(minutes, pending.length);
    return pending.map((item, index) => ({ item, subject: subjects.get(item.subjectId), duration: durations[index] }));
  }, [data.assignments, data.subjects, minutes]);
  if (!data.subjects.length) return <EmptyState icon={<CalendarCheck className="h-6 w-6" />} title="Plan your first study session" description="Add a subject and deadline first, then GradePilot can prioritize the work." action={<button type="button" onClick={() => setActivePage('subjects')} className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white">Add subject</button>} />;
  return <div className="space-y-6"><div><h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Study Planner</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">A focused plan generated from deadlines, missing work, and subject risk.</p></div><Card className="p-5"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><p className="font-semibold text-slate-900 dark:text-white">Time available today</p><p className="text-sm text-slate-500">Adjust the session length; urgent work receives more time.</p></div><div className="flex items-center gap-3"><input aria-label="Minutes available" type="range" min="30" max="240" step="15" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="gradepilot-slider w-36" /><span className="w-16 text-right font-mono-num font-semibold text-[#2563EB]">{minutes} min</span></div></div></Card><div className="grid gap-4 lg:grid-cols-3">{plan.map(({ item, subject, duration }, index) => <Card key={item.id} className="p-5"><div className="flex items-center justify-between"><span className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-bold text-[#2563EB] dark:bg-blue-950/60">Step {index + 1}</span><span className="inline-flex items-center gap-1 text-xs text-slate-500"><Clock3 className="h-3.5 w-3.5" />{duration} min</span></div><button type="button" onClick={() => openSubjectDetail(item.subjectId)} className="mt-4 text-left"><h2 className="font-semibold text-slate-900 hover:text-[#2563EB] dark:text-white">{item.title}</h2><p className="mt-1 text-sm text-slate-500">{subject?.name} · {CATEGORY_LABELS[item.category]}</p></button><div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{item.status === 'missing' ? 'Resolve this missing item first — it is affecting the current grade.' : `Prepare before ${item.date}. Start with the hardest section, then check your work.`}</div></Card>)}</div>{plan.length === 0 ? <Card className="p-8 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" /><p className="mt-3 font-semibold text-slate-900 dark:text-white">No open deadlines</p><p className="mt-1 text-sm text-slate-500">Add future work in your subjects to make a new plan.</p></Card> : <Card className="p-5"><div className="flex items-center gap-2"><CircleAlert className="h-4 w-4 text-amber-500" /><p className="font-semibold text-slate-900 dark:text-white">Course risk check</p></div><div className="mt-3 space-y-3">{overall.attentionSubjects.slice(0, 3).map((item) => <button onClick={() => openSubjectDetail(item.subject.id)} key={item.subject.id} className="flex w-full items-center gap-3 text-left"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.subject.color }} /><span className="w-32 truncate text-sm font-medium text-slate-700 dark:text-slate-200">{item.subject.name}</span><ProgressBar value={item.currentPercentage ?? 0} color={item.subject.color} /><span className="text-xs font-semibold">{item.currentPercentage?.toFixed(0)}%</span></button>)}</div></Card>}</div>;
};
