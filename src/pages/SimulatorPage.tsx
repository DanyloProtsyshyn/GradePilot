import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  FlaskConical,
  Minus,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGradePilot } from '../context/GradeContext';
import {
  ALL_CATEGORIES,
  calculateTargetGradeRequirement,
  CATEGORY_LABELS,
  getActiveScale,
  simulateHypotheticalAssignments,
} from '../engine/gradeEngine';
import { AssignmentCategory, HypotheticalAssignmentInput } from '../types/grade';
import {
  AnimatedNumber,
  Badge,
  Card,
  EmptyState,
  getGradeBgBadgeClass,
  getGradeColorClass,
  ProgressBar,
} from '../components/ui/Primitives';

export const SimulatorPage: React.FC = () => {
  const { data, overall, selectedSubjectId, setActivePage } = useGradePilot();
  const scale = getActiveScale(data.settings);

  const [subjectId, setSubjectId] = useState<string>(selectedSubjectId ?? data.subjects[0]?.id ?? '');
  const [simTitle, setSimTitle] = useState('Upcoming Exam');
  const [simCategory, setSimCategory] = useState<AssignmentCategory>('tests');
  const [simScore, setSimScore] = useState<number>(95);
  const [simMaxScore, setSimMaxScore] = useState<number>(100);
  const [queuedItems, setQueuedItems] = useState<HypotheticalAssignmentInput[]>([]);

  // Target Calculator state
  const [targetScore, setTargetScore] = useState<number>(90);
  const [targetCategory, setTargetCategory] = useState<AssignmentCategory>('tests');
  const [targetMaxPoints, setTargetMaxPoints] = useState<number>(100);

  useEffect(() => {
    if (!data.subjects.some((s) => s.id === subjectId)) {
      setSubjectId(data.subjects[0]?.id ?? '');
    }
  }, [data.subjects, subjectId]);

  const activeSubject = useMemo(
    () => data.subjects.find((s) => s.id === subjectId) ?? null,
    [data.subjects, subjectId]
  );

  // Pick a weighted category automatically when switching subjects
  useEffect(() => {
    if (!activeSubject) return;
    const firstWeighted = activeSubject.categoryWeights.find((w) => w.weight > 0)?.category;
    if (firstWeighted) {
      setSimCategory(firstWeighted);
      setTargetCategory(firstWeighted);
    }
    setTargetScore(activeSubject.targetGrade || 90);
    setQueuedItems([]);
  }, [activeSubject]);

  const subjectAssignments = useMemo(
    () => data.assignments.filter((a) => a.subjectId === subjectId),
    [data.assignments, subjectId]
  );

  const activeHypotheticals: HypotheticalAssignmentInput[] = useMemo(
    () => [
      ...queuedItems,
      {
        title: simTitle || 'Hypothetical Assignment',
        category: simCategory,
        scorePercent: simScore,
        maxScore: simMaxScore,
      },
    ],
    [queuedItems, simTitle, simCategory, simScore, simMaxScore]
  );

  const simResult = useMemo(() => {
    if (!activeSubject) return null;
    return simulateHypotheticalAssignments(
      activeSubject,
      subjectAssignments,
      activeHypotheticals,
      scale,
      data.settings
    );
  }, [activeSubject, subjectAssignments, activeHypotheticals, scale, data.settings]);

  const sensitivityCurve = useMemo(() => {
    if (!activeSubject) return [];
    const points = [0, 20, 40, 60, 70, 80, 90, 100];
    return points.map((score) => {
      const r = simulateHypotheticalAssignments(
        activeSubject,
        subjectAssignments,
        [{ title: 'Sweep', category: simCategory, scorePercent: score, maxScore: simMaxScore }],
        scale,
        data.settings
      );
      return {
        scoreLabel: `${score}%`,
        hypotheticalScore: score,
        projectedGrade: r.projectedGrade,
      };
    });
  }, [activeSubject, subjectAssignments, simCategory, simMaxScore, scale, data.settings]);

  const targetResult = useMemo(() => {
    if (!activeSubject) return null;
    return calculateTargetGradeRequirement(
      activeSubject,
      subjectAssignments,
      targetScore,
      targetCategory,
      scale,
      data.settings,
      targetMaxPoints
    );
  }, [
    activeSubject,
    subjectAssignments,
    targetScore,
    targetCategory,
    scale,
    data.settings,
    targetMaxPoints,
  ]);

  if (!activeSubject || !simResult || !targetResult) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Grade Simulator
        </h1>
        <EmptyState
          icon={<FlaskConical className="h-6 w-6" />}
          title="Add a subject to simulate grades"
          description="Once you have at least one subject, you can test hypothetical future scores and calculate exact target requirements."
          action={
            <button
              type="button"
              onClick={() => setActivePage('subjects')}
              className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Go to My Subjects
            </button>
          }
        />
      </div>
    );
  }

  const subjectAnalytics = overall.subjectAnalytics.find((s) => s.subject.id === activeSubject.id);

  const categoryWeightInfo =
    activeSubject.gradingMode === 'total_points'
      ? 'Total Points Mode'
      : `${
          activeSubject.categoryWeights.find((w) => w.category === simCategory)?.weight ?? 0
        }% weight`;

  const comparisonData = [
    { name: 'Current Grade', value: simResult.currentGrade, fill: '#64748B' },
    {
      name: 'Projected Grade',
      value: simResult.projectedGrade,
      fill:
        simResult.direction === 'improving'
          ? '#16A34A'
          : simResult.direction === 'declining'
            ? '#DC2626'
            : '#2563EB',
    },
  ];

  const handleQueueCurrent = () => {
    setQueuedItems((prev) => [
      ...prev,
      {
        title: simTitle || `${CATEGORY_LABELS[simCategory]} #${prev.length + 1}`,
        category: simCategory,
        scorePercent: simScore,
        maxScore: simMaxScore,
      },
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header + Subject Picker */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Grade Simulator — What-If Analysis
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Test hypothetical assignment scores and calculate what you need to hit your semester target.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <label htmlFor="simulation-subject" className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Subject
          </label>
          <select
            id="simulation-subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="min-w-0 max-w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 shadow-sm outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {data.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Simulator Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <Card className="p-6 lg:col-span-5">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-[#2563EB]" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Hypothetical Assignment
              </h2>
            </div>
            <Badge variant="blue">{categoryWeightInfo}</Badge>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Assignment Name
              </label>
              <input
                type="text"
                value={simTitle}
                onChange={(e) => setSimTitle(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Category
                </label>
                <select
                  value={simCategory}
                  onChange={(e) => setSimCategory(e.target.value as AssignmentCategory)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  {(activeSubject.gradingMode === 'weighted_categories' &&
                  activeSubject.categoryWeights.length > 0
                    ? activeSubject.categoryWeights.map((w) => w.category)
                    : ALL_CATEGORIES
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Point Value
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={simMaxScore}
                  onChange={(e) => setSimMaxScore(Math.max(1, parseFloat(e.target.value) || 100))}
                  className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            {/* Interactive 0-100 Slider */}
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <div className="mb-3 flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Hypothetical Score
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={simScore}
                    onChange={(e) =>
                      setSimScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
                    }
                    className="font-mono-num w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right text-sm font-bold text-[#2563EB] outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-blue-400"
                  />
                  <span className="font-mono-num text-sm font-bold text-slate-500">%</span>
                </div>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={simScore}
                onChange={(e) => setSimScore(Number(e.target.value))}
                className="gradepilot-slider w-full cursor-pointer bg-slate-200 dark:bg-slate-700"
                style={{
                  background: `linear-gradient(to right, #2563EB 0%, #2563EB ${simScore}%, #E2E8F0 ${simScore}%, #E2E8F0 100%)`,
                }}
              />

              <div className="font-mono-num mt-2 flex justify-between text-[11px] text-slate-400">
                <span>0%</span>
                <span>50%</span>
                <span>75%</span>
                <span>90%</span>
                <span>100%</span>
              </div>
            </div>

            {/* Multi-assignment Scenario Queue */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Test multiple upcoming grades together
              </span>
              <button
                type="button"
                onClick={handleQueueCurrent}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-[#2563EB] hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
              >
                <Plus className="h-3.5 w-3.5" />
                Lock & Add Another
              </button>
            </div>

            {queuedItems.length > 0 && (
              <div className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Queued Hypotheticals ({queuedItems.length})
                </p>
                {queuedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between text-xs text-slate-700 dark:text-slate-200"
                  >
                    <span>
                      {item.title} ({CATEGORY_LABELS[item.category]})
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num font-semibold">{item.scorePercent}%</span>
                      <button
                        type="button"
                        onClick={() =>
                          setQueuedItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-slate-400 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Card>

        {/* Right Live Projection */}
        <Card className="p-6 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Projected Impact on {activeSubject.name}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {subjectAnalytics?.completedCount ?? 0} existing graded items +{' '}
                {activeHypotheticals.length} simulated
              </p>
            </div>

            <Badge
              variant={
                simResult.direction === 'improving'
                  ? 'green'
                  : simResult.direction === 'declining'
                    ? 'red'
                    : 'blue'
              }
            >
              {simResult.direction === 'improving' ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : simResult.direction === 'declining' ? (
                <ArrowDownRight className="h-3.5 w-3.5" />
              ) : (
                <Minus className="h-3.5 w-3.5" />
              )}
              {simResult.delta >= 0 ? '+' : ''}
              {simResult.delta.toFixed(2)}% ({simResult.direction})
            </Badge>
          </div>

          {/* Animated Comparison Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current Grade
              </p>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <AnimatedNumber
                  value={simResult.currentGrade}
                  decimals={2}
                  suffix="%"
                  className="text-3xl font-bold text-slate-800 dark:text-slate-100"
                />
                <span
                  className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${getGradeBgBadgeClass(
                    simResult.currentGrade
                  )}`}
                >
                  {simResult.currentLetter}
                </span>
              </div>
              <ProgressBar value={simResult.currentGrade} color="#64748B" className="mt-3" />
            </div>

            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/40 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Projected Grade
              </p>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <AnimatedNumber
                  value={simResult.projectedGrade}
                  decimals={2}
                  suffix="%"
                  className={`text-3xl font-bold ${getGradeColorClass(simResult.projectedGrade)}`}
                />
                <span
                  className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${getGradeBgBadgeClass(
                    simResult.projectedGrade
                  )}`}
                >
                  {simResult.projectedLetter}
                </span>
              </div>
              <ProgressBar
                value={simResult.projectedGrade}
                color={
                  simResult.direction === 'improving'
                    ? '#16A34A'
                    : simResult.direction === 'declining'
                      ? '#DC2626'
                      : '#2563EB'
                }
                className="mt-3"
              />
            </div>
          </div>

          {/* Comparison Bar + Sensitivity Curve */}
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Current vs. Projected
              </p>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={comparisonData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      formatter={(v: number) => [`${v.toFixed(2)}%`, 'Grade']}
                      contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                    />
                    <Bar dataKey="value" radius={[8, 8, 0, 0]} barSize={44}>
                      {comparisonData.map((d) => (
                        <Cell key={d.name} fill={d.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Score Sensitivity ({CATEGORY_LABELS[simCategory]})
              </p>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={sensitivityCurve} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                    <XAxis dataKey="scoreLabel" tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <Tooltip
                      formatter={(v: number) => [`${v.toFixed(1)}%`, 'Resulting Grade']}
                      contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                    />
                    <ReferenceLine y={activeSubject.targetGrade} stroke="#16A34A" strokeDasharray="4 4" />
                    <Line
                      type="monotone"
                      dataKey="projectedGrade"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Target Grade Calculator */}
      <Card className="p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Target Grade Calculator
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                &ldquo;I want to finish with {targetScore}% in {activeSubject.name}. What score do I need on my next {CATEGORY_LABELS[targetCategory].toLowerCase()}?&rdquo;
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-6">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Desired Final Grade (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={targetScore}
                onChange={(e) => setTargetScore(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Next Assignment Type
              </label>
              <select
                value={targetCategory}
                onChange={(e) => setTargetCategory(e.target.value as AssignmentCategory)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {(activeSubject.gradingMode === 'weighted_categories' &&
                activeSubject.categoryWeights.length > 0
                  ? activeSubject.categoryWeights.map((w) => w.category)
                  : ALL_CATEGORIES
                ).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Assignment Max Points
              </label>
              <input
                type="number"
                min="1"
                max="1000"
                value={targetMaxPoints}
                onChange={(e) => setTargetMaxPoints(Math.max(1, Number(e.target.value) || 100))}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <div
              className={`flex h-full items-start gap-3.5 rounded-2xl border p-4 ${
                targetResult.status === 'achievable' || targetResult.status === 'already_achieved'
                  ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                  : targetResult.status === 'impossible'
                    ? 'border-red-200 bg-red-50/50 dark:border-red-900/50 dark:bg-red-950/20'
                    : 'border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20'
              }`}
            >
              {targetResult.status === 'achievable' ||
              targetResult.status === 'already_achieved' ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#16A34A]" />
              ) : (
                <AlertTriangle
                  className={`mt-0.5 h-5 w-5 shrink-0 ${
                    targetResult.status === 'impossible' ? 'text-[#DC2626]' : 'text-[#F59E0B]'
                  }`}
                />
              )}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {targetResult.status === 'already_achieved'
                      ? 'Target Already Secured'
                      : targetResult.status === 'achievable'
                        ? `Required Score: ${targetResult.requiredScorePercent?.toFixed(1)}%`
                        : targetResult.status === 'impossible'
                          ? `Target Unreachable in 1 Assignment (${targetResult.requiredScorePercent?.toFixed(1)}% needed)`
                          : 'Category Has 0% Weight'}
                  </span>
                  <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                    Range: {targetResult.minPossibleGrade.toFixed(1)}% –{' '}
                    {targetResult.maxPossibleGrade.toFixed(1)}%
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {targetResult.explanation}
                </p>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

