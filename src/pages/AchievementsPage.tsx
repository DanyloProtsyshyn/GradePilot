import React, { useMemo } from 'react';
import { Award, CheckCircle2, Circle, Flame, Target, Trophy } from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { Card, ProgressBar } from '../components/ui/Primitives';

interface Achievement { title: string; description: string; icon: React.ReactNode; unlocked: boolean; progress: number; detail: string; }

export const AchievementsPage: React.FC = () => {
  const { data, overall, setActivePage } = useGradePilot();
  const achievements = useMemo<Achievement[]>(() => {
    const graded = overall.subjectAnalytics.filter((s) => s.currentPercentage !== null);
    const onTarget = graded.filter((s) => (s.currentPercentage ?? 0) >= s.subject.targetGrade);
    const noMissing = data.assignments.length > 0 && overall.missingAssignments === 0;
    return [
      { title: 'First course plotted', description: 'Add your first subject.', icon: <Award />, unlocked: data.subjects.length > 0, progress: Math.min(100, data.subjects.length * 100), detail: `${data.subjects.length}/1 subjects` },
      { title: 'Momentum builder', description: 'Record five completed assignments.', icon: <Flame />, unlocked: overall.completedAssignments >= 5, progress: Math.min(100, overall.completedAssignments * 20), detail: `${Math.min(overall.completedAssignments, 5)}/5 completed` },
      { title: 'No loose ends', description: 'Keep a gradebook with no missing work.', icon: <CheckCircle2 />, unlocked: noMissing, progress: data.assignments.length === 0 ? 0 : Math.max(0, Math.round((1 - overall.missingAssignments / data.assignments.length) * 100)), detail: overall.missingAssignments === 0 ? 'No missing assignments' : `${overall.missingAssignments} to resolve` },
      { title: 'On target', description: 'Meet the goal in every graded subject.', icon: <Target />, unlocked: graded.length > 0 && onTarget.length === graded.length, progress: graded.length === 0 ? 0 : Math.round((onTarget.length / graded.length) * 100), detail: `${onTarget.length}/${graded.length || 1} subjects on target` },
      { title: 'GPA goal reached', description: 'Reach your overall GPA goal.', icon: <Trophy />, unlocked: overall.unweightedGpa >= data.settings.targetGpa && overall.gradedSubjectsCount > 0, progress: data.settings.targetGpa ? Math.min(100, Math.round((overall.unweightedGpa / data.settings.targetGpa) * 100)) : 0, detail: `${overall.unweightedGpa.toFixed(2)} / ${data.settings.targetGpa.toFixed(2)} GPA` },
    ];
  }, [data.assignments.length, data.settings.targetGpa, data.subjects.length, overall]);
  const unlocked = achievements.filter((achievement) => achievement.unlocked).length;
  return <div className="space-y-6"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">Achievements</h1><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Small milestones based on your actual GradePilot progress.</p></div><div className="rounded-xl bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{unlocked} / {achievements.length} unlocked</div></div><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{achievements.map((achievement) => <Card key={achievement.title} className={`p-5 ${achievement.unlocked ? 'border-amber-200/80 dark:border-amber-900/60' : 'opacity-75'}`}><div className="flex items-start gap-3"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${achievement.unlocked ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}>{achievement.icon}</div><div><h2 className="font-semibold text-slate-900 dark:text-white">{achievement.title}</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{achievement.description}</p></div></div><div className="mt-5"><div className="mb-2 flex justify-between text-xs"><span className="text-slate-500">{achievement.detail}</span><span className="font-semibold text-slate-700 dark:text-slate-200">{achievement.progress}%</span></div><ProgressBar value={achievement.progress} color={achievement.unlocked ? '#F59E0B' : '#94A3B8'} /></div><div className={`mt-4 flex items-center gap-1.5 text-xs font-semibold ${achievement.unlocked ? 'text-emerald-600' : 'text-slate-400'}`}>{achievement.unlocked ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}{achievement.unlocked ? 'Unlocked' : 'In progress'}</div></Card>)}</div>{data.subjects.length === 0 && <button type="button" onClick={() => setActivePage('subjects')} className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white">Add your first subject</button>}</div>;
};
