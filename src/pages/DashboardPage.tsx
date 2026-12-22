import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FlaskConical,
  GraduationCap,
  Minus,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGradePilot } from '../context/GradeContext';
import { CATEGORY_LABELS, getAssignmentPercentage } from '../engine/gradeEngine';
import {
  AnimatedNumber,
  Badge,
  Card,
  EmptyState,
  getGradeBgBadgeClass,
  getGradeColorClass,
  ProgressBar,
} from '../components/ui/Primitives';

const PIE_COLORS = ['#2563EB', '#16A34A', '#8B5CF6', '#F59E0B', '#06B6D4', '#EC4899', '#64748B'];

export const DashboardPage: React.FC = () => {
  const {
    data,
    overall,
    setActivePage,
    openSubjectDetail,
    openQuickAddAssignment,
    updateAssignment,
  } = useGradePilot();

  const [gpaRange, setGpaRange] = useState<'weekly' | 'monthly'>('weekly');

  const gpaChartData =
    gpaRange === 'weekly' ? overall.weeklyGpaHistory : overall.monthlyGpaHistory;

  const subjectBarData = useMemo(
    () =>
      overall.subjectAnalytics
        .filter((sa) => sa.currentPercentage !== null)
        .map((sa) => ({
          id: sa.subject.id,
          name: sa.subject.code || sa.subject.name.split(' ').slice(0, 2).join(' '),
          fullName: sa.subject.name,
          grade: sa.currentPercentage ?? 0,
          target: sa.subject.targetGrade,
          color: sa.subject.color,
        })),
    [overall.subjectAnalytics]
  );

  const recentAssignments = useMemo(() => {
    const subjMap = new Map(data.subjects.map((s) => [s.id, s]));
    return [...data.assignments]
      .filter((a) => a.status !== 'upcoming')
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
      .map((a) => ({ assignment: a, subject: subjMap.get(a.subjectId) }));
  }, [data.assignments, data.subjects]);

  const upcomingAssignments = useMemo(() => {
    const subjMap = new Map(data.subjects.map((s) => [s.id, s]));
    return [...data.assignments]
      .filter((a) => a.status === 'upcoming')
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5)
      .map((a) => ({ assignment: a, subject: subjMap.get(a.subjectId) }));
  }, [data.assignments, data.subjects]);

  if (data.subjects.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Academic Dashboard
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Welcome to GradePilot. Add your subjects to unlock analytics and grade forecasts.
            </p>
          </div>
        </div>
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No subjects added yet"
          description="Create your first subject in My Subjects or restore sample data in Settings to explore GradePilot's analytics engine."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => setActivePage('subjects')}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Go to My Subjects
              </button>
              <button
                type="button"
                onClick={() => setActivePage('settings')}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Restore Sample Data
              </button>
            </div>
          }
        />
      </div>
    );
  }

  const targetGpaProgress =
    data.settings.targetGpa > 0
      ? Math.min(100, Math.round((overall.unweightedGpa / data.settings.targetGpa) * 100))
      : 100;

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0F172A] dark:text-white">
            Academic Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            {data.settings.schoolName} • {data.settings.academicPeriod}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setActivePage('simulator')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <FlaskConical className="h-4 w-4 text-[#2563EB]" />
            Simulate Grade
          </button>
          <button
            type="button"
            onClick={() => openQuickAddAssignment()}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Assignment
          </button>
        </div>
      </div>

      {/* 6 Main KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {/* 1. Overall GPA */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.02 }}>
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Overall GPA
                </p>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <AnimatedNumber
                    value={overall.unweightedGpa}
                    decimals={2}
                    className="text-3xl font-bold text-[#0F172A] dark:text-white"
                  />
                  <span className="font-mono-num text-xs font-medium text-slate-500 dark:text-slate-400">
                    ({overall.weightedGpa.toFixed(2)} Weighted)
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
                <GraduationCap className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Target GPA: <strong className="font-mono-num text-slate-700 dark:text-slate-200">{data.settings.targetGpa.toFixed(2)}</strong>
              </span>
              <Badge variant={overall.gpaTrendDelta >= 0 ? 'green' : 'red'}>
                {overall.gpaTrendDelta >= 0 ? '+' : ''}
                {overall.gpaTrendDelta.toFixed(2)} recent
              </Badge>
            </div>
          </Card>
        </motion.div>

        {/* 2. Overall Average % */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Overall Average
                </p>
                <div className="mt-2 flex items-baseline gap-2.5">
                  <AnimatedNumber
                    value={overall.overallAveragePercentage}
                    decimals={1}
                    suffix="%"
                    className={`text-3xl font-bold ${getGradeColorClass(overall.overallAveragePercentage)}`}
                  />
                  <span
                    className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${getGradeBgBadgeClass(
                      overall.overallAveragePercentage
                    )}`}
                  >
                    {overall.overallLetterGrade}
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60 dark:text-emerald-400">
                <Award className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <ProgressBar
                value={overall.overallAveragePercentage}
                color={
                  overall.overallAveragePercentage >= 90
                    ? '#16A34A'
                    : overall.overallAveragePercentage >= 80
                      ? '#2563EB'
                      : '#F59E0B'
                }
              />
            </div>
          </Card>
        </motion.div>

        {/* 3. Subjects */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="p-5" hover onClick={() => setActivePage('subjects')}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Active Subjects
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <AnimatedNumber
                    value={overall.totalSubjects}
                    decimals={0}
                    className="text-3xl font-bold text-[#0F172A] dark:text-white"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    courses enrolled
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400">
                <BookOpen className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs">
              <Badge variant="green">{overall.improvingSubjects.length} improving</Badge>
              {overall.attentionSubjects.length > 0 && (
                <Badge variant="orange">{overall.attentionSubjects.length} need focus</Badge>
              )}
            </div>
          </Card>
        </motion.div>

        {/* 4. Assignments */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Assignments
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <AnimatedNumber
                    value={overall.totalAssignments}
                    decimals={0}
                    className="text-3xl font-bold text-[#0F172A] dark:text-white"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    ({overall.completedAssignments} completed)
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400">
                <ClipboardList className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-center gap-2 text-xs">
              <Badge variant="blue">{overall.upcomingAssignments} upcoming</Badge>
              {overall.missingAssignments > 0 ? (
                <Badge variant="red">{overall.missingAssignments} missing</Badge>
              ) : (
                <Badge variant="green">0 missing</Badge>
              )}
            </div>
          </Card>
        </motion.div>

        {/* 5. Academic Progress */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Academic Progress
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <AnimatedNumber
                    value={targetGpaProgress}
                    decimals={0}
                    suffix="%"
                    className="text-3xl font-bold text-[#0F172A] dark:text-white"
                  />
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    of GPA goal ({data.settings.targetGpa.toFixed(2)})
                  </span>
                </div>
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-[#F59E0B] dark:bg-amber-950/60 dark:text-amber-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 space-y-1.5">
              <ProgressBar value={targetGpaProgress} color="#2563EB" />
              <p className="text-[11px] text-slate-400">
                {overall.completionRate}% of tracked assignments completed
              </p>
            </div>
          </Card>
        </motion.div>

        {/* 6. Grade Trend */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
          <Card className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Grade Trend
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`text-2xl font-bold capitalize ${
                      overall.gpaTrend === 'improving'
                        ? 'text-[#16A34A]'
                        : overall.gpaTrend === 'declining'
                          ? 'text-[#DC2626]'
                          : 'text-[#2563EB]'
                    }`}
                  >
                    {overall.gpaTrend}
                  </span>
                  <span className="font-mono-num text-sm font-semibold text-slate-500 dark:text-slate-400">
                    ({overall.averageTrendDelta >= 0 ? '+' : ''}
                    {overall.averageTrendDelta.toFixed(1)}%)
                  </span>
                </div>
              </div>
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  overall.gpaTrend === 'improving'
                    ? 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60'
                    : overall.gpaTrend === 'declining'
                      ? 'bg-red-50 text-[#DC2626] dark:bg-red-950/60'
                      : 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60'
                }`}
              >
                {overall.gpaTrend === 'improving' ? (
                  <ArrowUpRight className="h-5 w-5" />
                ) : overall.gpaTrend === 'declining' ? (
                  <ArrowDownRight className="h-5 w-5" />
                ) : (
                  <Minus className="h-5 w-5" />
                )}
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              {overall.decliningSubjects.length > 0
                ? `Watch ${overall.decliningSubjects[0].subject.name} (${overall.decliningSubjects[0].trendDelta.toFixed(1)}%)`
                : 'Momentum is positive across graded subjects'}
            </p>
          </Card>
        </motion.div>
      </div>

      {/* Charts Grid (2x2) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: GPA Progress Chart */}
        <Card className="p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                GPA Progress Over Time
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cumulative unweighted & weighted GPA progression
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800">
              {(['weekly', 'monthly'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setGpaRange(mode)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                    gpaRange === mode
                      ? 'bg-white text-[#2563EB] shadow-sm dark:bg-slate-900 dark:text-blue-400'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={gpaChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="gpaBlueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gpaGreenGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16A34A" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#16A34A" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[2.0, 5.0]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    boxShadow: '0 10px 25px -5px rgba(15,23,42,0.1)',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="weightedGpa"
                  name="Weighted GPA"
                  stroke="#16A34A"
                  strokeWidth={2}
                  fill="url(#gpaGreenGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="unweightedGpa"
                  name="Unweighted GPA"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#gpaBlueGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 2: Subject Performance Comparison */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Subject Performance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any subject below to inspect detailed analytics
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('subjects')}
              className="text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
            >
              All Subjects →
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectBarData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[50, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(value: number) => [`${value.toFixed(1)}%`, 'Current Grade']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="grade"
                  radius={[8, 8, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => {
                    if (entry?.id) openSubjectDetail(entry.id);
                  }}
                >
                  {subjectBarData.map((entry) => (
                    <Cell key={entry.id} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Chart 3: Assignment Category Distribution */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Assignment Category Impact
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Share of total grade weight & average score per category
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('analytics')}
              className="text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
            >
              Deep Analytics →
            </button>
          </div>

          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={overall.categoryPerformance}
                    dataKey="totalWeightShare"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                  >
                    {overall.categoryPerformance.map((entry, idx) => (
                      <Cell
                        key={entry.category}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => [`${val}% weight share`, 'Impact']}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {overall.categoryPerformance.slice(0, 5).map((cat, idx) => (
                <div
                  key={cat.category}
                  className="flex items-center justify-between rounded-xl bg-slate-50/80 px-3 py-2 text-xs dark:bg-slate-800/60"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {cat.label}
                    </span>
                  </div>
                  <div className="font-mono-num flex items-center gap-2">
                    <span className="text-slate-400">{cat.totalWeightShare}% wt</span>
                    <span className={`font-semibold ${getGradeColorClass(cat.averagePercent)}`}>
                      {cat.averagePercent}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Chart 4: Academic Performance Overview */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Academic Performance Overview
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Overall percentage trend across the semester
              </p>
            </div>
            <Badge variant={overall.gpaTrend === 'improving' ? 'green' : overall.gpaTrend === 'declining' ? 'red' : 'blue'}>
              <TrendingUp className="h-3 w-3" />
              {overall.improvingSubjects.length} up / {overall.decliningSubjects.length} down
            </Badge>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={overall.weeklyGpaHistory}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[70, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(v: number) => [`${v.toFixed(1)}%`, 'Overall Average']}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Line
                  type="monotone"
                  dataKey="averagePercent"
                  name="Overall Average %"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#2563EB' }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Operational & Insights Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* AI-Generated Academic Insights */}
        <Card className="p-5 lg:col-span-1">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400">
                <Sparkles className="h-4 w-4" />
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Smart Academic Insights
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('assistant')}
              className="text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
            >
              Ask AI →
            </button>
          </div>

          <div className="space-y-3">
            {overall.insights.map((ins) => {
              const borderStyle =
                ins.type === 'danger'
                  ? 'border-red-200/80 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/30'
                  : ins.type === 'warning'
                    ? 'border-amber-200/80 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/30'
                    : ins.type === 'positive'
                      ? 'border-emerald-200/80 bg-emerald-50/60 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                      : 'border-blue-200/80 bg-blue-50/60 dark:border-blue-900/50 dark:bg-blue-950/30';
              return (
                <div
                  key={ins.id}
                  onClick={() => {
                    if (ins.subjectId) openSubjectDetail(ins.subjectId);
                  }}
                  className={`rounded-xl border p-3.5 transition ${borderStyle} ${
                    ins.subjectId ? 'cursor-pointer hover:opacity-90' : ''
                  }`}
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    {ins.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {ins.description}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Attention & Top Subjects */}
        <div className="space-y-6 lg:col-span-1">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#F59E0B]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Needs Attention
                </h2>
              </div>
              <Badge variant={overall.attentionSubjects.length > 0 ? 'orange' : 'green'}>
                {overall.attentionSubjects.length}
              </Badge>
            </div>
            {overall.attentionSubjects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Every subject is currently on track with zero missing work!
              </p>
            ) : (
              <div className="space-y-2.5">
                {overall.attentionSubjects.map((sa) => (
                  <button
                    key={sa.subject.id}
                    type="button"
                    onClick={() => openSubjectDetail(sa.subject.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 text-left transition hover:border-amber-300 hover:bg-amber-50/30 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: sa.subject.color }}
                        />
                        <span className="truncate text-sm font-medium text-slate-900 dark:text-white">
                          {sa.subject.name}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                        {sa.attentionReasons[0]}
                      </p>
                    </div>
                    <span
                      className={`font-mono-num shrink-0 rounded-lg border px-2 py-0.5 text-xs font-semibold ${getGradeBgBadgeClass(
                        sa.currentPercentage
                      )}`}
                    >
                      {sa.currentPercentage?.toFixed(1)}%
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-[#16A34A]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Best-Performing Subjects
                </h2>
              </div>
            </div>
            <div className="space-y-2.5">
              {overall.topSubjects.map((sa) => (
                <button
                  key={sa.subject.id}
                  type="button"
                  onClick={() => openSubjectDetail(sa.subject.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 text-left transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: sa.subject.color }}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white">
                        {sa.subject.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {sa.completedCount} completed • {sa.letterGrade}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num text-sm font-bold text-[#16A34A] dark:text-emerald-400">
                    {sa.currentPercentage?.toFixed(1)}%
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>

        {/* Recent & Upcoming Assignments */}
        <div className="space-y-6 lg:col-span-1">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Recent Assignments
              </h2>
              <button
                type="button"
                onClick={() => openQuickAddAssignment()}
                className="text-xs font-medium text-[#2563EB] hover:underline dark:text-blue-400"
              >
                + New
              </button>
            </div>
            <div className="space-y-2.5">
              {recentAssignments.map(({ assignment, subject }) => {
                const pct = getAssignmentPercentage(assignment);
                return (
                  <div
                    key={assignment.id}
                    onClick={() => subject && openSubjectDetail(subject.id)}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 transition hover:bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {assignment.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {subject?.name} • {CATEGORY_LABELS[assignment.category]} • {assignment.date}
                      </p>
                    </div>
                    {assignment.status === 'missing' ? (
                      <Badge variant="red">Missing</Badge>
                    ) : (
                      <span
                        className={`font-mono-num shrink-0 text-xs font-bold ${getGradeColorClass(
                          pct
                        )}`}
                      >
                        {pct?.toFixed(0)}%
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#2563EB]" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Upcoming Work
                </h2>
              </div>
              <Badge variant="blue">{overall.upcomingAssignments}</Badge>
            </div>
            {upcomingAssignments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No upcoming assignments scheduled.
              </p>
            ) : (
              <div className="space-y-2.5">
                {upcomingAssignments.map(({ assignment, subject }) => (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {assignment.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {subject?.name} • Due {assignment.date}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateAssignment(assignment.id, {
                          status: 'completed',
                          score: assignment.maxScore * 0.9,
                        })
                      }
                      className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-[#2563EB] hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
                    >
                      Mark Graded
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

