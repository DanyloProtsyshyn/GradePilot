import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Plus,
  RefreshCw,
  Sliders,
  Trash2,
} from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import {
  calculateSmartGpa,
  DEFAULT_SCALES,
  getActiveScale,
} from '../engine/gradeEngine';
import {
  CourseWeighting,
  GpaCalculatorCourse,
  GradingScaleConfig,
  GradingScaleTier,
} from '../types/grade';
import {
  AnimatedNumber,
  Badge,
  Card,
  getGradeBgBadgeClass,
  Modal,
} from '../components/ui/Primitives';

function CourseGradeInput({ label, value, max, onChange }: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string>();
  const errorId = React.useId();
  const invalid = draft !== undefined && (draft === '' || !Number.isFinite(Number(draft)) || Number(draft) < 0 || Number(draft) > max);
  return (
    <>
      <input type="number" aria-label={label} min="0" max={max} step="any" value={draft ?? value}
        aria-invalid={invalid} aria-describedby={invalid ? errorId : undefined}
        onChange={(e) => {
          setDraft(e.target.value);
          if (e.target.value && e.target.validity.valid) onChange(e.target.valueAsNumber);
        }}
        onBlur={() => setDraft(undefined)}
        className="field font-mono-num w-24 aria-[invalid=true]:border-rose-500" />
      {invalid && <p role="alert" id={errorId} className="mt-1 text-xs text-rose-600 dark:text-rose-400">
        Enter 0–{max}. Last valid value is {value}.
      </p>}
    </>
  );
}

export const GpaCalculatorPage: React.FC = () => {
  const { data, overall, setGpaCourses, updateSettings, pushToast } = useGradePilot();

  const allScales = useMemo(
    () => [...DEFAULT_SCALES, ...data.settings.customScales],
    [data.settings.customScales]
  );

  const activeScale = getActiveScale(data.settings);

  const [scaleModalOpen, setScaleModalOpen] = useState(false);
  const [customScaleName, setCustomScaleName] = useState('My Custom Scale');
  const [scaleError, setScaleError] = useState('');
  const [customTiers, setCustomTiers] = useState<GradingScaleTier[]>([
    { letter: 'A', minPercent: 92, gpaPoints: 4.0 },
    { letter: 'A-', minPercent: 90, gpaPoints: 3.7 },
    { letter: 'B+', minPercent: 87, gpaPoints: 3.3 },
    { letter: 'B', minPercent: 83, gpaPoints: 3.0 },
    { letter: 'C', minPercent: 73, gpaPoints: 2.0 },
    { letter: 'D', minPercent: 65, gpaPoints: 1.0 },
    { letter: 'F', minPercent: 0, gpaPoints: 0.0 },
  ]);
  const [creditDrafts, setCreditDrafts] = useState<Record<string, string>>({});

  const result = useMemo(
    () => calculateSmartGpa(data.gpaCourses, activeScale, data.settings),
    [data.gpaCourses, activeScale, data.settings]
  );

  const handleSyncFromSubjects = () => {
    const synced: GpaCalculatorCourse[] = overall.subjectAnalytics.map((sa) => ({
      id: `sync-${sa.subject.id}`,
      name: sa.subject.name,
      credits: sa.subject.credits,
      weighting: sa.subject.weighting,
      inputMode: 'percentage',
      percentageValue: sa.currentPercentage ?? 90,
      letterValue: sa.letterGrade === '—' ? 'A-' : sa.letterGrade,
      gpaValue: sa.unweightedGpa ?? 3.5,
    }));
    setGpaCourses(synced);
    pushToast({
      type: 'success',
      title: `Imported ${synced.length} subjects into GPA Calculator`,
    });
  };

  const handleAddCourse = () => {
    const newCourse: GpaCalculatorCourse = {
      id: `gpa-${Date.now()}`,
      name: `Course ${data.gpaCourses.length + 1}`,
      credits: 1.0,
      weighting: 'regular',
      inputMode: 'percentage',
      percentageValue: 90,
      letterValue: 'A-',
      gpaValue: 3.7,
    };
    setGpaCourses([...data.gpaCourses, newCourse]);
  };

  const handleUpdateCourse = (id: string, patch: Partial<GpaCalculatorCourse>) => {
    setGpaCourses(
      data.gpaCourses.map((c) => (c.id === id ? { ...c, ...patch } : c))
    );
  };

  const handleRemoveCourse = (id: string) => {
    setGpaCourses(data.gpaCourses.filter((c) => c.id !== id));
  };

  const handleSaveCustomScale = (e: React.FormEvent) => {
    e.preventDefault();
    setScaleError('');
    const seen = new Set<string>();
    const normalized: GradingScaleTier[] = [];
    for (const tier of customTiers) {
      const letter = tier.letter.trim();
      if (!letter) {
        setScaleError('Every grading tier must have a non-empty letter label.');
        return;
      }
      const key = letter.toUpperCase();
      if (seen.has(key)) {
        setScaleError(`Duplicate letter grade "${letter}" is not allowed.`);
        return;
      }
      if (!Number.isFinite(tier.minPercent) || tier.minPercent < 0 || tier.minPercent > 100) {
        setScaleError(`Minimum percentage for "${letter}" must be between 0 and 100.`);
        return;
      }
      if (!Number.isFinite(tier.gpaPoints) || tier.gpaPoints < 0) {
        setScaleError(`GPA points for "${letter}" must be 0 or greater.`);
        return;
      }
      seen.add(key);
      normalized.push({ letter, minPercent: tier.minPercent, gpaPoints: tier.gpaPoints });
    }
    const newScale: GradingScaleConfig = {
      id: `custom-${Date.now()}`,
      name: customScaleName.trim() || 'Custom Scale',
      type: 'custom',
      tiers: normalized.sort((a, b) => b.minPercent - a.minPercent),
    };
    updateSettings({
      customScales: [...data.settings.customScales, newScale],
      activeScaleId: newScale.id,
    });
    setScaleModalOpen(false);
    pushToast({ type: 'success', title: `Created & activated "${newScale.name}"` });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Smart GPA Calculator
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Supports 4.0 scale, percentage grades, letter grades, weighted Honors/AP bonuses, and custom school scales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSyncFromSubjects}
            disabled={overall.subjectAnalytics.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#2563EB]" />
            Sync from My Subjects
          </button>
          <button
            type="button"
            onClick={() => setScaleModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Sliders className="h-3.5 w-3.5 text-[#2563EB]" />
            Custom Scale
          </button>
          <button
            type="button"
            onClick={handleAddCourse}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Course
          </button>
        </div>
      </div>

      {/* Live GPA Readout Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Unweighted GPA
          </p>
          <AnimatedNumber
            value={result.unweightedGpa}
            decimals={2}
            className="mt-2 block text-3xl font-bold text-[#2563EB]"
          />
          <p className="mt-1 text-xs text-slate-400">Standard 4.0 base</p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Weighted GPA
          </p>
          <AnimatedNumber
            value={result.weightedGpa}
            decimals={2}
            className="mt-2 block text-3xl font-bold text-[#16A34A]"
          />
          <p className="mt-1 text-xs text-slate-400">
            +{data.settings.honorsBonus} Honors / +{data.settings.apBonus} AP
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Overall Percentage
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <AnimatedNumber
              value={result.overallPercentage}
              decimals={1}
              suffix="%"
              className="text-3xl font-bold text-slate-900 dark:text-white"
            />
            <span
              className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${getGradeBgBadgeClass(
                result.overallPercentage
              )}`}
            >
              {result.letterEquivalent}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">Credit-weighted mean</p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Credits
          </p>
          <AnimatedNumber
            value={result.totalCredits}
            decimals={1}
            className="mt-2 block text-3xl font-bold text-slate-900 dark:text-white"
          />
          <p className="mt-1 text-xs text-slate-400">{data.gpaCourses.length} courses listed</p>
        </Card>
      </div>

      {/* Grading Scale & Bonus Config Bar */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Active Grading Scale
            </label>
            <select
              value={activeScale.id}
              onChange={(e) => updateSettings({ activeScaleId: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {allScales.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Honors Weight Bonus
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="2"
              value={data.settings.honorsBonus}
              onChange={(e) =>
                updateSettings({ honorsBonus: Math.max(0, parseFloat(e.target.value) || 0) })
              }
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              AP / IB Weight Bonus
            </label>
            <input
              type="number"
              step="0.1"
              min="0"
              max="2"
              value={data.settings.apBonus}
              onChange={(e) =>
                updateSettings({ apBonus: Math.max(0, parseFloat(e.target.value) || 0) })
              }
              className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>
      </Card>

      {/* Course Input Table */}
      <Card className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Course Grade Inputs
            </h2>
          </div>
          <span className="text-xs text-slate-400">All changes recalculate instantly</span>
        </div>

        {data.gpaCourses.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No courses in calculator. Click <strong>Add Course</strong> or{' '}
            <strong>Sync from My Subjects</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-3 pr-3">Course Name</th>
                  <th className="px-3 py-3">Input Type</th>
                  <th className="px-3 py-3">Grade</th>
                  <th className="px-3 py-3">Credits</th>
                  <th className="px-3 py-3">Weighting</th>
                  <th className="px-3 py-3">GPA (UW / W)</th>
                  <th className="py-3 pl-3 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.gpaCourses.map((course, idx) => {
                  const rowRes = result.courseBreakdown[idx];
                  return (
                    <tr key={course.id}>
                      <td className="py-2.5 pr-3">
                        <input
                          type="text"
                          value={course.name}
                          onChange={(e) =>
                            handleUpdateCourse(course.id, { name: e.target.value })
                          }
                          className="w-40 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white sm:w-48 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          value={course.inputMode}
                          onChange={(e) =>
                            handleUpdateCourse(course.id, {
                              inputMode: e.target.value as GpaCalculatorCourse['inputMode'],
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <option value="percentage">Percentage (%)</option>
                          <option value="letter">Letter Grade</option>
                          <option value="gpa">4.0 GPA Points</option>
                        </select>
                      </td>
                      <td className="px-3 py-2.5">
                        {course.inputMode === 'percentage' ? (
                          <CourseGradeInput key="percent" label={`Course ${idx + 1} percentage`}
                            max={100} value={course.percentageValue}
                            onChange={(percentageValue) => handleUpdateCourse(course.id, { percentageValue })} />
                        ) : course.inputMode === 'letter' ? (
                          <select
                            value={course.letterValue}
                            onChange={(e) =>
                              handleUpdateCourse(course.id, { letterValue: e.target.value })
                            }
                            className="font-mono-num w-24 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            {activeScale.tiers.map((t) => (
                              <option key={t.letter} value={t.letter}>
                                {t.letter} ({t.gpaPoints.toFixed(1)})
                              </option>
                            ))}
                          </select>
                        ) : (
                          <CourseGradeInput key="gpa" label={`Course ${idx + 1} GPA`}
                            max={5} value={course.gpaValue}
                            onChange={(gpaValue) => handleUpdateCourse(course.id, { gpaValue })} />
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min="0.5"
                          max="10"
                          step="0.5"
                          value={creditDrafts[course.id] ?? String(course.credits)}
                          onChange={(e) => {
                            const raw = e.target.value;
                            setCreditDrafts((prev) => ({ ...prev, [course.id]: raw }));
                            const parsed = parseFloat(raw);
                            if (Number.isFinite(parsed) && parsed >= 0.5) {
                              handleUpdateCourse(course.id, { credits: Math.min(10, parsed) });
                            }
                          }}
                          onBlur={() => {
                            const raw = creditDrafts[course.id];
                            if (raw !== undefined) {
                              const parsed = parseFloat(raw);
                              const safe = Number.isFinite(parsed)
                                ? Math.min(10, Math.max(0.5, parsed))
                                : course.credits;
                              handleUpdateCourse(course.id, { credits: safe });
                              setCreditDrafts((prev) => {
                                const next = { ...prev };
                                delete next[course.id];
                                return next;
                              });
                            }
                          }}
                          className="font-mono-num w-20 rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-sm text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <select
                          value={course.weighting}
                          onChange={(e) =>
                            handleUpdateCourse(course.id, {
                              weighting: e.target.value as CourseWeighting,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 text-xs font-medium text-slate-800 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <option value="regular">Regular</option>
                          <option value="honors">Honors (+{data.settings.honorsBonus})</option>
                          <option value="ap_ib">AP / IB (+{data.settings.apBonus})</option>
                        </select>
                      </td>
                      <td className="font-mono-num px-3 py-2.5 text-xs">
                        <Badge variant="blue">
                          {rowRes?.letter ?? '—'} • {rowRes?.unweightedGpa.toFixed(2)} /{' '}
                          {rowRes?.weightedGpa.toFixed(2)}
                        </Badge>
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveCourse(course.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626] dark:hover:bg-red-950/40"
                          aria-label="Remove course"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Active Scale Reference Table */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          Active Scale Reference: {activeScale.name}
        </h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {activeScale.tiers.map((t, idx) => (
            <div
              key={`${t.letter}-${idx}`}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-800 dark:bg-slate-800/60"
            >
              <span className="font-bold text-slate-900 dark:text-white">{t.letter}</span>{' '}
              <span className="font-mono-num text-slate-500">
                ≥{t.minPercent}% → {t.gpaPoints.toFixed(1)}
              </span>
            </div>
          ))}
        </div>
      </Card>

      {/* Custom Scale Modal */}
      <Modal
        open={scaleModalOpen}
        onClose={() => setScaleModalOpen(false)}
        title="Create Custom Grading Scale"
        subtitle="Define minimum percentage thresholds and GPA points for your school's policy."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveCustomScale} className="space-y-4">
          {scaleError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              {scaleError}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Scale Name
            </label>
            <input
              type="text"
              value={customScaleName}
              onChange={(e) => setCustomScaleName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
            {customTiers.map((tier, idx) => (
              <div key={idx} className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={tier.letter}
                  onChange={(e) =>
                    setCustomTiers((prev) =>
                      prev.map((t, i) => (i === idx ? { ...t, letter: e.target.value } : t))
                    )
                  }
                  placeholder="Letter"
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={tier.minPercent}
                  onChange={(e) => {
                    setScaleError('');
                    setCustomTiers((prev) =>
                      prev.map((t, i) =>
                        i === idx
                          ? { ...t, minPercent: e.target.value === '' ? 0 : Number(e.target.value) }
                          : t
                      )
                    );
                  }}
                  placeholder="Min %"
                  className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={tier.gpaPoints}
                  onChange={(e) => {
                    setScaleError('');
                    setCustomTiers((prev) =>
                      prev.map((t, i) =>
                        i === idx
                          ? { ...t, gpaPoints: e.target.value === '' ? 0 : Number(e.target.value) }
                          : t
                      )
                    );
                  }}
                  placeholder="GPA"
                  className="font-mono-num rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setScaleModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Save & Activate Scale
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

