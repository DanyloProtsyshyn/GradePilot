import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Copy,
  FilePlus2,
  Plus,
  Save,
  Table2,
  Trash2,
  UserRound,
} from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { ALL_CATEGORIES, CATEGORY_LABELS } from '../engine/gradeEngine';
import {
  Assignment,
  BulkRow,
  AssignmentCategory,
  AssignmentGradingType,
  AssignmentStatus,
} from '../types/grade';
import { SubjectModal } from '../components/modals/SubjectModal';
import { gradeError } from '../data/gradebook';
import { Card, ConfirmDialog, EmptyState } from '../components/ui/Primitives';
import { dateKey } from '../utils/dates';

const createBulkRow = (subjectId: string): BulkRow => ({
  rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
  subjectId,
  title: '',
  category: 'homework',
  status: 'completed',
  gradingType: 'percentage',
  score: '',
  maxScore: '100',
  date: dateKey(),
});

export const DataEntryPage: React.FC = () => {
  const {
    data,
    addSubject,
    addAssignmentsBulk,
    setEntryDraft,
    openQuickAddAssignment,
    updateSettings,
    pushToast,
  } = useGradePilot();

  const [subjectOpen, setSubjectOpen] = useState(false);
  const [form, setForm] = useState({
    studentName: data.settings.studentName,
    schoolName: data.settings.schoolName,
    academicPeriod: data.settings.academicPeriod,
    targetGpa: String(data.settings.targetGpa),
  });

  const [preferredId, setPreferredId] = useState(data.entryDraft?.defaultSubjectId);
  const defaultSubjectId = data.subjects.find((s) => s.id === preferredId)?.id ?? data.subjects[0]?.id ?? '';
  const emptyRows = React.useMemo(
    () => Array.from({ length: 3 }, () => createBulkRow(defaultSubjectId)),
    [defaultSubjectId]
  );
  const rows = data.entryDraft?.rows ?? emptyRows;
  const setRows = (update: (prev: BulkRow[]) => BulkRow[]) => {
    setEntryDraft({ defaultSubjectId, rows: update(rows) });
  };
  const [discardOpen, setDiscardOpen] = useState(false);
  const [bulkError, setBulkError] = useState('');
  const errorMessage = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bulkError) errorMessage.current?.focus();
  }, [bulkError]);

  useEffect(() => {
    setForm({
      studentName: data.settings.studentName,
      schoolName: data.settings.schoolName,
      academicPeriod: data.settings.academicPeriod,
      targetGpa: String(data.settings.targetGpa),
    });
  }, [data.settings]);

  const saveProfile = (event: React.FormEvent) => {
    event.preventDefault();
    const targetGpa = Number(form.targetGpa);
    updateSettings({
      studentName: form.studentName.trim() || 'Student',
      schoolName: form.schoolName.trim() || 'My School',
      academicPeriod: form.academicPeriod.trim() || 'Current Semester',
      targetGpa: Number.isFinite(targetGpa)
        ? Math.max(0, Math.min(5, targetGpa))
        : data.settings.targetGpa,
    });
    pushToast({ type: 'success', title: 'Your academic profile was saved' });
  };

  const updateRow = (rowId: string, patch: Partial<BulkRow>) => {
    setBulkError('');
    setRows((prev) => prev.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)));
  };

  const addRows = (count: number) => {
    const subjId = defaultSubjectId || data.subjects[0]?.id || '';
    if (!subjId) return;
    setRows((prev) => [...prev, ...Array.from({ length: count }, () => createBulkRow(subjId))]);
  };

  const duplicateRow = (row: BulkRow) => {
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.rowId === row.rowId);
      const copy: BulkRow = {
        ...row,
        rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      };
      if (idx === -1) return [...prev, copy];
      return [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)];
    });
  };

  const removeRow = (rowId: string) => {
    setBulkError('');
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const nonEmptyRows = rows.filter((row) => row.title.trim() !== '' || row.score.trim() !== '');

  const handleBulkSave = (event: React.FormEvent) => {
    event.preventDefault();
    setBulkError('');

    if (nonEmptyRows.length === 0) {
      setBulkError('Enter at least one assignment title before saving.');
      return;
    }

    const payloads: Array<Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>> = [];

    for (let i = 0; i < nonEmptyRows.length; i += 1) {
      const row = nonEmptyRows[i];
      const title = row.title.trim();
      if (!title) {
        setBulkError(`Row ${rows.indexOf(row) + 1} is missing an assignment title.`);
        return;
      }
      if (!row.subjectId || !data.subjects.some((s) => s.id === row.subjectId)) {
        setBulkError(`Row "${title}" needs a valid subject.`);
        return;
      }
      const grade = {
        status: row.status,
        gradingType: row.gradingType,
        score: row.status === 'completed' && row.score.trim() !== '' ? Number(row.score) : null,
        maxScore: row.gradingType === 'points' ? Number(row.maxScore) : 100,
      };
      const error = gradeError(grade);
      if (error) {
        setBulkError(`Row ${rows.indexOf(row) + 1} (${title}). ${error}`);
        return;
      }

      payloads.push({
        ...grade,
        subjectId: row.subjectId,
        title,
        category: row.category,
        date: row.date || dateKey(),
      });
    }

    addAssignmentsBulk(payloads);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Enter Your Data
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Manage your profile and add grades. Saved changes stay in this browser.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
            <h2 className="font-semibold text-slate-900 dark:text-white">Academic profile</h2>
          </div>
          <form onSubmit={saveProfile} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Your name
              <input
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              School
              <input
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>
            <div className="grid gap-3 min-[420px]:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Semester
                <input
                  value={form.academicPeriod}
                  onChange={(e) => setForm({ ...form, academicPeriod: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                GPA goal
                <input
                  type="number"
                  min="0"
                  max="5"
                  step="0.05"
                  value={form.targetGpa}
                  onChange={(e) => setForm({ ...form, targetGpa: e.target.value })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </label>
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save profile
            </button>
          </form>
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#2563EB]" aria-hidden="true" />
            <h2 className="font-semibold text-slate-900 dark:text-white">Grades &amp; deadlines</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Add a subject first, then record grades and deadlines individually or in the table below.
          </p>
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={() => setSubjectOpen(true)}
              className="flex w-full items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-[#1D4ED8] hover:bg-blue-100/70 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-300"
            >
              <span>Add a subject</span>
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!data.subjects.length}
              onClick={() => openQuickAddAssignment()}
              className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-4 py-3 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <span>Add a single grade or deadline</span>
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-4 text-xs text-slate-600 dark:text-slate-400">
            {data.subjects.length} subject{data.subjects.length === 1 ? '' : 's'} ·{' '}
            {data.assignments.length} assignments saved
          </p>
        </Card>
      </div>

      {/* Bulk Tabular Grade Entry */}
      {data.subjects.length > 0 ? (
        <Card className="p-5">
          <form onSubmit={handleBulkSave} className="space-y-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2.5">
                <Table2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <div>
                  <h2 className="font-semibold text-slate-900 dark:text-white">
                    Bulk grade entry
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Drafts stay in this browser. Save to count the grades. Blank rows are ignored.
                  </p>
                </div>
              </div>

              <label className="flex min-w-0 flex-wrap items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <span>Default subject</span>
                <select
                  value={defaultSubjectId}
                  onChange={(e) => {
                    const nextSubjectId = e.target.value;
                    setPreferredId(nextSubjectId);
                    setEntryDraft({
                      defaultSubjectId: nextSubjectId,
                      rows: rows.map((row) =>
                        row.title.trim() === '' && row.score.trim() === ''
                          ? { ...row, subjectId: nextSubjectId }
                          : row
                      ),
                    });
                  }}
                  className="max-w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {data.subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {data.entryDraft && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                <span>Draft · {nonEmptyRows.length} pending</span>
                <button type="button" className="rounded-md px-2 py-1.5 underline underline-offset-2" onClick={() => setDiscardOpen(true)}>
                  Discard draft
                </button>
              </div>
            )}

            {bulkError && (
              <div
                ref={errorMessage}
                tabIndex={-1}
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
              >
                {bulkError}
              </div>
            )}

            <div className="bulk-grades overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                  <tr>
                    <th scope="col" className="px-2.5 py-2.5">
                      Subject
                    </th>
                    <th scope="col" className="px-2.5 py-2.5">
                      Title
                    </th>
                    <th scope="col" className="px-2.5 py-2.5">
                      Category
                    </th>
                    <th scope="col" className="px-2.5 py-2.5">
                      Status
                    </th>
                    <th scope="col" className="px-2.5 py-2.5">
                      Format
                    </th>
                    <th scope="col" className="px-2.5 py-2.5">
                      Score
                    </th>
                    <th scope="col" className="px-2.5 py-2.5">
                      Max
                    </th>
                    <th scope="col" className="px-2.5 py-2.5">
                      Date
                    </th>
                    <th scope="col" className="px-2 py-2.5 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rows.map((row, idx) => {
                    const isGraded = row.status === 'completed';
                    const hasSubject = data.subjects.some((s) => s.id === row.subjectId);
                    const isPoints = row.gradingType === 'points';
                    return (
                      <tr key={row.rowId} className="bg-white dark:bg-slate-900">
                        <td data-label="Subject" className="px-2 py-2">
                          <select
                            aria-label={`Row ${idx + 1} subject`}
                            value={hasSubject ? row.subjectId : ''}
                            onChange={(e) => updateRow(row.rowId, { subjectId: e.target.value })}
                            className="w-36 rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            {!hasSubject && <option value="" disabled>Choose a subject</option>}
                            {data.subjects.map((subject) => (
                              <option key={subject.id} value={subject.id}>
                                {subject.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td data-label="Assignment" className="px-2 py-2">
                          <input
                            type="text"
                            aria-label={`Row ${idx + 1} assignment title`}
                            placeholder="e.g. Quiz 3"
                            value={row.title}
                            onChange={(e) => updateRow(row.rowId, { title: e.target.value })}
                            className="w-40 rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </td>
                        <td data-label="Category" className="px-2 py-2">
                          <select
                            aria-label={`Row ${idx + 1} category`}
                            value={row.category}
                            onChange={(e) =>
                              updateRow(row.rowId, {
                                category: e.target.value as AssignmentCategory,
                              })
                            }
                            className="w-28 rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            {ALL_CATEGORIES.map((category) => (
                              <option key={category} value={category}>
                                {CATEGORY_LABELS[category]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td data-label="Status" className="px-2 py-2">
                          <select
                            aria-label={`Row ${idx + 1} status`}
                            value={row.status}
                            onChange={(e) =>
                              updateRow(row.rowId, { status: e.target.value as AssignmentStatus })
                            }
                            className="w-24 rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="completed">Graded</option>
                            <option value="upcoming">Upcoming</option>
                            <option value="missing">Missing</option>
                          </select>
                        </td>
                        <td data-label="Format" className="px-2 py-2">
                          <select
                            aria-label={`Row ${idx + 1} format`}
                            value={row.gradingType}
                            onChange={(e) =>
                              updateRow(row.rowId, {
                                gradingType: e.target.value as AssignmentGradingType,
                                maxScore: e.target.value === 'percentage' ? '100' : row.maxScore,
                              })
                            }
                            className="w-20 rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="percentage">%</option>
                            <option value="points">Pts</option>
                          </select>
                        </td>
                        <td data-label="Score" className="px-2 py-2">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            max={isPoints ? row.maxScore || undefined : 100}
                            onInvalid={(event) => setBulkError(`Row ${idx + 1}. ${event.currentTarget.validationMessage}`)}
                            disabled={!isGraded}
                            aria-label={`Row ${idx + 1} score`}
                            placeholder={isGraded ? 'Score' : '—'}
                            value={isGraded ? row.score : ''}
                            onChange={(e) => updateRow(row.rowId, { score: e.target.value })}
                            className="font-mono-num w-20 rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-950"
                          />
                        </td>
                        <td data-label="Max points" className="px-2 py-2">
                          <input
                            type="number"
                            min="0.01"
                            step="any"
                            disabled={!isPoints}
                            aria-label={`Row ${idx + 1} max points`}
                            value={isPoints ? row.maxScore : '100'}
                            onChange={(e) => updateRow(row.rowId, { maxScore: e.target.value })}
                            className="font-mono-num w-16 rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white disabled:bg-slate-100 disabled:text-slate-400 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:disabled:bg-slate-950"
                          />
                        </td>
                        <td data-label="Date" className="px-2 py-2">
                          <input
                            type="date" max="9999-12-31"
                            aria-label={`Row ${idx + 1} date`}
                            value={row.date}
                            onChange={(e) => updateRow(row.rowId, { date: e.target.value })}
                            className="w-32 rounded-lg border border-slate-200 bg-slate-50/60 px-2 py-1.5 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </td>
                        <td data-label="Actions" className="px-2 py-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => duplicateRow(row)}
                              title="Duplicate row"
                              aria-label={`Duplicate row ${idx + 1}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            >
                              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRow(row.rowId)}
                              title="Remove row"
                              aria-label={`Remove row ${idx + 1}`}
                              disabled={rows.length <= 1}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-30 dark:text-slate-400 dark:hover:bg-red-950/40"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => addRows(1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add row
                </button>
                <button
                  type="button"
                  onClick={() => addRows(5)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add 5 rows
                </button>
              </div>

              <button
                type="submit"
                disabled={nonEmptyRows.length === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-40"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Save {nonEmptyRows.length > 0 ? `${nonEmptyRows.length} ` : ''}assignment
                {nonEmptyRows.length === 1 ? '' : 's'}
              </button>
            </div>
          </form>
        </Card>
      ) : (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="Start with your first subject"
          description="For example: Mathematics, Biology, English, or any course you are taking."
          action={
            <button
              type="button"
              onClick={() => setSubjectOpen(true)}
              className="rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Add subject
            </button>
          }
        />
      )}

      {data.subjects.length > 0 && (
        <Card className="p-5">
          <h2 className="font-semibold text-slate-900 dark:text-white">Current subjects</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {data.subjects.map((subject) => (
              <span
                key={subject.id}
                className="rounded-full px-3 py-1.5 text-xs font-semibold text-white"
                style={{ backgroundColor: subject.color }}
              >
                {subject.name}
              </span>
            ))}
          </div>
        </Card>
      )}

      <ConfirmDialog open={discardOpen} onClose={() => setDiscardOpen(false)}
        onConfirm={() => { setEntryDraft(); setBulkError(''); }}
        title="Discard this draft?" confirmLabel="Discard draft"
        description="This removes all pending rows from Data Entry. Saved grades will stay in your gradebook." />
      <SubjectModal open={subjectOpen} onClose={() => setSubjectOpen(false)} onSave={addSubject} />
    </div>
  );
};
