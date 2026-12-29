import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import { Modal } from '../ui/Primitives';
import {
  ALL_CATEGORIES,
  CATEGORY_LABELS,
  SUBJECT_COLORS,
} from '../../engine/gradeEngine';
import {
  AssignmentCategory,
  CategoryWeight,
  CourseWeighting,
  GradingMode,
  Subject,
} from '../../types/grade';

interface SubjectModalProps {
  open: boolean;
  onClose: () => void;
  editingSubject?: Subject | null;
  onSave: (payload: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const DEFAULT_WEIGHTS: CategoryWeight[] = [
  { category: 'tests', weight: 40 },
  { category: 'homework', weight: 20 },
  { category: 'projects', weight: 20 },
  { category: 'quizzes', weight: 10 },
  { category: 'classwork', weight: 10 },
];

export const SubjectModal: React.FC<SubjectModalProps> = ({
  open,
  onClose,
  editingSubject,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [teacher, setTeacher] = useState('');
  const [color, setColor] = useState(SUBJECT_COLORS[0]);
  const [credits, setCredits] = useState('1.0');
  const [weighting, setWeighting] = useState<CourseWeighting>('regular');
  const [gradingMode, setGradingMode] = useState<GradingMode>('weighted_categories');
  const [categoryWeights, setCategoryWeights] = useState<CategoryWeight[]>(DEFAULT_WEIGHTS);
  const [targetGrade, setTargetGrade] = useState('90');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (editingSubject) {
      setName(editingSubject.name);
      setCode(editingSubject.code ?? '');
      setTeacher(editingSubject.teacher ?? '');
      setColor(editingSubject.color);
      setCredits(String(editingSubject.credits));
      setWeighting(editingSubject.weighting);
      setGradingMode(editingSubject.gradingMode);
      setCategoryWeights(
        editingSubject.categoryWeights.length > 0
          ? editingSubject.categoryWeights
          : DEFAULT_WEIGHTS
      );
      setTargetGrade(String(editingSubject.targetGrade || 90));
    } else {
      setName('');
      setCode('');
      setTeacher('');
      setColor(SUBJECT_COLORS[0]);
      setCredits('1.0');
      setWeighting('regular');
      setGradingMode('weighted_categories');
      setCategoryWeights(DEFAULT_WEIGHTS);
      setTargetGrade('90');
    }
  }, [open, editingSubject]);

  const totalWeight = categoryWeights.reduce((sum, cw) => sum + (Number(cw.weight) || 0), 0);

  const handleAddCategoryRow = () => {
    const used = new Set(categoryWeights.map((c) => c.category));
    const nextCat = ALL_CATEGORIES.find((c) => !used.has(c));
    if (!nextCat) return;
    setCategoryWeights([...categoryWeights, { category: nextCat, weight: 0 }]);
  };

  const handleRemoveCategoryRow = (cat: AssignmentCategory) => {
    if (categoryWeights.length <= 1) return;
    setCategoryWeights(categoryWeights.filter((c) => c.category !== cat));
  };

  const handleNormalizeWeights = () => {
    if (totalWeight <= 0) return;
    const scaled = categoryWeights.map((cw) => ({
      ...cw,
      weight: Math.round((cw.weight / totalWeight) * 100),
    }));
    const diff = 100 - scaled.reduce((s, c) => s + c.weight, 0);
    if (scaled.length > 0 && diff !== 0) {
      scaled[0].weight += diff;
    }
    setCategoryWeights(scaled);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a subject name.');
      return;
    }
    const parsedCredits = parseFloat(credits);
    if (Number.isNaN(parsedCredits) || parsedCredits <= 0) {
      setError('Credits must be greater than 0.');
      return;
    }
    const parsedTarget = parseFloat(targetGrade);
    if (Number.isNaN(parsedTarget) || parsedTarget < 0 || parsedTarget > 100) {
      setError('Target grade must be between 0 and 100.');
      return;
    }

    if (gradingMode === 'weighted_categories' && totalWeight <= 0) {
      setError('Please configure at least one category with a weight greater than 0%.');
      return;
    }

    onSave({
      name: trimmedName,
      code: code.trim() || undefined,
      teacher: teacher.trim() || undefined,
      color,
      credits: parsedCredits,
      weighting,
      gradingMode,
      categoryWeights: gradingMode === 'weighted_categories' ? categoryWeights : [],
      targetGrade: parsedTarget,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSubject ? `Edit ${editingSubject.name}` : 'Add New Subject'}
      subtitle="Configure grading structure, course level, and target percentage."
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-[#DC2626] dark:border-red-800/60 dark:bg-red-950/50 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Subject Name *
            </span>
            <input
              type="text"
              data-initial-focus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., AP Calculus AB"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Course Code (Optional)
            </span>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g., MATH-401"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Teacher / Instructor (Optional)
            </span>
            <input
              type="text"
              value={teacher}
              onChange={(e) => setTeacher(e.target.value)}
              placeholder="e.g., Dr. Alan Vance"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Credits
            </span>
            <input
              type="number"
              step="0.5"
              min="0.5"
              max="10"
              value={credits}
              onChange={(e) => setCredits(e.target.value)}
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Course Weighting
            </span>
            <select
              value={weighting}
              onChange={(e) => setWeighting(e.target.value as CourseWeighting)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="regular">Regular (Standard)</option>
              <option value="honors">Honors (+GPA Bonus)</option>
              <option value="ap_ib">AP / IB / Dual Enrollment</option>
            </select>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Target Grade (%)
            </span>
            <input
              type="number"
              min="0"
              max="100"
              value={targetGrade}
              onChange={(e) => setTargetGrade(e.target.value)}
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Grading System
            </span>
            <select
              value={gradingMode}
              onChange={(e) => setGradingMode(e.target.value as GradingMode)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="weighted_categories">Weighted Categories</option>
              <option value="total_points">Total Points</option>
            </select>
          </label>
        </div>

        {/* Color Selector */}
        <div>
          <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Subject Color
          </label>
          <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Subject color">
            {SUBJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={color === c}
                onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-full transition-transform ${
                  color === c ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900' : 'hover:scale-105'
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Select color ${c}`}
              />
            ))}
          </div>
        </div>

        {/* Category Weights Editor */}
        {gradingMode === 'weighted_categories' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Category Weights
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Total:{' '}
                  <span
                    className={`font-mono-num font-semibold ${
                      totalWeight === 100
                        ? 'text-[#16A34A]'
                        : 'text-[#F59E0B]'
                    }`}
                  >
                    {totalWeight}%
                  </span>{' '}
                  {totalWeight !== 100 && '(will normalize automatically)'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {totalWeight !== 100 && totalWeight > 0 && (
                  <button
                    type="button"
                    onClick={handleNormalizeWeights}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Auto-balance 100%
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddCategoryRow}
                  disabled={categoryWeights.length >= ALL_CATEGORIES.length}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {categoryWeights.map((cw, index) => (
                <div key={`${cw.category}-${index}`} className="flex items-center gap-2">
                  <select
                    value={cw.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as AssignmentCategory;
                      setCategoryWeights((prev) =>
                        prev.map((item, idx) =>
                          idx === index ? { ...item, category: nextCat } : item
                        )
                      );
                    }}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option
                        key={cat}
                        value={cat}
                        disabled={
                          cat !== cw.category &&
                          categoryWeights.some((other) => other.category === cat)
                        }
                      >
                        {CATEGORY_LABELS[cat]}
                      </option>
                    ))}
                  </select>
                  <div className="relative w-24">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={cw.weight}
                      onChange={(e) => {
                        const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                        setCategoryWeights((prev) =>
                          prev.map((item, idx) =>
                            idx === index ? { ...item, weight: val } : item
                          )
                        );
                      }}
                      className="font-mono-num w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-2.5 pr-7 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                      %
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCategoryRow(cw.category)}
                    disabled={categoryWeights.length <= 1}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626] disabled:opacity-30 dark:hover:bg-red-950/40"
                    aria-label="Remove category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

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
            className="rounded-xl bg-[#2563EB] px-5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            {editingSubject ? 'Save Changes' : 'Create Subject'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

