import React, { useEffect, useState } from 'react';
import { Archive, BookOpen } from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { Card, ConfirmDialog, EmptyState } from '../components/ui/Primitives';
import type { SemesterArchive } from '../types/grade';

function ArchiveCard({ archive }: { archive: SemesterArchive }) {
  const draftRows = archive.entryDraft?.rows.filter((row) => row.title.trim() || row.score.trim()) ?? [];
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words font-semibold">{archive.name}</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Archived {new Date(archive.archivedAt).toLocaleDateString()}
          </p>
        </div>
        <BookOpen className="h-5 w-5 shrink-0 text-brand-blue" />
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[
          ['GPA', archive.unweightedGpa.toFixed(2)],
          ['Average', archive.overallAverage.toFixed(1) + '%'],
          ['Assignments', archive.assignmentCount],
        ].map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-xs text-slate-500 dark:text-slate-400">{label}</dt>
            <dd className="font-mono-num font-bold">{value}</dd>
          </div>
        ))}
      </dl>
      {!!archive.gpaCourses.length && (
        <details className="mt-4 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
          <summary className="cursor-pointer font-semibold">GPA calculator courses ({archive.gpaCourses.length})</summary>
          <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
            {archive.gpaCourses.map((course) => (
              <li key={course.id} className="flex justify-between gap-3 py-2">
                <span className="min-w-0 break-words">{course.name || 'Untitled course'}
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    {course.credits} {course.credits === 1 ? 'credit' : 'credits'}
                  </span>
                </span>
                <strong className="tabular-nums">
                  {course.inputMode === 'percentage' ? course.percentageValue + '%' :
                    course.inputMode === 'letter' ? course.letterValue : course.gpaValue.toFixed(2)}
                </strong>
              </li>
            ))}
          </ul>
        </details>
      )}
      {!!draftRows.length && (
        <details className="mt-4 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
          <summary className="cursor-pointer font-semibold">Draft rows ({draftRows.length})</summary>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Drafts are excluded from grades.</p>
          {draftRows.map((row) => (
            <div key={row.rowId} className="mt-2 flex justify-between gap-3">
              <span className="min-w-0 break-words">{row.title || 'Untitled assignment'}</span>
              <span className="shrink-0">{row.score === '' ? '—' : row.gradingType === 'percentage' ? row.score + '%' : row.score + '/' + row.maxScore}</span>
            </div>
          ))}
        </details>
      )}
    </Card>
  );
}

export const SemestersPage: React.FC = () => {
  const { data, overall, archiveCurrentSemester } = useGradePilot();
  const [name, setName] = useState(data.settings.academicPeriod);
  const [confirmOpen, setConfirmOpen] = useState(false);
  useEffect(() => {
    setName(data.settings.academicPeriod);
  }, [data.settings.academicPeriod]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Semesters &amp; Archive</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Save a semester in this browser and start a new gradebook.</p>
      </div>
      <Card className="p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-medium">Archive name
            <input value={name} onChange={(e) => setName(e.target.value)} className="field mt-1.5" />
          </label>
          <button type="button" onClick={() => setConfirmOpen(true)}
            disabled={!data.subjects.length && !data.gpaCourses.length} className="action disabled:opacity-40">
            <Archive size={16} />Archive current semester
          </button>
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
          {data.subjects.length} subjects · {data.assignments.length} assignments · {data.gpaCourses.length} calculator courses · {overall.unweightedGpa.toFixed(2)} GPA
        </p>
      </Card>
      {data.semesterArchives.length === 0 ? (
        <EmptyState icon={<Archive size={24} />} title="No archived semesters"
          description="When a grading period ends, archive it here before starting the next one." />
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {data.semesterArchives.map((archive) => <ArchiveCard key={archive.id} archive={archive} />)}
        </div>
      )}
      <ConfirmDialog open={confirmOpen} onClose={() => setConfirmOpen(false)}
        onConfirm={() => archiveCurrentSemester(name)} title="Archive this semester?"
        description="Subjects, assignments, draft rows and GPA calculator courses will move to a local archive. Your new semester will start empty."
        confirmLabel="Archive semester" />
    </div>
  );
};
