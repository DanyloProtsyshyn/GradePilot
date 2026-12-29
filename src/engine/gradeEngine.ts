import {
  AcademicInsight,
  AcademicSettings,
  Assignment,
  AssignmentCategory,
  AssignmentHistoryPoint,
  CategoryBreakdown,
  CourseWeighting,
  GlobalCategoryPerformance,
  GpaCalculatorCourse,
  GpaTimePoint,
  GradeTrendDirection,
  GradingScaleConfig,
  GradingScaleTier,
  HypotheticalAssignmentInput,
  OverallAnalytics,
  SimulationResult,
  Subject,
  SubjectAnalytics,
  TargetGradeResult,
  TimelineEvent,
} from '../types/grade';

export const CATEGORY_LABELS: Record<AssignmentCategory, string> = {
  homework: 'Homework',
  tests: 'Tests',
  quizzes: 'Quizzes',
  projects: 'Projects',
  exams: 'Exams',
  classwork: 'Classwork',
  participation: 'Participation',
  labs: 'Labs',
  other: 'Other',
};

export const ALL_CATEGORIES: AssignmentCategory[] = [
  'tests',
  'exams',
  'quizzes',
  'projects',
  'labs',
  'homework',
  'classwork',
  'participation',
  'other',
];

export const SUBJECT_COLORS = [
  '#2563EB', // Primary Blue
  '#16A34A', // Success Green
  '#8B5CF6', // Violet
  '#F59E0B', // Warning Orange
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#DC2626', // Red
  '#6366F1', // Indigo
  '#14B8A6', // Teal
];

export const DEFAULT_SCALES: GradingScaleConfig[] = [
  {
    id: 'us-plus-minus',
    name: 'Standard US 4.0 (+/-)',
    type: '4.0',
    tiers: [
      { letter: 'A+', minPercent: 97, gpaPoints: 4.0 },
      { letter: 'A', minPercent: 93, gpaPoints: 4.0 },
      { letter: 'A-', minPercent: 90, gpaPoints: 3.7 },
      { letter: 'B+', minPercent: 87, gpaPoints: 3.3 },
      { letter: 'B', minPercent: 83, gpaPoints: 3.0 },
      { letter: 'B-', minPercent: 80, gpaPoints: 2.7 },
      { letter: 'C+', minPercent: 77, gpaPoints: 2.3 },
      { letter: 'C', minPercent: 73, gpaPoints: 2.0 },
      { letter: 'C-', minPercent: 70, gpaPoints: 1.7 },
      { letter: 'D+', minPercent: 67, gpaPoints: 1.3 },
      { letter: 'D', minPercent: 65, gpaPoints: 1.0 },
      { letter: 'F', minPercent: 0, gpaPoints: 0.0 },
    ],
  },
  {
    id: 'us-standard-4',
    name: 'Standard 4.0 (Whole Letters)',
    type: '4.0',
    tiers: [
      { letter: 'A', minPercent: 90, gpaPoints: 4.0 },
      { letter: 'B', minPercent: 80, gpaPoints: 3.0 },
      { letter: 'C', minPercent: 70, gpaPoints: 2.0 },
      { letter: 'D', minPercent: 60, gpaPoints: 1.0 },
      { letter: 'F', minPercent: 0, gpaPoints: 0.0 },
    ],
  },
  {
    id: 'strict-college',
    name: 'Strict University 4.0',
    type: '4.0',
    tiers: [
      { letter: 'A', minPercent: 94, gpaPoints: 4.0 },
      { letter: 'A-', minPercent: 90, gpaPoints: 3.7 },
      { letter: 'B+', minPercent: 87, gpaPoints: 3.3 },
      { letter: 'B', minPercent: 84, gpaPoints: 3.0 },
      { letter: 'B-', minPercent: 80, gpaPoints: 2.7 },
      { letter: 'C+', minPercent: 77, gpaPoints: 2.3 },
      { letter: 'C', minPercent: 74, gpaPoints: 2.0 },
      { letter: 'C-', minPercent: 70, gpaPoints: 1.7 },
      { letter: 'D', minPercent: 65, gpaPoints: 1.0 },
      { letter: 'F', minPercent: 0, gpaPoints: 0.0 },
    ],
  },
];

export function roundTo(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function getActiveScale(settings: AcademicSettings): GradingScaleConfig {
  const all = [...DEFAULT_SCALES, ...settings.customScales];
  return all.find((s) => s.id === settings.activeScaleId) ?? DEFAULT_SCALES[0];
}

export function sortScaleTiers(tiers: GradingScaleTier[]): GradingScaleTier[] {
  return [...tiers].sort((a, b) => b.minPercent - a.minPercent);
}

export function percentageToScaleTier(
  percent: number | null,
  scale: GradingScaleConfig
): GradingScaleTier | null {
  if (percent === null || Number.isNaN(percent)) return null;
  const sorted = sortScaleTiers(scale.tiers);
  for (const tier of sorted) {
    if (percent >= tier.minPercent) {
      return tier;
    }
  }
  return sorted[sorted.length - 1] ?? null;
}

export function letterToScaleTier(
  letter: string,
  scale: GradingScaleConfig
): GradingScaleTier | null {
  const normalized = letter.trim().toUpperCase();
  const exact = scale.tiers.find((t) => t.letter.toUpperCase() === normalized);
  if (exact) return exact;
  // Fall back to base letter (e.g. "A-" or "B+" -> "A" / "B") when switching to a coarser scale.
  const base = normalized.replace(/[+-]+$/, '');
  if (base && base !== normalized) {
    return scale.tiers.find((t) => t.letter.toUpperCase() === base) ?? null;
  }
  return null;
}

export function getWeightingBonus(
  weighting: CourseWeighting,
  settings: Pick<AcademicSettings, 'honorsBonus' | 'apBonus'>
): number {
  if (weighting === 'honors') return settings.honorsBonus;
  if (weighting === 'ap_ib') return settings.apBonus;
  return 0;
}

export function getAssignmentPercentage(assignment: Assignment): number | null {
  if (assignment.status === 'upcoming') return null;
  if (assignment.status === 'missing') return 0;
  if (assignment.score === null || assignment.maxScore <= 0) return null;
  return roundTo((assignment.score / assignment.maxScore) * 100, 2);
}

export function getAssignmentPoints(assignment: Assignment): {
  earned: number;
  max: number;
} | null {
  if (assignment.status === 'upcoming') return null;
  const max = assignment.maxScore > 0 ? assignment.maxScore : 100;
  if (assignment.status === 'missing') {
    return { earned: 0, max };
  }
  if (assignment.score === null) return null;
  return { earned: assignment.score, max };
}

/**
 * Pure core percentage calculation for a subject given a list of graded/missing assignments.
 */
function computeCoreSubjectPercentage(
  subject: Subject,
  gradedAssignments: Assignment[]
): {
  percentage: number | null;
  categoryBreakdown: CategoryBreakdown[];
} {
  const weightMap = new Map<AssignmentCategory, number>();
  for (const cw of subject.categoryWeights) {
    weightMap.set(cw.category, cw.weight);
  }

  // Group assignments by category
  const byCategory = new Map<AssignmentCategory, Assignment[]>();
  for (const a of gradedAssignments) {
    const list = byCategory.get(a.category) ?? [];
    list.push(a);
    byCategory.set(a.category, list);
  }

  // Determine all relevant categories (configured weights > 0 or having assignments)
  const categorySet = new Set<AssignmentCategory>();
  for (const cw of subject.categoryWeights) {
    if (cw.weight > 0) categorySet.add(cw.category);
  }
  for (const a of gradedAssignments) {
    categorySet.add(a.category);
  }

  if (subject.gradingMode === 'total_points') {
    let totalEarned = 0;
    let totalMax = 0;
    const rawStats = new Map<
      AssignmentCategory,
      { earned: number; max: number; completed: number; missing: number }
    >();

    for (const a of gradedAssignments) {
      const pts = getAssignmentPoints(a);
      if (!pts) continue;
      totalEarned += pts.earned;
      totalMax += pts.max;

      const prev = rawStats.get(a.category) ?? {
        earned: 0,
        max: 0,
        completed: 0,
        missing: 0,
      };
      prev.earned += pts.earned;
      prev.max += pts.max;
      if (a.status === 'missing') prev.missing += 1;
      else prev.completed += 1;
      rawStats.set(a.category, prev);
    }

    const overallPct = totalMax > 0 ? roundTo((totalEarned / totalMax) * 100, 2) : null;
    const breakdown: CategoryBreakdown[] = [];

    for (const cat of categorySet) {
      const stat = rawStats.get(cat);
      const avg = stat && stat.max > 0 ? roundTo((stat.earned / stat.max) * 100, 2) : null;
      const effectiveWeight =
        totalMax > 0 && stat ? roundTo((stat.max / totalMax) * 100, 2) : 0;
      const weightedContribution =
        totalMax > 0 && stat ? roundTo((stat.earned / totalMax) * 100, 2) : 0;

      breakdown.push({
        category: cat,
        label: CATEGORY_LABELS[cat],
        configuredWeight: effectiveWeight,
        effectiveWeight,
        earnedPoints: stat?.earned ?? 0,
        maxPoints: stat?.max ?? 0,
        averagePercent: avg,
        weightedContribution,
        completedCount: stat?.completed ?? 0,
        missingCount: stat?.missing ?? 0,
        upcomingCount: 0,
      });
    }

    return { percentage: overallPct, categoryBreakdown: breakdown };
  }

  // Weighted Categories Mode
  // Only categories with at least one graded/missing assignment contribute to active weight
  let activeConfiguredWeightSum = 0;
  const catStats = new Map<
    AssignmentCategory,
    { earned: number; max: number; completed: number; missing: number; avg: number | null }
  >();

  for (const cat of categorySet) {
    const items = byCategory.get(cat) ?? [];
    let earned = 0;
    let max = 0;
    let completed = 0;
    let missing = 0;
    for (const item of items) {
      const pts = getAssignmentPoints(item);
      if (!pts) continue;
      earned += pts.earned;
      max += pts.max;
      if (item.status === 'missing') missing += 1;
      else completed += 1;
    }
    const avg = max > 0 ? (earned / max) * 100 : null;
    catStats.set(cat, { earned, max, completed, missing, avg });

    const configured = weightMap.get(cat) ?? 0;
    if (avg !== null && configured > 0) {
      activeConfiguredWeightSum += configured;
    }
  }

  let overallPct: number | null = null;
  const breakdown: CategoryBreakdown[] = [];

  if (activeConfiguredWeightSum > 0) {
    let weightedSum = 0;
    for (const cat of categorySet) {
      const stat = catStats.get(cat)!;
      const configured = weightMap.get(cat) ?? 0;
      const effectiveWeight =
        stat.avg !== null && configured > 0
          ? (configured / activeConfiguredWeightSum) * 100
          : 0;
      const contribution =
        stat.avg !== null && effectiveWeight > 0
          ? (stat.avg * effectiveWeight) / 100
          : 0;
      weightedSum += contribution;

      breakdown.push({
        category: cat,
        label: CATEGORY_LABELS[cat],
        configuredWeight: roundTo(configured, 2),
        effectiveWeight: roundTo(effectiveWeight, 2),
        earnedPoints: roundTo(stat.earned, 2),
        maxPoints: roundTo(stat.max, 2),
        averagePercent: stat.avg !== null ? roundTo(stat.avg, 2) : null,
        weightedContribution: roundTo(contribution, 2),
        completedCount: stat.completed,
        missingCount: stat.missing,
        upcomingCount: 0,
      });
    }
    overallPct = roundTo(weightedSum, 2);
  } else {
    // Fallback if assignments exist only in 0%-weight categories
    let totalEarned = 0;
    let totalMax = 0;
    for (const cat of categorySet) {
      const stat = catStats.get(cat)!;
      totalEarned += stat.earned;
      totalMax += stat.max;
      breakdown.push({
        category: cat,
        label: CATEGORY_LABELS[cat],
        configuredWeight: roundTo(weightMap.get(cat) ?? 0, 2),
        effectiveWeight: 0,
        earnedPoints: roundTo(stat.earned, 2),
        maxPoints: roundTo(stat.max, 2),
        averagePercent: stat.avg !== null ? roundTo(stat.avg, 2) : null,
        weightedContribution: 0,
        completedCount: stat.completed,
        missingCount: stat.missing,
        upcomingCount: 0,
      });
    }
    overallPct = totalMax > 0 ? roundTo((totalEarned / totalMax) * 100, 2) : null;
  }

  breakdown.sort((a, b) => b.configuredWeight - a.configuredWeight);
  return { percentage: overallPct, categoryBreakdown: breakdown };
}

export function calculateSubjectGrade(
  subject: Subject,
  allAssignments: Assignment[],
  scale: GradingScaleConfig,
  settings: Pick<AcademicSettings, 'honorsBonus' | 'apBonus'>
): SubjectAnalytics {
  const subjectAssignments = allAssignments.filter((a) => a.subjectId === subject.id);

  // Sort chronologically for history and impact tracking
  const sortedAll = [...subjectAssignments].sort((a, b) => {
    const cmp = a.date.localeCompare(b.date);
    if (cmp !== 0) return cmp;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const gradedAssignments = sortedAll.filter((a) => a.status !== 'upcoming');
  const upcomingAssignments = sortedAll.filter((a) => a.status === 'upcoming');

  const { percentage: currentPercentage, categoryBreakdown } =
    computeCoreSubjectPercentage(subject, gradedAssignments);

  // Attach upcoming counts to category breakdown
  const upcomingByCat = new Map<AssignmentCategory, number>();
  for (const u of upcomingAssignments) {
    upcomingByCat.set(u.category, (upcomingByCat.get(u.category) ?? 0) + 1);
  }
  for (const cb of categoryBreakdown) {
    cb.upcomingCount = upcomingByCat.get(cb.category) ?? 0;
  }

  // Chronological grade history & per-assignment impact delta
  const gradeHistory: AssignmentHistoryPoint[] = [];
  let prevGrade: number | null = null;
  const runningList: Assignment[] = [];

  for (const a of gradedAssignments) {
    runningList.push(a);
    const step = computeCoreSubjectPercentage(subject, runningList);
    const afterGrade = step.percentage ?? 0;
    const scorePct = getAssignmentPercentage(a) ?? 0;
    const impactDelta =
      prevGrade === null ? 0 : roundTo(afterGrade - prevGrade, 2);

    gradeHistory.push({
      assignmentId: a.id,
      title: a.title,
      category: a.category,
      date: a.date,
      status: a.status,
      scorePercent: roundTo(scorePct, 2),
      score: a.score,
      maxScore: a.maxScore,
      cumulativeGradeBefore: prevGrade,
      cumulativeGradeAfter: afterGrade,
      impactDelta,
    });
    prevGrade = afterGrade;
  }

  // Score statistics
  const scores = gradedAssignments
    .map((a) => getAssignmentPercentage(a))
    .filter((s): s is number => s !== null);

  const averageAssignmentScore =
    scores.length > 0
      ? roundTo(scores.reduce((acc, s) => acc + s, 0) / scores.length, 2)
      : null;
  const highestScore = scores.length > 0 ? roundTo(Math.max(...scores), 2) : null;
  const lowestScore = scores.length > 0 ? roundTo(Math.min(...scores), 2) : null;

  const completedCount = gradedAssignments.filter((a) => a.status === 'completed').length;
  const missingCount = gradedAssignments.filter((a) => a.status === 'missing').length;
  const upcomingCount = upcomingAssignments.length;

  // Trend analysis: compare current grade to grade 3 assignments ago (or earlier half)
  let trend: GradeTrendDirection = 'stable';
  let trendDelta = 0;
  if (gradeHistory.length >= 2) {
    const lookbackIdx = Math.max(0, gradeHistory.length - Math.min(4, gradeHistory.length));
    const baseline = gradeHistory[lookbackIdx].cumulativeGradeAfter;
    const latest = gradeHistory[gradeHistory.length - 1].cumulativeGradeAfter;
    trendDelta = roundTo(latest - baseline, 2);
    if (trendDelta >= 0.75) trend = 'improving';
    else if (trendDelta <= -0.75) trend = 'declining';
    else trend = 'stable';
  }

  const tier = percentageToScaleTier(currentPercentage, scale);
  const letterGrade = tier ? tier.letter : '—';
  const unweightedGpa = tier ? tier.gpaPoints : null;
  const bonus = getWeightingBonus(subject.weighting, settings);
  const weightedGpa =
    unweightedGpa !== null ? roundTo(unweightedGpa + (unweightedGpa > 0 ? bonus : 0), 2) : null;

  const activeCategories = categoryBreakdown.filter((c) => c.averagePercent !== null);
  const strongestCategory =
    activeCategories.length > 0
      ? [...activeCategories].sort(
          (a, b) => (b.averagePercent ?? 0) - (a.averagePercent ?? 0)
        )[0]
      : null;
  const weakestCategory =
    activeCategories.length > 0
      ? [...activeCategories].sort(
          (a, b) => (a.averagePercent ?? 0) - (b.averagePercent ?? 0)
        )[0]
      : null;

  const attentionReasons: string[] = [];
  if (currentPercentage !== null && currentPercentage < 80) {
    attentionReasons.push(`Grade is ${currentPercentage.toFixed(1)}% (below 80%)`);
  } else if (
    currentPercentage !== null &&
    subject.targetGrade > 0 &&
    currentPercentage < subject.targetGrade - 3
  ) {
    attentionReasons.push(
      `${roundTo(subject.targetGrade - currentPercentage, 1)}% below target (${subject.targetGrade}%)`
    );
  }
  if (missingCount > 0) {
    attentionReasons.push(
      `${missingCount} missing assignment${missingCount > 1 ? 's' : ''}`
    );
  }
  if (trend === 'declining' && trendDelta <= -2) {
    attentionReasons.push(`Dropped ${Math.abs(trendDelta).toFixed(1)}% recently`);
  }

  return {
    subject,
    currentPercentage,
    letterGrade,
    unweightedGpa,
    weightedGpa,
    trend,
    trendDelta,
    averageAssignmentScore,
    highestScore,
    lowestScore,
    completedCount,
    missingCount,
    upcomingCount,
    totalGradedCount: gradedAssignments.length,
    categoryBreakdown,
    gradeHistory,
    strongestCategory,
    weakestCategory,
    needsAttention: attentionReasons.length > 0,
    attentionReasons,
  };
}

function getWeekStartKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const day = dt.getUTCDay();
  const diff = dt.getUTCDate() - day + (day === 0 ? -6 : 1);
  dt.setUTCDate(diff);
  return dt.toISOString().slice(0, 10);
}

function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
}

function computeSnapshotGpa(
  subjects: Subject[],
  assignmentsUpToDate: Assignment[],
  scale: GradingScaleConfig,
  settings: Pick<AcademicSettings, 'honorsBonus' | 'apBonus'>
): { unweightedGpa: number; weightedGpa: number; averagePercent: number } {
  let totalCredits = 0;
  let unweightedSum = 0;
  let weightedSum = 0;
  let pctCreditSum = 0;

  for (const subj of subjects) {
    const analytics = calculateSubjectGrade(subj, assignmentsUpToDate, scale, settings);
    if (analytics.currentPercentage === null || analytics.unweightedGpa === null) continue;
    const credits = subj.credits > 0 ? subj.credits : 1;
    totalCredits += credits;
    unweightedSum += analytics.unweightedGpa * credits;
    weightedSum += (analytics.weightedGpa ?? analytics.unweightedGpa) * credits;
    pctCreditSum += analytics.currentPercentage * credits;
  }

  if (totalCredits === 0) {
    return { unweightedGpa: 0, weightedGpa: 0, averagePercent: 0 };
  }

  return {
    unweightedGpa: roundTo(unweightedSum / totalCredits, 2),
    weightedGpa: roundTo(weightedSum / totalCredits, 2),
    averagePercent: roundTo(pctCreditSum / totalCredits, 2),
  };
}

export function calculateOverallStats(
  subjects: Subject[],
  assignments: Assignment[],
  settings: AcademicSettings
): OverallAnalytics {
  const scale = getActiveScale(settings);
  const subjectAnalytics = subjects.map((s) =>
    calculateSubjectGrade(s, assignments, scale, settings)
  );

  const gradedSubjects = subjectAnalytics.filter(
    (sa) => sa.currentPercentage !== null && sa.unweightedGpa !== null
  );

  let totalCredits = 0;
  let unweightedSum = 0;
  let weightedSum = 0;
  let avgPctSum = 0;

  for (const sa of gradedSubjects) {
    const credits = sa.subject.credits > 0 ? sa.subject.credits : 1;
    totalCredits += credits;
    unweightedSum += (sa.unweightedGpa ?? 0) * credits;
    weightedSum += (sa.weightedGpa ?? 0) * credits;
    avgPctSum += (sa.currentPercentage ?? 0) * credits;
  }

  const unweightedGpa = totalCredits > 0 ? roundTo(unweightedSum / totalCredits, 2) : 0;
  const weightedGpa = totalCredits > 0 ? roundTo(weightedSum / totalCredits, 2) : 0;
  const overallAveragePercentage =
    totalCredits > 0 ? roundTo(avgPctSum / totalCredits, 2) : 0;
  const overallTier =
    totalCredits > 0 ? percentageToScaleTier(overallAveragePercentage, scale) : null;
  const overallLetterGrade = overallTier ? overallTier.letter : '—';

  const completedAssignments = assignments.filter((a) => a.status === 'completed').length;
  const missingAssignments = assignments.filter((a) => a.status === 'missing').length;
  const upcomingAssignments = assignments.filter((a) => a.status === 'upcoming').length;
  const totalAssignments = assignments.length;
  const completionRate =
    totalAssignments > 0
      ? roundTo((completedAssignments / totalAssignments) * 100, 1)
      : 0;

  // Chronological GPA time series (weekly and monthly)
  const gradedAll = assignments
    .filter((a) => a.status !== 'upcoming')
    .sort((a, b) => a.date.localeCompare(b.date));

  const weeklyBuckets = new Map<string, Assignment[]>();
  const monthlyBuckets = new Map<string, Assignment[]>();

  for (const a of gradedAll) {
    const wk = getWeekStartKey(a.date);
    if (!weeklyBuckets.has(wk)) weeklyBuckets.set(wk, []);
    weeklyBuckets.get(wk)!.push(a);

    const mo = getMonthKey(a.date);
    if (!monthlyBuckets.has(mo)) monthlyBuckets.set(mo, []);
    monthlyBuckets.get(mo)!.push(a);
  }

  const weeklyGpaHistory: GpaTimePoint[] = [];
  const sortedWeeks = [...weeklyBuckets.keys()].sort();
  let cumulativeAssignments: Assignment[] = [];
  for (const wk of sortedWeeks) {
    cumulativeAssignments = cumulativeAssignments.concat(weeklyBuckets.get(wk)!);
    const snap = computeSnapshotGpa(subjects, cumulativeAssignments, scale, settings);
    weeklyGpaHistory.push({
      label: formatShortDate(wk),
      date: wk,
      unweightedGpa: snap.unweightedGpa,
      weightedGpa: snap.weightedGpa,
      averagePercent: snap.averagePercent,
      assignmentsCount: cumulativeAssignments.length,
    });
  }

  const monthlyGpaHistory: GpaTimePoint[] = [];
  const sortedMonths = [...monthlyBuckets.keys()].sort();
  cumulativeAssignments = [];
  for (const mo of sortedMonths) {
    cumulativeAssignments = cumulativeAssignments.concat(monthlyBuckets.get(mo)!);
    const snap = computeSnapshotGpa(subjects, cumulativeAssignments, scale, settings);
    monthlyGpaHistory.push({
      label: formatMonthLabel(mo),
      date: mo,
      unweightedGpa: snap.unweightedGpa,
      weightedGpa: snap.weightedGpa,
      averagePercent: snap.averagePercent,
      assignmentsCount: cumulativeAssignments.length,
    });
  }

  // Overall GPA trend
  let gpaTrend: GradeTrendDirection = 'stable';
  let gpaTrendDelta = 0;
  let averageTrendDelta = 0;
  if (weeklyGpaHistory.length >= 2) {
    const prevIdx = Math.max(0, weeklyGpaHistory.length - Math.min(3, weeklyGpaHistory.length));
    const prev = weeklyGpaHistory[prevIdx];
    const curr = weeklyGpaHistory[weeklyGpaHistory.length - 1];
    gpaTrendDelta = roundTo(curr.unweightedGpa - prev.unweightedGpa, 2);
    averageTrendDelta = roundTo(curr.averagePercent - prev.averagePercent, 2);
    if (gpaTrendDelta >= 0.04 || averageTrendDelta >= 0.75) gpaTrend = 'improving';
    else if (gpaTrendDelta <= -0.04 || averageTrendDelta <= -0.75) gpaTrend = 'declining';
  }

  // Global Category Performance (weighted by subject credits & effective category share)
  const globalCatMap = new Map<
    AssignmentCategory,
    { weightedScoreSum: number; scoreWeightSum: number; count: number; missing: number; weightSum: number }
  >();

  for (const sa of subjectAnalytics) {
    const credits = sa.subject.credits > 0 ? sa.subject.credits : 1;
    for (const cb of sa.categoryBreakdown) {
      if (cb.completedCount + cb.missingCount === 0 && cb.configuredWeight === 0) continue;
      const prev = globalCatMap.get(cb.category) ?? {
        weightedScoreSum: 0,
        scoreWeightSum: 0,
        count: 0,
        missing: 0,
        weightSum: 0,
      };
      const share = cb.effectiveWeight * credits;
      if (cb.averagePercent !== null) {
        const scoreWeight = share > 0 ? share : credits;
        prev.weightedScoreSum += cb.averagePercent * scoreWeight;
        prev.scoreWeightSum += scoreWeight;
        prev.count += cb.completedCount + cb.missingCount;
      }
      prev.missing += cb.missingCount;
      prev.weightSum += share;
      globalCatMap.set(cb.category, prev);
    }
  }

  const totalEffectiveWeightSum = [...globalCatMap.values()].reduce(
    (sum, v) => sum + v.weightSum,
    0
  );

  const categoryPerformance: GlobalCategoryPerformance[] = [];
  for (const [cat, val] of globalCatMap.entries()) {
    if (val.count === 0) continue;
    categoryPerformance.push({
      category: cat,
      label: CATEGORY_LABELS[cat],
      averagePercent: roundTo(
        val.scoreWeightSum > 0 ? val.weightedScoreSum / val.scoreWeightSum : 0,
        1
      ),
      assignmentsCount: val.count,
      missingCount: val.missing,
      totalWeightShare:
        totalEffectiveWeightSum > 0
          ? roundTo((val.weightSum / totalEffectiveWeightSum) * 100, 1)
          : 0,
    });
  }
  categoryPerformance.sort((a, b) => b.totalWeightShare - a.totalWeightShare);

  const attentionSubjects = subjectAnalytics
    .filter((s) => s.needsAttention)
    .sort((a, b) => (a.currentPercentage ?? 100) - (b.currentPercentage ?? 100));

  const topSubjects = [...gradedSubjects]
    .sort((a, b) => (b.currentPercentage ?? 0) - (a.currentPercentage ?? 0))
    .slice(0, 3);

  const improvingSubjects = subjectAnalytics
    .filter((s) => s.trend === 'improving')
    .sort((a, b) => b.trendDelta - a.trendDelta);

  const decliningSubjects = subjectAnalytics
    .filter((s) => s.trend === 'declining')
    .sort((a, b) => a.trendDelta - b.trendDelta);

  // Academic Timeline
  const subjectMap = new Map(subjects.map((s) => [s.id, s]));
  const timeline: TimelineEvent[] = [];

  for (const sa of subjectAnalytics) {
    for (const h of sa.gradeHistory) {
      let type: TimelineEvent['type'] = 'regular';
      if (h.status === 'missing') type = 'missing';
      else if (h.impactDelta >= 1.0) type = 'milestone_up';
      else if (h.impactDelta <= -1.0) type = 'milestone_down';

      timeline.push({
        id: h.assignmentId,
        date: h.date,
        subjectId: sa.subject.id,
        subjectName: sa.subject.name,
        subjectColor: sa.subject.color,
        title: h.title,
        category: h.category,
        scorePercent: h.scorePercent,
        impactDelta: h.impactDelta,
        status: h.status,
        type,
      });
    }
  }

  for (const a of assignments.filter((x) => x.status === 'upcoming')) {
    const subj = subjectMap.get(a.subjectId);
    if (!subj) continue;
    timeline.push({
      id: a.id,
      date: a.date,
      subjectId: subj.id,
      subjectName: subj.name,
      subjectColor: subj.color,
      title: a.title,
      category: a.category,
      scorePercent: null,
      impactDelta: 0,
      status: 'upcoming',
      type: 'upcoming',
    });
  }

  timeline.sort((a, b) => b.date.localeCompare(a.date));

  // Generate Deterministic Data-Driven Insights
  const insights: AcademicInsight[] = [];

  if (missingAssignments > 0) {
    const firstMissing = subjectAnalytics.find((s) => s.missingCount > 0);
    insights.push({
      id: 'insight-missing',
      type: 'danger',
      title: `${missingAssignments} Missing Assignment${missingAssignments > 1 ? 's' : ''} Hurting Your GPA`,
      description: firstMissing
        ? `${firstMissing.subject.name} has ${firstMissing.missingCount} missing item${firstMissing.missingCount > 1 ? 's' : ''} currently scored at 0%. Completing or turning in missing work gives the fastest grade recovery.`
        : 'Missing assignments count as 0% and pull down category averages sharply.',
      subjectId: firstMissing?.subject.id,
    });
  }

  if (decliningSubjects.length > 0) {
    const worst = decliningSubjects[0];
    insights.push({
      id: 'insight-declining',
      type: 'warning',
      title: `${worst.subject.name} Trending Down (${worst.trendDelta.toFixed(1)}%)`,
      description: worst.weakestCategory
        ? `Recent ${worst.weakestCategory.label.toLowerCase()} scores (${worst.weakestCategory.averagePercent?.toFixed(1)}%) are pulling down your ${worst.subject.name} average (${worst.currentPercentage?.toFixed(1)}%).`
        : `${worst.subject.name} declined by ${Math.abs(worst.trendDelta).toFixed(1)}% over recent graded work.`,
      subjectId: worst.subject.id,
    });
  }

  if (improvingSubjects.length > 0) {
    const bestTrend = improvingSubjects[0];
    insights.push({
      id: 'insight-improving',
      type: 'positive',
      title: `Strong Momentum in ${bestTrend.subject.name} (+${bestTrend.trendDelta.toFixed(1)}%)`,
      description: `Your recent assignments raised ${bestTrend.subject.name} to ${bestTrend.currentPercentage?.toFixed(1)}% (${bestTrend.letterGrade}). Keep this pace on upcoming assessments.`,
      subjectId: bestTrend.subject.id,
    });
  }

  if (categoryPerformance.length >= 2) {
    const sortedByScore = [...categoryPerformance].sort(
      (a, b) => a.averagePercent - b.averagePercent
    );
    const weakestGlobal = sortedByScore[0];
    const highestWeight = categoryPerformance[0];
    if (weakestGlobal.averagePercent < 85) {
      insights.push({
        id: 'insight-category',
        type: 'info',
        title: `${weakestGlobal.label} Is Your Lowest Category (${weakestGlobal.averagePercent}%)`,
        description: `Across all subjects, ${highestWeight.label} carries the largest grade share (${highestWeight.totalWeightShare}%), while ${weakestGlobal.label} averages ${weakestGlobal.averagePercent}%.`,
      });
    }
  }

  if (insights.length === 0 && gradedSubjects.length > 0) {
    insights.push({
      id: 'insight-steady',
      type: 'positive',
      title: 'Consistent Academic Standing',
      description: `You are maintaining a ${unweightedGpa.toFixed(2)} unweighted GPA (${weightedGpa.toFixed(2)} weighted) across ${gradedSubjects.length} active subjects with zero missing assignments.`,
    });
  }

  return {
    unweightedGpa,
    weightedGpa,
    overallAveragePercentage,
    overallLetterGrade,
    totalSubjects: subjects.length,
    gradedSubjectsCount: gradedSubjects.length,
    totalAssignments,
    completedAssignments,
    missingAssignments,
    upcomingAssignments,
    completionRate,
    gpaTrend,
    gpaTrendDelta,
    averageTrendDelta,
    subjectAnalytics,
    attentionSubjects,
    topSubjects,
    improvingSubjects,
    decliningSubjects,
    weeklyGpaHistory,
    monthlyGpaHistory,
    categoryPerformance,
    insights,
    timeline,
  };
}

/**
 * Simulates adding one or more hypothetical assignments to a subject.
 */
export function simulateHypotheticalAssignments(
  subject: Subject,
  existingAssignments: Assignment[],
  hypotheticals: HypotheticalAssignmentInput[],
  scale: GradingScaleConfig,
  settings: Pick<AcademicSettings, 'honorsBonus' | 'apBonus'>
): SimulationResult {
  const baseAnalytics = calculateSubjectGrade(subject, existingAssignments, scale, settings);
  const currentGrade = baseAnalytics.currentPercentage ?? 0;
  const currentGpa = baseAnalytics.unweightedGpa ?? 0;

  const syntheticAssignments: Assignment[] = hypotheticals.map((h, idx) => ({
    id: `sim-${idx}`,
    subjectId: subject.id,
    title: h.title || `Hypothetical ${CATEGORY_LABELS[h.category]}`,
    category: h.category,
    score: (h.scorePercent / 100) * (h.maxScore > 0 ? h.maxScore : 100),
    maxScore: h.maxScore > 0 ? h.maxScore : 100,
    gradingType: 'points',
    date: '2099-12-31',
    status: 'completed',
    createdAt: '2099-12-31',
    updatedAt: '2099-12-31',
  }));

  const projectedAnalytics = calculateSubjectGrade(
    subject,
    [...existingAssignments, ...syntheticAssignments],
    scale,
    settings
  );

  const projectedGrade = projectedAnalytics.currentPercentage ?? 0;
  const projectedGpa = projectedAnalytics.unweightedGpa ?? 0;
  const delta = roundTo(projectedGrade - currentGrade, 2);

  let direction: GradeTrendDirection = 'stable';
  if (delta > 0.05) direction = 'improving';
  else if (delta < -0.05) direction = 'declining';

  const primaryCat = hypotheticals[0]?.category;
  const categoryBefore = primaryCat
    ? baseAnalytics.categoryBreakdown.find((c) => c.category === primaryCat)?.averagePercent ?? null
    : null;
  const categoryAfter = primaryCat
    ? projectedAnalytics.categoryBreakdown.find((c) => c.category === primaryCat)?.averagePercent ??
      null
    : null;

  return {
    currentGrade,
    projectedGrade,
    delta,
    direction,
    currentLetter: baseAnalytics.letterGrade,
    projectedLetter: projectedAnalytics.letterGrade,
    currentGpa,
    projectedGpa,
    categoryBefore,
    categoryAfter,
  };
}

/**
 * Calculates the exact score needed on the next assignment in `category`
 * (with assumed weight/points `upcomingMaxScore`) to achieve `targetPercentage`.
 */
export function calculateTargetGradeRequirement(
  subject: Subject,
  existingAssignments: Assignment[],
  targetPercentage: number,
  category: AssignmentCategory,
  scale: GradingScaleConfig,
  settings: Pick<AcademicSettings, 'honorsBonus' | 'apBonus'>,
  upcomingMaxScore = 100
): TargetGradeResult {
  const baseAnalytics = calculateSubjectGrade(subject, existingAssignments, scale, settings);
  const currentPercentage = baseAnalytics.currentPercentage;
  const safeMax = upcomingMaxScore > 0 ? upcomingMaxScore : 100;

  // Evaluate min (0%) and max (100%) possible grades with this upcoming assignment
  const atZero = simulateHypotheticalAssignments(
    subject,
    existingAssignments,
    [{ title: 'Target Check 0%', category, scorePercent: 0, maxScore: safeMax }],
    scale,
    settings
  ).projectedGrade;

  const atHundred = simulateHypotheticalAssignments(
    subject,
    existingAssignments,
    [{ title: 'Target Check 100%', category, scorePercent: 100, maxScore: safeMax }],
    scale,
    settings
  ).projectedGrade;

  // Check if category has 0% weight in weighted_categories mode
  if (subject.gradingMode === 'weighted_categories') {
    const catCfg = subject.categoryWeights.find((w) => w.category === category);
    if (!catCfg || catCfg.weight <= 0) {
      return {
        targetPercentage,
        currentPercentage,
        category,
        requiredScorePercent: null,
        status: 'no_weight',
        maxPossibleGrade: atHundred,
        minPossibleGrade: atZero,
        explanation: `${CATEGORY_LABELS[category]} currently has 0% weight in ${subject.name}'s grading structure, so an assignment in this category won't change your grade. Choose a weighted category or adjust category weights in Subject Settings.`,
      };
    }
  }

  // Because projectedGrade is strictly linear in scorePercent S in [0, 100]:
  // G(S) = G(0) + (G(100) - G(0)) * (S / 100)
  const span = atHundred - atZero;
  if (Math.abs(span) < 0.0001) {
    return {
      targetPercentage,
      currentPercentage,
      category,
      requiredScorePercent: null,
      status: 'no_weight',
      maxPossibleGrade: atHundred,
      minPossibleGrade: atZero,
      explanation: `An assignment in ${CATEGORY_LABELS[category]} does not affect the calculated percentage under the current configuration.`,
    };
  }

  const requiredScore = roundTo(((targetPercentage - atZero) / span) * 100, 2);

  if (requiredScore <= 0) {
    return {
      targetPercentage,
      currentPercentage,
      category,
      requiredScorePercent: 0,
      status: 'already_achieved',
      maxPossibleGrade: atHundred,
      minPossibleGrade: atZero,
      explanation: `Even scoring 0% on your next ${CATEGORY_LABELS[category]} (${safeMax} pts) leaves your grade at ${atZero.toFixed(1)}%, which already meets your ${targetPercentage}% goal.`,
    };
  }

  if (requiredScore > 100) {
    return {
      targetPercentage,
      currentPercentage,
      category,
      requiredScorePercent: requiredScore,
      status: 'impossible',
      maxPossibleGrade: atHundred,
      minPossibleGrade: atZero,
      explanation: `Reaching ${targetPercentage}% on a single ${safeMax}-point ${CATEGORY_LABELS[category]} assignment would mathematically require ${requiredScore.toFixed(1)}% (over 100%). Scoring 100% brings your grade to ${atHundred.toFixed(1)}%. You will need multiple high-scoring assignments, extra credit, or a higher-point assessment to reach ${targetPercentage}%.`,
    };
  }

  return {
    targetPercentage,
    currentPercentage,
    category,
    requiredScorePercent: requiredScore,
    status: 'achievable',
    maxPossibleGrade: atHundred,
    minPossibleGrade: atZero,
    explanation: `You need at least ${requiredScore.toFixed(1)}% (${roundTo((requiredScore / 100) * safeMax, 1)} / ${safeMax} pts) on your next ${CATEGORY_LABELS[category]} assignment to reach ${targetPercentage}%.`,
  };
}

/**
 * Smart GPA Calculator calculation across arbitrary courses.
 */
export function calculateSmartGpa(
  courses: GpaCalculatorCourse[],
  scale: GradingScaleConfig,
  settings: Pick<AcademicSettings, 'honorsBonus' | 'apBonus'>
): {
  unweightedGpa: number;
  weightedGpa: number;
  overallPercentage: number;
  letterEquivalent: string;
  totalCredits: number;
  courseBreakdown: Array<{
    courseId: string;
    name: string;
    credits: number;
    percentage: number | null;
    letter: string;
    unweightedGpa: number;
    weightedGpa: number;
  }>;
} {
  let totalCredits = 0;
  let unweightedSum = 0;
  let weightedSum = 0;
  let pctSum = 0;
  let pctCredits = 0;

  const courseBreakdown = courses.map((c) => {
    const credits = c.credits > 0 ? c.credits : 0;
    let resolvedGpa = 0;
    let resolvedPct: number | null = null;
    let resolvedLetter = '—';

    if (c.inputMode === 'percentage') {
      resolvedPct = Math.max(0, Math.min(100, c.percentageValue));
      const tier = percentageToScaleTier(resolvedPct, scale);
      resolvedGpa = tier?.gpaPoints ?? 0;
      resolvedLetter = tier?.letter ?? '—';
    } else if (c.inputMode === 'letter') {
      const tier = letterToScaleTier(c.letterValue, scale);
      resolvedGpa = tier?.gpaPoints ?? 0;
      resolvedPct = tier?.minPercent ?? null;
      resolvedLetter = tier?.letter ?? c.letterValue;
    } else {
      resolvedGpa = Math.max(0, Math.min(5, c.gpaValue));
      // Find closest tier by gpaPoints
      const sorted = [...scale.tiers].sort(
        (a, b) => Math.abs(a.gpaPoints - resolvedGpa) - Math.abs(b.gpaPoints - resolvedGpa)
      );
      const closest = sorted[0];
      resolvedLetter = closest?.letter ?? '—';
      resolvedPct = closest?.minPercent ?? null;
    }

    const bonus = resolvedGpa > 0 ? getWeightingBonus(c.weighting, settings) : 0;
    const weightedCourseGpa = roundTo(resolvedGpa + bonus, 2);

    if (credits > 0) {
      totalCredits += credits;
      unweightedSum += resolvedGpa * credits;
      weightedSum += weightedCourseGpa * credits;
      if (resolvedPct !== null) {
        pctSum += resolvedPct * credits;
        pctCredits += credits;
      }
    }

    return {
      courseId: c.id,
      name: c.name,
      credits,
      percentage: resolvedPct !== null ? roundTo(resolvedPct, 1) : null,
      letter: resolvedLetter,
      unweightedGpa: roundTo(resolvedGpa, 2),
      weightedGpa: weightedCourseGpa,
    };
  });

  const unweightedGpa = totalCredits > 0 ? roundTo(unweightedSum / totalCredits, 2) : 0;
  const weightedGpa = totalCredits > 0 ? roundTo(weightedSum / totalCredits, 2) : 0;
  const overallPercentage = pctCredits > 0 ? roundTo(pctSum / pctCredits, 2) : 0;
  const letterEquivalent =
    pctCredits > 0
      ? (percentageToScaleTier(overallPercentage, scale)?.letter ?? '—')
      : '—';

  return {
    unweightedGpa,
    weightedGpa,
    overallPercentage,
    letterEquivalent,
    totalCredits: roundTo(totalCredits, 1),
    courseBreakdown,
  };
}

