import * as v from 'valibot';
import { ALL_CATEGORIES, DEFAULT_SCALES } from '../engine/gradeEngine';
import type { AcademicSettings, Assignment, GradePilotData } from '../types/grade';

const defaults: AcademicSettings = {
  studentName: 'Student', studentEmail: '', schoolName: '', gradeLevel: 'Student',
  academicYear: '', academicPeriod: 'Current Semester', activeScaleId: DEFAULT_SCALES[0].id,
  customScales: [], honorsBonus: 0.5, apBonus: 1, targetGpa: 3.5, theme: 'light',
  notificationsEnabled: true, aiEndpointUrl: '',
};

export function createEmptyData(): GradePilotData {
  return {
    version: 1, settings: { ...defaults, customScales: [] },
    subjects: [], assignments: [], gpaCourses: [], semesterArchives: [],
  };
}

type Grade = Pick<Assignment, 'score' | 'maxScore' | 'gradingType' | 'status'>;

export function gradeError({ score, maxScore, gradingType, status }: Grade): string | null {
  if (!Number.isFinite(maxScore) || maxScore <= 0) return 'Enter maximum points greater than zero.';
  if (gradingType === 'percentage' && maxScore !== 100) return 'Percentages must be out of 100.';
  if (status !== 'completed') return score === null ? null : 'Only graded work can have a score.';
  if (score === null || !Number.isFinite(score) || score < 0) return 'Please enter a valid non-negative score.';
  if (score > maxScore) {
    return gradingType === 'percentage'
      ? 'Enter a percentage between 0 and 100.'
      : `Points earned cannot exceed ${maxScore}.`;
  }
  return null;
}

const text = v.string();
const required = v.pipe(text, v.nonEmpty());
const finite = v.pipe(v.number(), v.finite());
const positive = v.pipe(finite, v.gtValue(0));
const nonNegative = v.pipe(finite, v.minValue(0));
const percentage = v.pipe(nonNegative, v.maxValue(100));
const timestamp = v.pipe(text, v.check((value) => Number.isFinite(Date.parse(value))));
const day = v.pipe(text, v.isoDate(), v.check((value) => {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}));
const category = v.picklist(ALL_CATEGORIES);
const weighting = v.picklist(['regular', 'honors', 'ap_ib']);
const status = v.picklist(['completed', 'upcoming', 'missing']);
const gradingType = v.picklist(['percentage', 'points']);
const recordFields = { id: required, createdAt: timestamp, updatedAt: timestamp };
const uniqueIds = (items: { id: string }[]) => new Set(items.map((item) => item.id)).size === items.length;

const subject = v.object({
  ...recordFields, name: required, code: v.optional(text), teacher: v.optional(text),
  color: required, credits: positive, weighting, targetGrade: percentage,
  gradingMode: v.picklist(['weighted_categories', 'total_points']),
  categoryWeights: v.array(v.object({ category, weight: percentage })),
});

const assignment = v.pipe(v.object({
  ...recordFields, subjectId: required, title: required, category, gradingType, status,
  date: day, notes: v.optional(text), maxScore: positive, score: v.nullable(nonNegative),
}), v.check((item) => gradeError(item) === null, (issue) => gradeError(issue.input)!));

const course = v.pipe(v.object({
  id: required, name: text, credits: positive, weighting,
  inputMode: v.picklist(['percentage', 'letter', 'gpa']),
  percentageValue: percentage, letterValue: text, gpaValue: nonNegative,
}), v.check((item) => item.inputMode !== 'gpa' || item.gpaValue <= 5));

const courses = v.pipe(v.array(course), v.check((items) => uniqueIds(items), 'Duplicate identifiers.'));

export function validCourses(input: GradePilotData['gpaCourses']) {
  return v.is(courses, input);
}

const scale = v.object({
  id: required, name: required, type: v.picklist(['4.0', 'percentage', 'custom']),
  tiers: v.pipe(v.array(v.object({
    letter: required, minPercent: percentage, gpaPoints: nonNegative,
  })), v.nonEmpty()),
});

const settings = v.pipe(v.partial(v.object({
  studentName: text, studentEmail: text, schoolName: text, gradeLevel: text,
  academicYear: text, academicPeriod: text, activeScaleId: required,
  customScales: v.pipe(v.array(scale), v.check((items) => uniqueIds(items), 'Duplicate identifiers.')),
  honorsBonus: nonNegative, apBonus: nonNegative, targetGpa: nonNegative,
  theme: v.picklist(['light', 'dark']), notificationsEnabled: v.boolean(), aiEndpointUrl: text,
})), v.transform((input) => ({ ...defaults, ...input })));

const draft = v.object({
  defaultSubjectId: text,
  rows: v.pipe(v.array(v.object({
    rowId: required, subjectId: text, title: text, category, status, gradingType,
    score: text, maxScore: text, date: text,
  })), v.nonEmpty(), v.check((rows) => new Set(rows.map((row) => row.rowId)).size === rows.length)),
});

const semester = {
  entryDraft: v.optional(draft),
  subjects: v.pipe(v.array(subject), v.check((items) => uniqueIds(items), 'Duplicate identifiers.')),
  assignments: v.pipe(v.array(assignment), v.check((items) => uniqueIds(items), 'Duplicate identifiers.')),
  // Version 1 exports predating calculator archives omit this field.
  gpaCourses: v.optional(courses, () => []),
};

function validLinks(value: Pick<GradePilotData, 'subjects' | 'assignments'>) {
  const ids = new Set(value.subjects.map((item) => item.id));
  return value.assignments.every((item) => ids.has(item.subjectId));
}

const archive = v.pipe(v.object({
  ...semester, id: required, name: required, archivedAt: timestamp,
  subjectCount: nonNegative, assignmentCount: nonNegative,
  unweightedGpa: nonNegative, weightedGpa: nonNegative, overallAverage: percentage,
}), v.check((input) => validLinks(input)), v.check((item) =>
  item.subjectCount === item.subjects.length && item.assignmentCount === item.assignments.length
));

const gradebook = v.pipe(v.object({
  ...semester, settings, version: v.optional(v.literal(1), 1),
  semesterArchives: v.optional(v.pipe(v.array(archive), v.check((items) => uniqueIds(items), 'Duplicate identifiers.')), () => []),
}), v.check((input) => validLinks(input), 'An assignment refers to a missing subject.'));

export function parseGradebook(raw: string): GradePilotData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('This file contains invalid JSON. Choose a complete GradePilot backup.');
  }
  const result = v.safeParse(gradebook, parsed, { abortEarly: true });
  if (!result.success) {
    const issue = result.issues[0];
    const field = v.getDotPath(issue) || 'gradebook';
    const detail = issue.type === 'check' && !issue.message.startsWith('Invalid input')
      ? issue.message
      : 'Check this field or choose another backup.';
    throw new Error(`Invalid GradePilot data at ${field}. ${detail}`);
  }
  return result.output;
}
