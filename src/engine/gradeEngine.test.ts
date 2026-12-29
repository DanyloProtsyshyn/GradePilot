import { describe, expect, it } from 'vitest';
import {
  calculateOverallStats,
  calculateSmartGpa,
  calculateSubjectGrade,
  calculateTargetGradeRequirement,
  DEFAULT_SCALES,
  simulateHypotheticalAssignments,
} from './gradeEngine';
import {
  AcademicSettings,
  Assignment,
  GpaCalculatorCourse,
  Subject,
} from '../types/grade';

const baseSettings: AcademicSettings = {
  studentName: 'Test Student',
  studentEmail: 'test@example.com',
  schoolName: 'Test High',
  gradeLevel: '11th Grade',
  academicYear: '2026-2027',
  academicPeriod: 'Fall Semester',
  activeScaleId: 'us-plus-minus',
  customScales: [],
  honorsBonus: 0.5,
  apBonus: 1.0,
  theme: 'light',
  notificationsEnabled: true,
  targetGpa: 3.8,
};

const mathSubject: Subject = {
  id: 'math',
  name: 'AP Calculus',
  code: 'MATH-401',
  teacher: 'Dr. Euler',
  color: '#2563EB',
  credits: 1,
  weighting: 'ap_ib',
  gradingMode: 'weighted_categories',
  categoryWeights: [
    { category: 'tests', weight: 60 },
    { category: 'homework', weight: 40 },
  ],
  targetGrade: 90,
  createdAt: '2026-09-01',
  updatedAt: '2026-09-01',
};

const totalPointsSubject: Subject = {
  id: 'hist',
  name: 'World History',
  color: '#F59E0B',
  credits: 1,
  weighting: 'regular',
  gradingMode: 'total_points',
  categoryWeights: [],
  targetGrade: 88,
  createdAt: '2026-09-01',
  updatedAt: '2026-09-01',
};

const sampleAssignments: Assignment[] = [
  {
    id: 'a1',
    subjectId: 'math',
    title: 'Unit 1 Test',
    category: 'tests',
    score: 80,
    maxScore: 100,
    gradingType: 'percentage',
    date: '2026-09-10',
    status: 'completed',
    createdAt: '2026-09-10',
    updatedAt: '2026-09-10',
  },
  {
    id: 'a2',
    subjectId: 'math',
    title: 'HW Set 1',
    category: 'homework',
    score: 90,
    maxScore: 100,
    gradingType: 'percentage',
    date: '2026-09-12',
    status: 'completed',
    createdAt: '2026-09-12',
    updatedAt: '2026-09-12',
  },
  {
    id: 'a3',
    subjectId: 'math',
    title: 'Upcoming Midterm',
    category: 'tests',
    score: null,
    maxScore: 100,
    gradingType: 'percentage',
    date: '2026-12-20',
    status: 'upcoming',
    createdAt: '2026-09-15',
    updatedAt: '2026-09-15',
  },
];

describe('gradeEngine', () => {
  it('calculates weighted category grades accurately and excludes upcoming assignments', () => {
    const scale = DEFAULT_SCALES[0];
    const analytics = calculateSubjectGrade(
      mathSubject,
      sampleAssignments,
      scale,
      baseSettings
    );

    // 60% * 80 + 40% * 90 = 48 + 36 = 84%
    expect(analytics.currentPercentage).toBe(84);
    expect(analytics.letterGrade).toBe('B');
    expect(analytics.unweightedGpa).toBe(3.0);
    // AP bonus +1.0 => 4.0
    expect(analytics.weightedGpa).toBe(4.0);
    expect(analytics.completedCount).toBe(2);
    expect(analytics.upcomingCount).toBe(1);
    expect(analytics.missingCount).toBe(0);
    expect(analytics.gradeHistory).toHaveLength(2);
    // First item only Tests existed (normalized 100% -> 80%). Second item added HW 90% -> 84% (+4.0 impact)
    expect(analytics.gradeHistory[0].cumulativeGradeAfter).toBe(80);
    expect(analytics.gradeHistory[1].cumulativeGradeAfter).toBe(84);
    expect(analytics.gradeHistory[1].impactDelta).toBe(4);
  });

  it('counts missing assignments as 0% and flags subject for attention', () => {
    const scale = DEFAULT_SCALES[0];
    const withMissing: Assignment[] = [
      ...sampleAssignments,
      {
        id: 'a4',
        subjectId: 'math',
        title: 'HW Set 2',
        category: 'homework',
        score: null,
        maxScore: 100,
        gradingType: 'percentage',
        date: '2026-09-20',
        status: 'missing',
        createdAt: '2026-09-20',
        updatedAt: '2026-09-20',
      },
    ];

    const analytics = calculateSubjectGrade(mathSubject, withMissing, scale, baseSettings);
    // Tests: 80% (weight 60% -> 48), HW: (90+0)/200 = 45% (weight 40% -> 18) => 66%
    expect(analytics.currentPercentage).toBe(66);
    expect(analytics.missingCount).toBe(1);
    expect(analytics.needsAttention).toBe(true);
  });

  it('calculates total points grading mode accurately', () => {
    const scale = DEFAULT_SCALES[0];
    const histAssignments: Assignment[] = [
      {
        id: 'h1',
        subjectId: 'hist',
        title: 'Essay 1',
        category: 'projects',
        score: 45,
        maxScore: 50,
        gradingType: 'points',
        date: '2026-10-01',
        status: 'completed',
        createdAt: '2026-10-01',
        updatedAt: '2026-10-01',
      },
      {
        id: 'h2',
        subjectId: 'hist',
        title: 'Quiz 1',
        category: 'quizzes',
        score: 18,
        maxScore: 20,
        gradingType: 'points',
        date: '2026-10-05',
        status: 'completed',
        createdAt: '2026-10-05',
        updatedAt: '2026-10-05',
      },
    ];

    const analytics = calculateSubjectGrade(
      totalPointsSubject,
      histAssignments,
      scale,
      baseSettings
    );
    // (45 + 18) / (50 + 20) = 63 / 70 = 90%
    expect(analytics.currentPercentage).toBe(90);
    expect(analytics.letterGrade).toBe('A-');
  });

  it('simulates hypothetical assignments and calculates exact projected delta', () => {
    const scale = DEFAULT_SCALES[0];
    // Current: Tests 80 (60%), HW 90 (40%) => 84%
    // Add hypothetical Test: 100/100 => Tests becomes (80+100)/2 = 90% => 0.6*90 + 0.4*90 = 90%
    const sim = simulateHypotheticalAssignments(
      mathSubject,
      sampleAssignments,
      [{ title: 'Unit 2 Test', category: 'tests', scorePercent: 100, maxScore: 100 }],
      scale,
      baseSettings
    );

    expect(sim.currentGrade).toBe(84);
    expect(sim.projectedGrade).toBe(90);
    expect(sim.delta).toBe(6);
    expect(sim.direction).toBe('improving');
    expect(sim.currentLetter).toBe('B');
    expect(sim.projectedLetter).toBe('A-');
  });

  it('computes target grade requirements and detects impossible single-assignment targets', () => {
    const scale = DEFAULT_SCALES[0];
    // To reach 90% on next 100-pt Test, need 100%
    const achievable = calculateTargetGradeRequirement(
      mathSubject,
      sampleAssignments,
      90,
      'tests',
      scale,
      baseSettings,
      100
    );
    expect(achievable.status).toBe('achievable');
    expect(achievable.requiredScorePercent).toBe(100);

    // To reach 93% on next 100-pt Test, mathematically requires 110% -> impossible
    const impossible = calculateTargetGradeRequirement(
      mathSubject,
      sampleAssignments,
      93,
      'tests',
      scale,
      baseSettings,
      100
    );
    expect(impossible.status).toBe('impossible');
    expect(impossible.requiredScorePercent).toBe(110);
    expect(impossible.maxPossibleGrade).toBe(90);
  });

  it('calculates Smart GPA across mixed input modes and custom scales', () => {
    const scale = DEFAULT_SCALES[1]; // Whole letters: A>=90 (4.0), B>=80 (3.0)
    const courses: GpaCalculatorCourse[] = [
      {
        id: 'c1',
        name: 'Calculus',
        credits: 4,
        weighting: 'ap_ib',
        inputMode: 'percentage',
        percentageValue: 92,
        letterValue: 'A',
        gpaValue: 4.0,
      },
      {
        id: 'c2',
        name: 'English',
        credits: 3,
        weighting: 'honors',
        inputMode: 'letter',
        percentageValue: 85,
        letterValue: 'B',
        gpaValue: 3.0,
      },
    ];

    const res = calculateSmartGpa(courses, scale, baseSettings);
    // Unweighted: (4.0*4 + 3.0*3) / 7 = 25 / 7 = 3.57
    // Weighted: (5.0*4 + 3.5*3) / 7 = (20 + 10.5) / 7 = 30.5 / 7 = 4.36
    expect(res.totalCredits).toBe(7);
    expect(res.unweightedGpa).toBe(3.57);
    expect(res.weightedGpa).toBe(4.36);
  });

  it('computes overall analytics across multiple subjects and generates time series', () => {
    const histAssignments: Assignment[] = [
      {
        id: 'h1',
        subjectId: 'hist',
        title: 'Essay 1',
        category: 'projects',
        score: 96,
        maxScore: 100,
        gradingType: 'percentage',
        date: '2026-09-14',
        status: 'completed',
        createdAt: '2026-09-14',
        updatedAt: '2026-09-14',
      },
    ];
    const overall = calculateOverallStats(
      [mathSubject, totalPointsSubject],
      [...sampleAssignments, ...histAssignments],
      baseSettings
    );
    // Math: 84% (B, 3.0 UW, 4.0 W); Hist: 96% (A, 4.0 UW, 4.0 W)
    expect(overall.unweightedGpa).toBe(3.5);
    expect(overall.weightedGpa).toBe(4.0);
    expect(overall.overallAveragePercentage).toBe(90);
    expect(overall.weeklyGpaHistory.length).toBeGreaterThan(0);
    expect(overall.monthlyGpaHistory.length).toBeGreaterThan(0);
  });

  it('falls back to base letter when switching to a coarser grading scale', () => {
    const standardScale = DEFAULT_SCALES.find((s) => s.id === 'us-standard-4')!;
    const result = calculateSmartGpa(
      [
        {
          id: 'c-minus',
          name: 'Physics',
          credits: 3,
          weighting: 'regular',
          inputMode: 'letter',
          percentageValue: 91,
          letterValue: 'A-',
          gpaValue: 3.7,
        },
      ],
      standardScale,
      baseSettings
    );
    expect(result.unweightedGpa).toBe(4.0);
    expect(result.courseBreakdown[0].letter).toBe('A');
  });
});

