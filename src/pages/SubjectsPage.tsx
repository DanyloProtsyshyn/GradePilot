import React, { useState } from 'react';
import { motion } from 'framer-motion';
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
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  getGradeBgBadgeClass,
  getGradeColorClass,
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

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [deletingSubject, setDeletingSubject] = useState<Subject | null>(null);

  if (selectedSubjectId) {
    return <SubjectDetailView subjectId={selectedSubjectId} />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            My Subjects
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage courses, grading weights, and open deep analytics for any subject.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {data.subjects.length > 0 && (
            <button
              type="button"
              onClick={() => openQuickAddAssignment()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Plus className="h-4 w-4 text-[#2563EB]" />
              Add Assignment
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingSubject(null);
              setSubjectModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Subject
          </button>
        </div>
      </div>

      {overall.subjectAnalytics.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No subjects configured"
          description="Add your classes, set their grading weights (Tests, Homework, Labs, Projects), and start tracking every assignment."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingSubject(null);
                setSubjectModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              Create First Subject
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {overall.subjectAnalytics.map((sa, idx) => {
            const { subject } = sa;
            return (
              <motion.div
                key={subject.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
              >
                <Card
                  hover
                  onClick={() => openSubjectDetail(subject.id)}
                  className="flex h-full flex-col justify-between overflow-hidden"
                >
                  {/* Color Accent Strip */}
                  <div className="h-1.5 w-full" style={{ backgroundColor: subject.color }} />

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      {/* Title Row */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="truncate text-base font-semibold text-slate-900 dark:text-white">
                              {subject.name}
                            </h3>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {subject.code ? `${subject.code} • ` : ''}
                            {subject.teacher || 'No instructor set'}
                          </p>
                        </div>

                        <span
                          className={`font-mono-num shrink-0 rounded-xl border px-2.5 py-1 text-sm font-bold ${getGradeBgBadgeClass(
                            sa.currentPercentage
                          )}`}
                        >
                          {sa.letterGrade}
                        </span>
                      </div>

                      {/* Main Percentage + Trend */}
                      <div className="mt-4 flex items-baseline justify-between">
                        <div className="flex items-baseline gap-2">
                          <span
                            className={`font-mono-num text-3xl font-bold ${getGradeColorClass(
                              sa.currentPercentage
                            )}`}
                          >
                            {sa.currentPercentage !== null
                              ? `${sa.currentPercentage.toFixed(1)}%`
                              : '—'}
                          </span>
                          <span className="font-mono-num text-xs text-slate-400">
                            Target {subject.targetGrade}%
                          </span>
                        </div>

                        <div className="flex items-center gap-1 text-xs font-medium">
                          {sa.trend === 'improving' ? (
                            <span className="inline-flex items-center gap-0.5 text-[#16A34A]">
                              <ArrowUpRight className="h-3.5 w-3.5" />
                              +{sa.trendDelta.toFixed(1)}%
                            </span>
                          ) : sa.trend === 'declining' ? (
                            <span className="inline-flex items-center gap-0.5 text-[#DC2626]">
                              <ArrowDownRight className="h-3.5 w-3.5" />
                              {sa.trendDelta.toFixed(1)}%
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-0.5 text-slate-400">
                              <Minus className="h-3.5 w-3.5" />
                              Steady
                            </span>
                          )}
                        </div>
                      </div>

                      <ProgressBar
                        value={sa.currentPercentage ?? 0}
                        color={subject.color}
                        height="h-2"
                        className="mt-3"
                      />

                      {/* Quick Stats */}
                      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="slate">
                          {sa.completedCount} graded
                        </Badge>
                        {sa.missingCount > 0 && (
                          <Badge variant="red">{sa.missingCount} missing</Badge>
                        )}
                        {sa.upcomingCount > 0 && (
                          <Badge variant="blue">{sa.upcomingCount} upcoming</Badge>
                        )}
                        <Badge variant="slate">
                          {subject.weighting === 'ap_ib'
                            ? 'AP/IB'
                            : subject.weighting === 'honors'
                              ? 'Honors'
                              : 'Regular'}
                        </Badge>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 dark:border-slate-800">
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openQuickAddAssignment(subject.id)}
                          className="rounded-lg px-2 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
                        >
                          + Assignment
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSubject(subject);
                            setSubjectModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          aria-label={`Edit ${subject.name}`}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingSubject(subject)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626] dark:hover:bg-red-950/40"
                          aria-label={`Delete ${subject.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Analytics
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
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

