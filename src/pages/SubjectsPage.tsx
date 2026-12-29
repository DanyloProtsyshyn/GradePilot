import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SubjectIcon } from '../components/ui/SubjectIcon';
import { MOTION_EASE, MOTION_SPRING } from '../components/ui/MotionPrimitives';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Edit3,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { Subject } from '../types/grade';
import {
  Card,
  ConfirmDialog,
  EmptyState,
  getGradeBgBadgeClass,
  ProgressBar,
} from '../components/ui/Primitives';
import { SubjectModal } from '../components/modals/SubjectModal';
import { SubjectDetailView } from './SubjectDetailView';

export const SubjectsPage: React.FC = () => {
  const {
    data,
    overall,
    selectedSubjectId,
    openSubjectDetail,
    addSubject,
    updateSubject,
    deleteSubject,
    openQuickAddAssignment,
  } = useGradePilot();

  const [attentionOnly, setAttentionOnly] = useState(false);
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);

  const subjects = attentionOnly ? overall.attentionSubjects : overall.subjectAnalytics;
  const newSubject = () => {
    setEditingSubject(null);
    setSubjectModalOpen(true);
  };

  if (selectedSubjectId) {
    return <SubjectDetailView key={selectedSubjectId} subjectId={selectedSubjectId} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-.04em] sm:text-[30px]">My Subjects</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {data.settings.academicPeriod} · {overall.totalSubjects} {overall.totalSubjects === 1 ? 'subject' : 'subjects'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {data.subjects.length > 0 && (
            <button type="button" onClick={() => openQuickAddAssignment()} className="action-secondary max-sm:hidden">
              <Plus size={16} />Add assignment
            </button>
          )}
          <button type="button" onClick={newSubject} className="action">
            <Plus size={17}/> Add subject
          </button>
        </div>
      </div>

      {!data.subjects.length ? (
        <EmptyState icon={<BookOpen size={24}/>} title="No subjects yet"
          description="Add your first subject to start tracking grades and deadlines."
          action={<button type="button" className="action" onClick={newSubject}><Plus size={16}/> Create first subject</button>} />
      ) : (
        <>
          <div className="flex gap-5 border-b border-slate-200 text-sm font-medium dark:border-slate-800">
            {['All subjects', 'Needs attention'].map((label, i) => {
              const selected = attentionOnly === (i === 1);
              return (
                <button
                  type="button"
                  key={label}
                  onClick={() => setAttentionOnly(i === 1)}
                  aria-pressed={selected}
                  className="relative pb-3 text-slate-500 transition-colors hover:text-brand-blue aria-pressed:text-brand-blue dark:text-slate-400 dark:aria-pressed:text-indigo-300"
                >
                  {label} <span className="ml-1 text-xs">{i ? overall.attentionSubjects.length : overall.totalSubjects}</span>
                  {selected && (
                    <motion.span
                      layoutId="subjects-filter-underline"
                      transition={MOTION_SPRING}
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-brand-blue dark:bg-indigo-300"
                    />
                  )}
                </button>
              );
            })}
          </div>
          {!subjects.length && <p className="text-sm text-slate-500 dark:text-slate-400">No subjects need attention right now.</p>}
          <motion.div layout className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
            <AnimatePresence mode="popLayout">
            {subjects.map((sa, idx) => {
              const { subject, currentPercentage: pct } = sa;
              const Trend = sa.trend === 'improving' ? ArrowUpRight : sa.trend === 'declining' ? ArrowDownRight : Minus;
              const courseLevel = subject.weighting === 'ap_ib' ? 'AP/IB' : subject.weighting === 'honors' ? 'Honors' : 'Regular';
              return (
                <motion.div
                  key={subject.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.28, delay: Math.min(idx * 0.035, 0.21), ease: MOTION_EASE }}
                  className="flex"
                >
                <Card className="flex w-full flex-col p-4 transition-shadow hover:shadow-card-hover sm:p-5">
                  <button type="button" className="group flex flex-1 flex-col rounded-lg text-left"
                    aria-label={`View ${subject.name} details`} onClick={() => openSubjectDetail(subject.id)}>
                    <span className="flex w-full items-center gap-3">
                      <SubjectIcon subject={subject}/>
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-base font-semibold tracking-tight group-hover:text-brand-blue dark:group-hover:text-indigo-300">{subject.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                          {[subject.code, subject.teacher].filter(Boolean).join(' · ') || courseLevel}
                        </span>
                      </span>
                      <ChevronRight size={17} className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-blue" />
                    </span>
                    <span className="mt-5 flex w-full flex-wrap items-center gap-2">
                      <span className="text-[30px] font-semibold tracking-[-.04em] tabular-nums">{pct !== null ? pct.toFixed(1) + '%' : '—'}</span>
                      <span className={`rounded-lg px-2 py-1 text-sm font-semibold ${getGradeBgBadgeClass(pct)}`}>{sa.letterGrade}</span>
                      {pct !== null && <span className={`ml-auto flex items-center gap-1 text-xs font-medium ${sa.trend === 'stable' ? 'text-slate-500 dark:text-slate-400' : sa.trendDelta > 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        <Trend size={15}/>{sa.trend === 'stable' ? 'Steady' : (sa.trendDelta > 0 ? '+' : '') + sa.trendDelta.toFixed(1) + '%'}
                      </span>}
                    </span>
                    <ProgressBar value={pct ?? 0} color={subject.color} height="h-1.5" className="mt-2"/>
                    <span className="mt-2 flex w-full justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span>Target {subject.targetGrade}%</span><span>{courseLevel}</span>
                    </span>
                    <span className="mt-5 flex w-full flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <span>{sa.completedCount} graded</span>
                      {sa.upcomingCount > 0 && <span>{sa.upcomingCount} upcoming</span>}
                      {sa.missingCount > 0 && <span className="font-medium text-rose-600 dark:text-rose-400">{sa.missingCount} missing</span>}
                    </span>
                  </button>
                  <div className="mt-4 flex items-center border-t border-slate-100 pt-2 dark:border-slate-800">
                    <button type="button" onClick={() => openQuickAddAssignment(subject.id)} className="text-action mr-auto min-h-10">
                      <Plus size={16} />Add assignment
                    </button>
                    <button type="button" className="icon-button" aria-label={`Edit ${subject.name}`}
                      onClick={() => { setEditingSubject(subject); setSubjectModalOpen(true); }}>
                      <Edit3 size={16}/>
                    </button>
                    <button type="button" className="icon-button -mr-2 hover:bg-red-50 hover:text-rose-600" aria-label={`Delete ${subject.name}`}
                      onClick={() => setDeletingSubject(subject)}>
                      <Trash2 size={16}/>
                    </button>
                  </div>
                </Card>
                </motion.div>
              );
            })}
            </AnimatePresence>
          </motion.div>
        </>
      )}

      <SubjectModal
        open={subjectModalOpen}
        onClose={() => {
          setSubjectModalOpen(false);
          setEditingSubject(null);
        }}
        editingSubject={editingSubject}
        onSave={(payload) => {
          if (editingSubject) {
            updateSubject(editingSubject.id, payload);
          } else {
            addSubject(payload);
            setAttentionOnly(false);
          }
        }}
      />

      <ConfirmDialog
        open={deletingSubject !== null}
        onClose={() => setDeletingSubject(null)}
        onConfirm={() => {
          if (deletingSubject) deleteSubject(deletingSubject.id);
        }}
        title={`Delete ${deletingSubject?.name ?? 'Subject'}?`}
        description="This will remove the subject and all of its associated assignments from GradePilot."
        confirmLabel="Delete Subject"
      />
    </div>
  );
};

