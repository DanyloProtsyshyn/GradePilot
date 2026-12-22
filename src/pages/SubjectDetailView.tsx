import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Edit3,
  FlaskConical,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGradePilot } from '../context/GradeContext';
import { CATEGORY_LABELS, getAssignmentPercentage } from '../engine/gradeEngine';
import { Assignment } from '../types/grade';
import {
  AnimatedNumber,
  Badge,
  Card,
  ConfirmDialog,
  EmptyState,
  getGradeBgBadgeClass,
  getGradeColorClass,
  ProgressBar,
} from '../components/ui/Primitives';
import { AssignmentModal } from '../components/modals/AssignmentModal';
import { SubjectModal } from '../components/modals/SubjectModal';

export const SubjectDetailView: React.FC<{ subjectId: string }> = ({ subjectId }) => {
  const {
    data,
    overall,
    closeSubjectDetail,
    updateSubject,
    deleteSubject,
    addAssignment,
    updateAssignment,
    deleteAssignment,
    setActivePage,
  } = useGradePilot();

  const analytics = useMemo(
    () => overall.subjectAnalytics.find((s) => s.subject.id === subjectId),
    [overall.subjectAnalytics, subjectId]
  );

  const subjectAssignments = useMemo(
    () =>
      data.assignments
        .filter((a) => a.subjectId === subjectId)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.assignments, subjectId]
  );

  const [editSubjectOpen, setEditSubjectOpen] = useState(false);
  const [deleteSubjectConfirm, setDeleteSubjectConfirm] = useState(false);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [deletingAssignmentId, setDeletingAssignmentId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'missing' | 'upcoming'>('all');

  if (!analytics) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={closeSubjectDetail}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Subjects
        </button>
        <EmptyState
          icon={<Minus className="h-6 w-6" />}
          title="Subject not found"
          description="This subject may have been deleted."
        />
      </div>
    );
  }

  const { subject } = analytics;

  const historyChartData = analytics.gradeHistory.map((h, idx) => ({
    index: idx + 1,
    date: h.date.slice(5),
    title: h.title,
    cumulativeGrade: h.cumulativeGradeAfter,
    assignmentScore: h.scorePercent,
    impactDelta: h.impactDelta,
  }));

  const impactById = new Map(analytics.gradeHistory.map((h) => [h.assignmentId, h]));

  const filteredAssignments = subjectAssignments.filter((a) =>
    statusFilter === 'all' ? true : a.status === statusFilter
  );

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Actions */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <button
            type="button"
            onClick={closeSubjectDetail}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-[#2563EB] dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Subjects
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <span
              className="h-4 w-4 rounded-full"
              style={{ backgroundColor: subject.color }}
            />
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              {subject.name}
            </h1>
            {subject.code && <Badge variant="slate">{subject.code}</Badge>}
            <Badge variant="blue">
              {subject.weighting === 'ap_ib'
                ? 'AP / IB'
                : subject.weighting === 'honors'
                  ? 'Honors'
                  : 'Regular'}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {subject.teacher ? `${subject.teacher} • ` : ''}
            {subject.credits} Credit{subject.credits !== 1 ? 's' : ''} •{' '}
            {subject.gradingMode === 'weighted_categories'
              ? 'Weighted Categories'
              : 'Total Points'}{' '}
            • Target {subject.targetGrade}%
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePage('simulator')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <FlaskConical className="h-3.5 w-3.5 text-[#2563EB]" />
            Simulate Grade
          </button>
          <button
            type="button"
            onClick={() => setEditSubjectOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Edit3 className="h-3.5 w-3.5" />
            Edit Subject
          </button>
          <button
            type="button"
            onClick={() => setDeleteSubjectConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-[#DC2626] hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingAssignment(null);
              setAssignmentModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white shadow-sm hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Assignment
          </button>
        </div>
      </div>

      {/* Individual Subject Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Current Grade
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            {analytics.currentPercentage !== null ? (
              <>
                <AnimatedNumber
                  value={analytics.currentPercentage}
                  decimals={1}
                  suffix="%"
                  className={`text-2xl font-bold ${getGradeColorClass(analytics.currentPercentage)}`}
                />
                <span
                  className={`rounded-md border px-1.5 py-0.5 text-xs font-semibold ${getGradeBgBadgeClass(
                    analytics.currentPercentage
                  )}`}
                >
                  {analytics.letterGrade}
                </span>
              </>
            ) : (
              <span className="text-xl font-bold text-slate-400">—</span>
            )}
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            GPA: {analytics.weightedGpa?.toFixed(2) ?? '—'} W ({analytics.unweightedGpa?.toFixed(2) ?? '—'} UW)
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Grade Trend
          </p>
          <div className="mt-1.5 flex items-center gap-1.5">
            {analytics.trend === 'improving' ? (
              <ArrowUpRight className="h-5 w-5 text-[#16A34A]" />
            ) : analytics.trend === 'declining' ? (
              <ArrowDownRight className="h-5 w-5 text-[#DC2626]" />
            ) : (
              <Minus className="h-5 w-5 text-[#2563EB]" />
            )}
            <span className="text-lg font-bold capitalize text-slate-900 dark:text-white">
              {analytics.trend}
            </span>
          </div>
          <p className="font-mono-num mt-1 text-[11px] text-slate-500">
            {analytics.trendDelta >= 0 ? '+' : ''}
            {analytics.trendDelta.toFixed(1)}% recent shift
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Avg Score
          </p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.averageAssignmentScore !== null
              ? `${analytics.averageAssignmentScore.toFixed(1)}%`
              : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Unweighted assignment mean</p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Highest Score
          </p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#16A34A]">
            {analytics.highestScore !== null ? `${analytics.highestScore.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Best graded item</p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Lowest Score
          </p>
          <p
            className={`font-mono-num mt-1.5 text-2xl font-bold ${
              analytics.lowestScore !== null && analytics.lowestScore < 75
                ? 'text-[#DC2626]'
                : 'text-slate-900 dark:text-white'
            }`}
          >
            {analytics.lowestScore !== null ? `${analytics.lowestScore.toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">Lowest graded item</p>
        </Card>

        <Card className="p-4">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Completion
          </p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-slate-900 dark:text-white">
            {analytics.completedCount}
            <span className="text-sm font-normal text-slate-400">
              {' '}
              / {analytics.completedCount + analytics.missingCount}
            </span>
          </p>
          <p className="mt-1 text-[11px]">
            {analytics.missingCount > 0 ? (
              <span className="font-semibold text-[#DC2626]">
                {analytics.missingCount} missing (0%)
              </span>
            ) : (
              <span className="text-[#16A34A]">0 missing assignments</span>
            )}
          </p>
        </Card>
      </div>

      {/* Charts: Grade Over Time + Category Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Grade Progression Chart */}
        <Card className="p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Grade Trajectory Over Time
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Blue line tracks your cumulative subject grade; bars show individual assignment scores
            </p>
          </div>
          {historyChartData.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-400">
              Add graded assignments to visualize your grade progression.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={historyChartData}
                  margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.5} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.title ?? ''}
                    formatter={(value: number, name: string) => [
                      `${value.toFixed(1)}%`,
                      name,
                    ]}
                    contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                  />
                  <Bar
                    dataKey="assignmentScore"
                    name="Assignment Score"
                    fill="#93C5FD"
                    radius={[6, 6, 0, 0]}
                    barSize={24}
                  />
                  <Line
                    type="monotone"
                    dataKey="cumulativeGrade"
                    name="Cumulative Grade"
                    stroke={subject.color}
                    strokeWidth={3}
                    dot={{ r: 4, fill: subject.color }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        {/* Category Contribution Breakdown */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Category Breakdown & Weight Contribution
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                How each category builds your {analytics.currentPercentage?.toFixed(1) ?? '—'}% grade
              </p>
            </div>
          </div>

          {analytics.categoryBreakdown.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-400">
              No category weights or assignments yet.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-36 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.categoryBreakdown.filter((c) => c.averagePercent !== null)}
                    layout="vertical"
                    margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" opacity={0.4} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={82}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <Tooltip
                      formatter={(v: number) => [`${v.toFixed(1)}%`, 'Category Average']}
                      contentStyle={{ borderRadius: '12px', fontSize: '12px' }}
                    />
                    <Bar dataKey="averagePercent" radius={[0, 6, 6, 0]} barSize={16}>
                      {analytics.categoryBreakdown
                        .filter((c) => c.averagePercent !== null)
                        .map((entry) => (
                          <Cell
                            key={entry.category}
                            fill={
                              (entry.averagePercent ?? 0) >= 90
                                ? '#16A34A'
                                : (entry.averagePercent ?? 0) >= 80
                                  ? '#2563EB'
                                  : '#F59E0B'
                            }
                          />
                        ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2">
                {analytics.categoryBreakdown.map((cb) => (
                  <div
                    key={cb.category}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {cb.label}
                        </span>
                        <span className="font-mono-num text-[11px] text-slate-400">
                          Weight: {cb.configuredWeight.toFixed(0)}%
                          {cb.effectiveWeight !== cb.configuredWeight && cb.effectiveWeight > 0
                            ? ` (Active ${cb.effectiveWeight.toFixed(0)}%)`
                            : ''}
                        </span>
                      </div>
                      <div className="font-mono-num flex items-center gap-3">
                        <span className="text-slate-500 dark:text-slate-400">
                          +{cb.weightedContribution.toFixed(1)} pts
                        </span>
                        <span
                          className={`font-bold ${getGradeColorClass(cb.averagePercent)}`}
                        >
                          {cb.averagePercent !== null ? `${cb.averagePercent.toFixed(1)}%` : 'No grades'}
                        </span>
                      </div>
                    </div>
                    {cb.averagePercent !== null && (
                      <ProgressBar
                        value={cb.averagePercent}
                        height="h-1.5"
                        className="mt-1.5"
                        color={cb.averagePercent >= 90 ? '#16A34A' : cb.averagePercent >= 80 ? '#2563EB' : '#F59E0B'}
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Assignment History & Contribution Table */}
      <Card className="p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Assignment History & Exact Grade Impact
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              See how every individual assignment shifted your cumulative {subject.name} grade
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'completed', 'missing', 'upcoming'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition ${
                  statusFilter === f
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredAssignments.length === 0 ? (
          <EmptyState
            icon={<Plus className="h-5 w-5" />}
            title="No assignments match this filter"
            description="Add an assignment or switch status filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-3 pr-4">Assignment</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Date</th>
                  <th className="px-3 py-3">Score</th>
                  <th className="px-3 py-3">Grade Impact</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="py-3 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredAssignments.map((a) => {
                  const pct = getAssignmentPercentage(a);
                  const hist = impactById.get(a.id);
                  return (
                    <tr
                      key={a.id}
                      className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-3 pr-4">
                        <p className="font-medium text-slate-900 dark:text-white">{a.title}</p>
                        {a.notes && (
                          <p className="text-xs text-slate-400">{a.notes}</p>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant="slate">{CATEGORY_LABELS[a.category]}</Badge>
                      </td>
                      <td className="font-mono-num px-3 py-3 text-xs text-slate-500 dark:text-slate-400">
                        {a.date}
                      </td>
                      <td className="font-mono-num px-3 py-3 font-semibold">
                        {a.status === 'upcoming' ? (
                          <span className="text-xs font-normal text-slate-400">
                            Out of {a.maxScore}
                          </span>
                        ) : a.status === 'missing' ? (
                          <span className="text-[#DC2626]">0 / {a.maxScore} (0%)</span>
                        ) : (
                          <span className={getGradeColorClass(pct)}>
                            {a.gradingType === 'points'
                              ? `${a.score}/${a.maxScore} (${pct?.toFixed(1)}%)`
                              : `${pct?.toFixed(1)}%`}
                          </span>
                        )}
                      </td>
                      <td className="font-mono-num px-3 py-3 text-xs">
                        {hist ? (
                          <div>
                            <span
                              className={`font-semibold ${
                                hist.impactDelta > 0.05
                                  ? 'text-[#16A34A]'
                                  : hist.impactDelta < -0.05
                                    ? 'text-[#DC2626]'
                                    : 'text-slate-500'
                              }`}
                            >
                              {hist.impactDelta >= 0 ? '+' : ''}
                              {hist.impactDelta.toFixed(2)}%
                            </span>
                            <span className="ml-1.5 text-slate-400">
                              (→ {hist.cumulativeGradeAfter.toFixed(1)}%)
                            </span>
                          </div>
                        ) : (
                          <span className="text-slate-400">Pending</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <Badge
                          variant={
                            a.status === 'completed'
                              ? 'green'
                              : a.status === 'missing'
                                ? 'red'
                                : 'blue'
                          }
                        >
                          {a.status}
                        </Badge>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAssignment(a);
                              setAssignmentModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                            aria-label="Edit assignment"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingAssignmentId(a.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626] dark:hover:bg-red-950/40"
                            aria-label="Delete assignment"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Modals */}
      <SubjectModal
        open={editSubjectOpen}
        onClose={() => setEditSubjectOpen(false)}
        editingSubject={subject}
        onSave={(payload) => updateSubject(subject.id, payload)}
      />

      <AssignmentModal
        open={assignmentModalOpen}
        onClose={() => {
          setAssignmentModalOpen(false);
          setEditingAssignment(null);
        }}
        subjects={data.subjects}
        defaultSubjectId={subject.id}
        editingAssignment={editingAssignment}
        onSave={(payload) => {
          if (editingAssignment) {
            updateAssignment(editingAssignment.id, payload);
          } else {
            addAssignment(payload);
          }
        }}
      />

      <ConfirmDialog
        open={deleteSubjectConfirm}
        onClose={() => setDeleteSubjectConfirm(false)}
        onConfirm={() => deleteSubject(subject.id)}
        title={`Delete ${subject.name}?`}
        description="This will permanently delete this subject and all of its assignments. This action cannot be undone."
        confirmLabel="Delete Subject"
      />

      <ConfirmDialog
        open={deletingAssignmentId !== null}
        onClose={() => setDeletingAssignmentId(null)}
        onConfirm={() => {
          if (deletingAssignmentId) deleteAssignment(deletingAssignmentId);
        }}
        title="Delete Assignment?"
        description="Removing this assignment will immediately recalculate your subject grade and overall GPA."
        confirmLabel="Delete Assignment"
      />
    </div>
  );
};

