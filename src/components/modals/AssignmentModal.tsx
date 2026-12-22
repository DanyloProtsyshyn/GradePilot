import React, { useEffect, useState } from 'react';
import { Modal } from '../ui/Primitives';
import { ALL_CATEGORIES, CATEGORY_LABELS } from '../../engine/gradeEngine';
import {
  Assignment,
  AssignmentCategory,
  AssignmentGradingType,
  AssignmentStatus,
  Subject,
} from '../../types/grade';

interface AssignmentModalProps {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  defaultSubjectId?: string | null;
  editingAssignment?: Assignment | null;
  onSave: (payload: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

export const AssignmentModal: React.FC<AssignmentModalProps> = ({
  open,
  onClose,
  subjects,
  defaultSubjectId,
  editingAssignment,
  onSave,
}) => {
  const [subjectId, setSubjectId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<AssignmentCategory>('tests');
  const [gradingType, setGradingType] = useState<AssignmentGradingType>('percentage');
  const [score, setScore] = useState('90');
  const [maxScore, setMaxScore] = useState('100');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<AssignmentStatus>('completed');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingAssignment) {
      setSubjectId(editingAssignment.subjectId);
      setTitle(editingAssignment.title);
      setCategory(editingAssignment.category);
      setGradingType(editingAssignment.gradingType);
      setScore(editingAssignment.score !== null ? String(editingAssignment.score) : '');
      setMaxScore(String(editingAssignment.maxScore));
      setDate(editingAssignment.date);
      setStatus(editingAssignment.status);
      setNotes(editingAssignment.notes ?? '');
    } else {
      setSubjectId(defaultSubjectId || subjects[0]?.id || '');
      setTitle('');
      setCategory('tests');
      setGradingType('percentage');
      setScore('90');
      setMaxScore('100');
      setDate(new Date().toISOString().slice(0, 10));
      setStatus('completed');
      setNotes('');
    }
  }, [open, editingAssignment, defaultSubjectId, subjects]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) {
      setError('Please select a subject first.');
      return;
    }
    if (!title.trim()) {
      setError('Please enter an assignment title.');
      return;
    }
    const parsedMax = gradingType === 'percentage' ? 100 : parseFloat(maxScore);
    if (Number.isNaN(parsedMax) || parsedMax <= 0) {
      setError('Max points must be greater than 0.');
      return;
    }

    let parsedScore: number | null = null;
    if (status === 'completed') {
      parsedScore = parseFloat(score);
      if (Number.isNaN(parsedScore) || parsedScore < 0) {
        setError('Please enter a valid non-negative score.');
        return;
      }
    }

    onSave({
      subjectId,
      title: title.trim(),
      category,
      gradingType,
      score: parsedScore,
      maxScore: parsedMax,
      date: date || new Date().toISOString().slice(0, 10),
      status,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingAssignment ? 'Edit Assignment' : 'Add Assignment'}
      subtitle="Grades and GPA metrics recalculate instantly when saved."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#DC2626] dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Subject *
          </label>
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            {subjects.length === 0 && <option value="">No subjects available</option>}
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Assignment Name *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Chapter 6 Midterm Exam"
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as AssignmentCategory)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {ALL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AssignmentStatus)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="completed">Completed (Graded)</option>
              <option value="upcoming">Upcoming (Not Yet Graded)</option>
              <option value="missing">Missing (Counts as 0%)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Grading Format
            </label>
            <select
              value={gradingType}
              onChange={(e) => {
                const next = e.target.value as AssignmentGradingType;
                setGradingType(next);
                if (next === 'percentage') setMaxScore('100');
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="percentage">Percentage (0–100%)</option>
              <option value="points">Points Earned / Max Points</option>
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        {status === 'completed' ? (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {gradingType === 'percentage' ? 'Score (%)' : 'Points Earned'}
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Max Possible {gradingType === 'percentage' ? '(%)' : 'Points'}
              </label>
              <input
                type="number"
                step="0.1"
                min="1"
                disabled={gradingType === 'percentage'}
                value={gradingType === 'percentage' ? '100' : maxScore}
                onChange={(e) => setMaxScore(e.target.value)}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-300">
            {status === 'missing'
              ? 'Missing assignments are automatically factored in as 0% until submitted.'
              : 'Upcoming assignments appear on your schedule and timeline without affecting your current GPA.'}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Notes (Optional)
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Study notes or teacher feedback..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={subjects.length === 0}
            className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
          >
            {editingAssignment ? 'Save Changes' : 'Add Assignment'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

