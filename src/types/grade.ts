export type AssignmentCategory =
  | 'homework'
  | 'tests'
  | 'quizzes'
  | 'projects'
  | 'exams'
  | 'classwork'
  | 'participation'
  | 'labs'
  | 'other';

export type CourseWeighting = 'regular' | 'honors' | 'ap_ib';

export type GradingMode = 'weighted_categories' | 'total_points';

export type AssignmentStatus = 'completed' | 'missing' | 'upcoming';

export type AssignmentGradingType = 'percentage' | 'points';

export interface CategoryWeight {
  category: AssignmentCategory;
  weight: number; // 0 to 100
}

export interface Subject {
  id: string;
  name: string;
  code?: string;
  teacher?: string;
  color: string;
  credits: number;
  weighting: CourseWeighting;
  gradingMode: GradingMode;
  categoryWeights: CategoryWeight[];
  targetGrade: number;
  createdAt: string;
  updatedAt: string;
}

export interface Assignment {
  id: string;
  subjectId: string;
  title: string;
  category: AssignmentCategory;
  score: number | null; // null when upcoming or missing
  maxScore: number; // 100 for percentage, or custom points
  gradingType: AssignmentGradingType;
  date: string; // YYYY-MM-DD
  status: AssignmentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GradingScaleTier {
  letter: string;
  minPercent: number;
  gpaPoints: number;
}

export interface GradingScaleConfig {
  id: string;
  name: string;
  type: '4.0' | 'percentage' | 'custom';
  tiers: GradingScaleTier[];
}

export interface GpaCalculatorCourse {
  id: string;
  name: string;
  credits: number;
  weighting: CourseWeighting;
  inputMode: 'percentage' | 'letter' | 'gpa';
  percentageValue: number;
  letterValue: string;
  gpaValue: number;
}

export interface AcademicSettings {
  studentName: string;
  studentEmail: string;
  schoolName: string;
  gradeLevel: string;
  academicYear: string;
  academicPeriod: string;
  activeScaleId: string;
  customScales: GradingScaleConfig[];
  honorsBonus: number;
  apBonus: number;
  theme: 'light' | 'dark';
  notificationsEnabled: boolean;
  targetGpa: number;
  aiEndpointUrl?: string;
}

export interface GradePilotData {
  version: number;
  settings: AcademicSettings;
  subjects: Subject[];
  assignments: Assignment[];
  gpaCourses: GpaCalculatorCourse[];
  semesterArchives: SemesterArchive[];
  entryDraft?: GradeEntryDraft;
}

// Keep unfinished inputs as entered, including blanks and values awaiting correction.
export interface BulkRow extends Pick<Assignment, 'subjectId' | 'title' | 'category' | 'status' | 'gradingType' | 'date'> {
  rowId: string;
  score: string;
  maxScore: string;
}

export interface GradeEntryDraft {
  defaultSubjectId: string;
  rows: BulkRow[];
}

export interface SemesterArchive {
  id: string;
  name: string;
  archivedAt: string;
  subjectCount: number;
  assignmentCount: number;
  unweightedGpa: number;
  weightedGpa: number;
  overallAverage: number;
  subjects: Subject[];
  assignments: Assignment[];
  gpaCourses: GpaCalculatorCourse[];
  entryDraft?: GradeEntryDraft;
}

// --- Analytics & Engine Output Types ---

export interface CategoryBreakdown {
  category: AssignmentCategory;
  label: string;
  configuredWeight: number;
  effectiveWeight: number;
  earnedPoints: number;
  maxPoints: number;
  averagePercent: number | null;
  weightedContribution: number; // points contributed toward current overall %
  completedCount: number;
  missingCount: number;
  upcomingCount: number;
}

export interface AssignmentHistoryPoint {
  assignmentId: string;
  title: string;
  category: AssignmentCategory;
  date: string;
  status: AssignmentStatus;
  scorePercent: number;
  score: number | null;
  maxScore: number;
  cumulativeGradeBefore: number | null;
  cumulativeGradeAfter: number;
  impactDelta: number; // percentage point change caused by this assignment
}

export type GradeTrendDirection = 'improving' | 'declining' | 'stable';

export interface SubjectAnalytics {
  subject: Subject;
  currentPercentage: number | null;
  letterGrade: string;
  unweightedGpa: number | null;
  weightedGpa: number | null;
  trend: GradeTrendDirection;
  trendDelta: number; // recent change in percentage points
  averageAssignmentScore: number | null;
  highestScore: number | null;
  lowestScore: number | null;
  completedCount: number;
  missingCount: number;
  upcomingCount: number;
  totalGradedCount: number;
  categoryBreakdown: CategoryBreakdown[];
  gradeHistory: AssignmentHistoryPoint[];
  strongestCategory: CategoryBreakdown | null;
  weakestCategory: CategoryBreakdown | null;
  needsAttention: boolean;
  attentionReasons: string[];
}

export interface GpaTimePoint {
  label: string;
  date: string;
  unweightedGpa: number;
  weightedGpa: number;
  averagePercent: number;
  assignmentsCount: number;
}

export interface GlobalCategoryPerformance {
  category: AssignmentCategory;
  label: string;
  averagePercent: number;
  assignmentsCount: number;
  missingCount: number;
  totalWeightShare: number;
}

export interface AcademicInsight {
  id: string;
  type: 'positive' | 'warning' | 'danger' | 'info';
  title: string;
  description: string;
  subjectId?: string;
}

export interface TimelineEvent {
  id: string;
  date: string;
  subjectId: string;
  subjectName: string;
  subjectColor: string;
  title: string;
  category: AssignmentCategory;
  scorePercent: number | null;
  impactDelta: number;
  status: AssignmentStatus;
  type: 'milestone_up' | 'milestone_down' | 'missing' | 'upcoming' | 'regular';
}

export interface OverallAnalytics {
  unweightedGpa: number;
  weightedGpa: number;
  overallAveragePercentage: number;
  overallLetterGrade: string;
  totalSubjects: number;
  gradedSubjectsCount: number;
  totalAssignments: number;
  completedAssignments: number;
  missingAssignments: number;
  upcomingAssignments: number;
  completionRate: number;
  gpaTrend: GradeTrendDirection;
  gpaTrendDelta: number;
  averageTrendDelta: number;
  subjectAnalytics: SubjectAnalytics[];
  attentionSubjects: SubjectAnalytics[];
  topSubjects: SubjectAnalytics[];
  improvingSubjects: SubjectAnalytics[];
  decliningSubjects: SubjectAnalytics[];
  weeklyGpaHistory: GpaTimePoint[];
  monthlyGpaHistory: GpaTimePoint[];
  categoryPerformance: GlobalCategoryPerformance[];
  insights: AcademicInsight[];
  timeline: TimelineEvent[];
}

export interface HypotheticalAssignmentInput {
  title: string;
  category: AssignmentCategory;
  scorePercent: number; // 0..100
  maxScore: number; // points equivalent inside category or total points
}

export interface SimulationResult {
  currentGrade: number;
  projectedGrade: number;
  delta: number;
  direction: GradeTrendDirection;
  currentLetter: string;
  projectedLetter: string;
  currentGpa: number;
  projectedGpa: number;
  categoryBefore: number | null;
  categoryAfter: number | null;
}

export interface TargetGradeResult {
  targetPercentage: number;
  currentPercentage: number | null;
  category: AssignmentCategory;
  requiredScorePercent: number | null;
  status: 'already_achieved' | 'achievable' | 'impossible' | 'no_weight';
  maxPossibleGrade: number;
  minPossibleGrade: number;
  explanation: string;
}

