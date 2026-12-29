import React, { useState } from 'react';
import { Modal } from '../ui/Primitives';
import { ALL_CATEGORIES, CATEGORY_LABELS } from '../../engine/gradeEngine';
import { Assignment, AssignmentCategory, AssignmentGradingType, AssignmentStatus, Subject } from '../../types/grade';
import { dateKey } from '../../utils/dates';
import { gradeError } from '../../data/gradebook';

interface AssignmentModalProps {
  onClose: () => void;
  subjects: Subject[];
  subjectId?: string;
  assignment?: Assignment;
  dueDate?: string;
  recordScore?: boolean;
  onSave: (payload: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

export function AssignmentModal({
  onClose, subjects, subjectId: defaultSubject, assignment, dueDate, recordScore, onSave,
}: AssignmentModalProps) {
  const [subjectId, setSubjectId] = useState(assignment?.subjectId ?? defaultSubject ?? subjects[0]?.id ?? '');
  const [title, setTitle] = useState(assignment?.title ?? '');
  const [category, setCategory] = useState<AssignmentCategory>(assignment?.category ?? 'tests');
  const [gradingType, setGradingType] = useState<AssignmentGradingType>(assignment?.gradingType ?? 'percentage');
  const [score, setScore] = useState(assignment?.score?.toString() ?? '');
  const [maxScore, setMaxScore] = useState(assignment?.maxScore.toString() ?? '100');
  const [date, setDate] = useState(assignment?.date ?? dueDate ?? dateKey());
  const [status, setStatus] = useState<AssignmentStatus>(
    recordScore ? 'completed' : assignment?.status ?? (dueDate ? 'upcoming' : 'completed')
  );
  const [notes, setNotes] = useState(assignment?.notes ?? '');
  const completed = status === 'completed';
  const points = gradingType === 'points';
  const grade = {
    status, gradingType,
    score: completed && score.trim() ? Number(score) : null,
    maxScore: points ? Number(maxScore) : 100,
  };
  const error = gradeError(grade);
  const showError = error && (!completed || score !== '' || (points && maxScore === ''));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (error) return;
    onSave({
      subjectId, title: title.trim(), category, date, ...grade,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={recordScore ? 'Record grade' : assignment ? 'Edit assignment' : 'Add assignment'}>
      <form onSubmit={handleSubmit} className="space-y-4 text-[13px] font-medium">
        <label className="block">
          Assignment name
          <input className="field mt-1.5" value={title} required pattern=".*\S.*" data-initial-focus={!recordScore || undefined}
            onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Chapter 6 midterm" />
        </label>
        <label className="block">
          Subject
          <select className="field mt-1.5" value={subjectId} required onChange={(e) => setSubjectId(e.target.value)}>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0">
            Category
            <select className="field mt-1.5" value={category} onChange={(e) => setCategory(e.target.value as AssignmentCategory)}>
              {ALL_CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
            </select>
          </label>
          <label className="min-w-0">
            {completed ? 'Date' : 'Due date'}
            <input className="field mt-1.5" type="date" max="9999-12-31" value={date} required onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <fieldset>
          <legend className="mb-1.5">Status</legend>
          <div className="grid grid-cols-3 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            {(['completed', 'upcoming', 'missing'] as const).map((value) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" className="peer sr-only" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} />
                <span className="block rounded-lg py-2 text-center capitalize text-slate-600 peer-checked:bg-white peer-checked:font-semibold peer-checked:text-brand-blue peer-checked:shadow-sm peer-focus-visible:ring-2 dark:text-slate-300 dark:peer-checked:bg-slate-700 dark:peer-checked:text-indigo-200">
                  {value === 'completed' ? 'Graded' : value}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {!completed && (
          <p className="text-xs font-normal text-slate-600 dark:text-slate-300">
            {status === 'missing' ? 'Missing work counts as 0% until you enter a score.' : 'This will appear in your calendar without affecting your GPA.'}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <label className="min-w-0 flex-[2_1_8rem]">
            Grading format
            <select className="field mt-1.5" value={gradingType} onChange={(e) => setGradingType(e.target.value as AssignmentGradingType)}>
              <option value="percentage">Percentage</option>
              <option value="points">Points</option>
            </select>
          </label>
          {completed && (
            <label className="min-w-0 flex-[1_1_6rem]">
              {points ? 'Points earned' : 'Score (%)'}
              <input type="number" className="field mt-1.5" required min="0" step="any" inputMode="decimal"
                max={points ? maxScore || undefined : 100} aria-invalid={!!showError}
                aria-describedby={showError ? 'grade-error' : undefined}
                data-initial-focus={recordScore || undefined} placeholder="Enter score" value={score} onChange={(e) => setScore(e.target.value)} />
            </label>
          )}
          {points && (
            <label className="min-w-0 flex-[1_1_6rem]">
              Max points
              <input type="number" className="field mt-1.5" required min="0.01" step="any" inputMode="decimal"
                value={maxScore} onChange={(e) => setMaxScore(e.target.value)} />
            </label>
          )}
        </div>
        {showError && <p id="grade-error" role="alert" className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        <label className="block">
          Notes <span className="text-slate-500">(optional)</span>
          <input className="field mt-1.5" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Study notes or feedback" />
        </label>
        <div className="flex justify-end gap-2.5 pt-2">
          <button type="button" onClick={onClose} className="action-secondary">Cancel</button>
          <button type="submit" disabled={!subjects.length} className="action">
            {assignment ? recordScore && completed ? 'Save grade' : 'Save changes' : 'Add assignment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
