import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Layers,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGradePilot } from '../context/GradeContext';
import { CATEGORY_LABELS } from '../engine/gradeEngine';
import {
  Badge,
  Card,
  EmptyState,
  getGradeColorClass,
  ProgressBar,
} from '../components/ui/Primitives';

export const AnalyticsPage: React.FC = () => {
  const { data, overall, openSubjectDetail, setActivePage } = useGradePilot();
  const [timeframe, setTimeframe] = useState<'weekly' | 'monthly' | 'semester'>('weekly');
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');

  const progressData = useMemo(() => {
    if (timeframe === 'monthly') return overall.monthlyGpaHistory;
    if (timeframe === 'semester') {
      // Semester overview shows start, midpoint, and current snapshots
      const pts = overall.monthlyGpaHistory;
      if (pts.length <= 2) return pts;
      return [pts[0], pts[Math.floor(pts.length / 2)], pts[pts.length - 1]];
    }
    return overall.weeklyGpaHistory;
  }, [timeframe, overall.weeklyGpaHistory, overall.monthlyGpaHistory]);

  const sortedCategoriesByAvg = useMemo(
    () => [...overall.categoryPerformance].sort((a, b) => b.averagePercent - a.averagePercent),
    [overall.categoryPerformance]
  );

  const filteredTimeline = useMemo(() => {
    if (selectedSubjectFilter === 'all') return overall.timeline;
    return overall.timeline.filter((t) => t.subjectId === selectedSubjectFilter);
  }, [overall.timeline, selectedSubjectFilter]);

  if (data.subjects.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Grade Analytics & Progress Tracking
        </h1>
        <EmptyState
          icon={<BarChart3 className="h-6 w-6" />}
          title="No analytics available yet"
          description="Add subjects and graded assignments to see trend detection, category performance, and your academic timeline."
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Grade Analytics Engine
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Deep performance diagnostics, category correlations, and longitudinal progress tracking.
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(['weekly', 'monthly', 'semester'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                timeframe === tf
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      </div>

      {/* Improving vs Declining Subject Signals */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60">
                <ArrowUpRight className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Improving Subjects
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Courses with positive recent momentum
                </p>
              </div>
            </div>
            <Badge variant="green">{overall.improvingSubjects.length}</Badge>
          </div>
          {overall.improvingSubjects.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              No subjects have crossed the +0.75% recent improvement threshold yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {overall.improvingSubjects.map((sa) => (
                <button
                  key={sa.subject.id}
                  type="button"
                  onClick={() => openSubjectDetail(sa.subject.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3 text-left transition hover:bg-emerald-50 dark:border-emerald-900/40 dark:bg-emerald-950/20"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: sa.subject.color }}
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {sa.subject.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Strongest: {sa.strongestCategory?.label ?? 'N/A'} (
                        {sa.strongestCategory?.averagePercent?.toFixed(1) ?? '—'}%)
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <p className="text-sm font-bold text-[#16A34A]">
                      +{sa.trendDelta.toFixed(1)}%
                    </p>
                    <p className="text-xs text-slate-500">
                      Now {sa.currentPercentage?.toFixed(1)}%
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-50 text-[#DC2626] dark:bg-red-950/60">
                <ArrowDownRight className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Declining or At-Risk Subjects
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Courses losing ground or impacted by missing work
                </p>
              </div>
            </div>
            <Badge variant={overall.decliningSubjects.length > 0 ? 'red' : 'green'}>
              {overall.decliningSubjects.length}
            </Badge>
          </div>
          {overall.decliningSubjects.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Great job! No subjects are currently declining.
            </p>
          ) : (
            <div className="space-y-2.5">
              {overall.decliningSubjects.map((sa) => (
                <button
                  key={sa.subject.id}
                  type="button"
                  onClick={() => openSubjectDetail(sa.subject.id)}
                  className="flex w-full items-center justify-between rounded-xl border border-red-200/70 bg-red-50/40 p-3 text-left transition hover:bg-red-50 dark:border-red-900/40 dark:bg-red-950/20"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: sa.subject.color }}
                    />
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {sa.subject.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {sa.attentionReasons[0] ||
                          `Weakest: ${sa.weakestCategory?.label ?? 'N/A'}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono-num">
                    <p className="text-sm font-bold text-[#DC2626]">
                      {sa.trendDelta.toFixed(1)}%
                    </p>
                    <p className="text-xs text-slate-500">
                      Now {sa.currentPercentage?.toFixed(1)}%
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Charts: Longitudinal Progress & Category Weight vs Performance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {timeframe === 'weekly'
                ? 'Weekly'
                : timeframe === 'monthly'
                  ? 'Monthly'
                  : 'Semester'}{' '}
              Performance Trajectory
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tracking unweighted GPA and overall percentage changes over time
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={progressData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="analyticsAvgGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis
                  domain={[
                    (dataMin: number) => Math.max(0, Math.floor(dataMin / 5) * 5 - 5),
                    100,
                  ]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                />
                <Tooltip
                  formatter={(v: number, name: string) => [
                    name === 'averagePercent' ? `${v.toFixed(1)}%` : v.toFixed(2),
                    name === 'averagePercent' ? 'Average %' : 'GPA',
                  ]}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="averagePercent"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#analyticsAvgGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Category Score vs. Grade Weight Share
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Compare how well you score in each category against how much it counts
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={overall.categoryPerformance}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  formatter={(v: number, name: string) => [`${v.toFixed(1)}%`, name]}
                  contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar
                  dataKey="averagePercent"
                  name="Category Average %"
                  fill="#2563EB"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="totalWeightShare"
                  name="Overall Weight Share %"
                  fill="#16A34A"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Category Strengths vs Struggles */}
      <Card className="p-5">
        <div className="mb-4 flex items-center gap-2">
          <Layers className="h-4 w-4 text-[#2563EB]" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Assignment Category Performance Matrix
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ranked from highest-performing categories to areas needing targeted practice
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sortedCategoriesByAvg.map((cat) => (
            <div
              key={cat.category}
              className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900 dark:text-white">
                  {cat.label}
                </span>
                <span
                  className={`font-mono-num text-sm font-bold ${getGradeColorClass(
                    cat.averagePercent
                  )}`}
                >
                  {cat.averagePercent.toFixed(1)}%
                </span>
              </div>
              <ProgressBar
                value={cat.averagePercent}
                height="h-1.5"
                className="mt-2.5"
                color={
                  cat.averagePercent >= 90
                    ? '#16A34A'
                    : cat.averagePercent >= 80
                      ? '#2563EB'
                      : '#F59E0B'
                }
              />
              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{cat.assignmentsCount} graded items</span>
                <span className="font-mono-num">{cat.totalWeightShare}% GPA weight</span>
              </div>
              {cat.missingCount > 0 && (
                <p className="mt-1 text-xs font-medium text-[#DC2626]">
                  Includes {cat.missingCount} missing item(s)
                </p>
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* GPA History Multi-Metric Line + Academic Timeline */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            GPA History (Weighted vs. Unweighted)
          </h2>
          <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
            Progression across {progressData.length} time checkpoints
          </p>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={progressData}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis domain={[2.0, 5.0]} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip contentStyle={{ borderRadius: '12px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="weightedGpa"
                  name="Weighted GPA"
                  stroke="#16A34A"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="unweightedGpa"
                  name="Unweighted GPA"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Academic Timeline */}
        <Card className="p-5 lg:col-span-3">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#2563EB]" />
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Academic Timeline
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Chronological log of significant grade shifts, milestones, and deadlines
                </p>
              </div>
            </div>
            <select
              value={selectedSubjectFilter}
              onChange={(e) => setSelectedSubjectFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="all">All Subjects</option>
              {data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
            {filteredTimeline.map((ev) => {
              const Icon =
                ev.type === 'missing'
                  ? XCircle
                  : ev.type === 'upcoming'
                    ? CalendarClock
                    : ev.type === 'milestone_up'
                      ? ArrowUpRight
                      : ev.type === 'milestone_down'
                        ? ArrowDownRight
                        : CheckCircle2;
              const iconBg =
                ev.type === 'missing' || ev.type === 'milestone_down'
                  ? 'bg-red-50 text-[#DC2626] dark:bg-red-950/60'
                  : ev.type === 'milestone_up'
                    ? 'bg-emerald-50 text-[#16A34A] dark:bg-emerald-950/60'
                    : ev.type === 'upcoming'
                      ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800';

              return (
                <div
                  key={ev.id}
                  onClick={() => openSubjectDetail(ev.subjectId)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 transition hover:bg-slate-100/80 dark:border-slate-800 dark:bg-slate-800/40 dark:hover:bg-slate-800"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {ev.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        <span
                          className="mr-1.5 inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: ev.subjectColor }}
                        />
                        {ev.subjectName} • {CATEGORY_LABELS[ev.category]} • {ev.date}
                      </p>
                    </div>
                  </div>
                  <div className="font-mono-num shrink-0 text-right text-xs">
                    {ev.status === 'upcoming' ? (
                      <Badge variant="blue">Upcoming</Badge>
                    ) : ev.status === 'missing' ? (
                      <Badge variant="red">Missing ({ev.impactDelta.toFixed(1)}%)</Badge>
                    ) : (
                      <>
                        <p className={`font-bold ${getGradeColorClass(ev.scorePercent)}`}>
                          {ev.scorePercent?.toFixed(1)}%
                        </p>
                        {Math.abs(ev.impactDelta) >= 0.05 && (
                          <p
                            className={`text-[11px] ${
                              ev.impactDelta >= 0 ? 'text-[#16A34A]' : 'text-[#DC2626]'
                            }`}
                          >
                            {ev.impactDelta >= 0 ? '+' : ''}
                            {ev.impactDelta.toFixed(2)}% impact
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
};

