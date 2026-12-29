import { StrictMode } from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { GradeProvider, useGradePilot } from '../context/GradeContext';
import { createEmptyData, parseGradebook } from '../data/gradebook';
import { createSampleData } from '../data/sampleData';
import { ONBOARDING_KEY, STORAGE_KEY } from '../data/storage';
import type { GradePilotData } from '../types/grade';

function seed(data = createSampleData()) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  localStorage.setItem(ONBOARDING_KEY, '1');
}

function stored() {
  return parseGradebook(localStorage.getItem(STORAGE_KEY)!);
}

function start() {
  seed();
  return renderHook(() => useGradePilot(), { wrapper: GradeProvider }).result;
}

function upload(raw: string) {
  const file = new File([raw], 'backup.json', { type: 'application/json' });
  Object.defineProperty(file, 'text', { value: async () => raw });
  fireEvent.change(screen.getByLabelText('Choose a GradePilot backup'), { target: { files: [file] } });
}

describe('Semester archives and backups', () => {
  it('preserves all course fields when archiving and after export and import', () => {
    const result = start();
    const before = result.current.data;
    act(() => result.current.archiveCurrentSemester('Term 1'));
    const after = stored();
    expect(after.gpaCourses).toEqual([]);
    expect(after.semesterArchives[0]).toMatchObject({
      subjects: before.subjects, assignments: before.assignments, gpaCourses: before.gpaCourses,
    });
    const backup = result.current.exportDataJson();
    act(() => result.current.clearAllData());
    act(() => { expect(result.current.importDataJson(backup).ok).toBe(true); });
    expect(stored()).toEqual(after);
    const legacy = JSON.parse(backup);
    delete legacy.semesterArchives[0].gpaCourses;
    expect(parseGradebook(JSON.stringify(legacy)).semesterArchives[0].gpaCourses).toEqual([]);
  });

  it('rejects broken archives, grade scales, assignments and courses before replacing any data', () => {
    const result = start();
    act(() => result.current.archiveCurrentSemester('Term 1'));
    const raw = localStorage.getItem(STORAGE_KEY);
    const { semesterArchives: [archive] } = stored();
    const backup = createSampleData();
    for (const invalid of [
      { semesterArchives: [{}] },
      { semesterArchives: [{ ...archive, weightedGpa: '4.0' }] },
      { semesterArchives: [{ ...archive, gpaCourses: [null] }] },
      { semesterArchives: [{ ...archive, subjectCount: -1 }] },
      { semesterArchives: [{ ...archive, subjects: [] }] },
      { semesterArchives: [{ ...archive, assignments: [{ ...archive.assignments[0], score: 980 }] }] },
      { settings: { customScales: [{ tiers: [] }] } },
      { settings: { studentName: 5 } },
      { assignments: [{ ...backup.assignments[0], subjectId: 'deleted' }] },
      { assignments: [{ ...backup.assignments[0], date: '2026-02-31' }] },
      { assignments: [{ ...backup.assignments[0], score: 980 }] },
      { gpaCourses: [{ ...backup.gpaCourses[0], percentageValue: 980 }] },
      { entryDraft: { rows: [null] } },
    ]) {
      const response = result.current.importDataJson(JSON.stringify({ ...backup, ...invalid }));
      expect(response.ok).toBe(false);
      expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
      expect(result.current.data.semesterArchives).toEqual([archive]);
    }
  });

  it('keeps the original active semester if saving an archive fails', () => {
    const result = start();
    const before = result.current.data;
    const write = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('Quota'); });
    try {
      act(() => result.current.archiveCurrentSemester('Term 1'));
      expect(result.current.data).toBe(before);
      expect(stored()).toEqual(before);
      expect(result.current.toasts[0]?.type).toBe('error');
    } finally {
      write.mockRestore();
    }
  });
});

describe('Recovery and erasure', () => {
  it.each(['', '{broken', JSON.stringify({ ...createSampleData(), semesterArchives: [{}] })])(
    'keeps corrupt local data intact until explicit recovery %#', async (raw) => {
      localStorage.setItem(STORAGE_KEY, raw);
      const user = userEvent.setup();
      render(<StrictMode><App /></StrictMode>);
      expect(screen.getByRole('heading', { name: 'Recover your gradebook' })).toBeVisible();
      await user.click(screen.getByText('Start over'));
      await user.click(screen.getByText('Cancel'));
      expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
      expect(screen.queryByText('Start fresh')).toBeNull();
    }
  );

  it('restores only a validated and explicitly confirmed replacement', async () => {
    const user = userEvent.setup();
    localStorage.setItem(STORAGE_KEY, '{broken');
    render(<App />);
    upload('{}');
    expect(await screen.findByText(/Invalid GradePilot data at/)).toBeVisible();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken');
    const replacement = createEmptyData();
    replacement.settings.studentName = 'Alex';
    upload(JSON.stringify(replacement));
    const dialog = within(await screen.findByRole('dialog'));
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{broken');
    await user.click(dialog.getByRole('button', { name: 'Restore backup' }));
    expect(stored()).toEqual(replacement);
    await waitFor(() => expect(screen.getByText('Welcome to GradePilot')).toBeVisible());
  });

  it('clears profile, drafts, archives and preferences without touching unrelated local data', async () => {
    const user = userEvent.setup();
    const result = start();
    act(() => result.current.archiveCurrentSemester('Spring'));
    const archived = stored();
    const beforeClear = createSampleData();
    beforeClear.semesterArchives = archived.semesterArchives;
    beforeClear.settings.theme = 'dark';
    beforeClear.settings.aiEndpointUrl = 'https://example.org';
    beforeClear.entryDraft = {
      defaultSubjectId: 'subj-bio',
      rows: [{
        rowId: 'row1', subjectId: 'subj-bio', title: 'Partial', score: '', maxScore: '100',
        gradingType: 'percentage', status: 'completed', category: 'labs', date: '2026-12-20',
      }],
    };
    seed(beforeClear);
    localStorage.setItem('unrelated', 'keep');
    window.history.replaceState(null, '', '#/settings');
    const app = render(<App />);
    await user.click(screen.getByText('Clear All Data'));
    await user.click(screen.getByText('Cancel'));
    expect(stored().semesterArchives).toHaveLength(1);
    await user.click(screen.getByText('Clear All Data'));
    await user.click(screen.getByText('Clear Everything'));
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem(ONBOARDING_KEY)).toBeNull();
    expect(localStorage.getItem('unrelated')).toBe('keep');
    expect(screen.getByText('Start fresh')).toBeVisible();
    app.unmount();
    render(<App />);
    await user.click(screen.getByText('Start fresh'));
    await user.click(screen.getByText('Start my clean gradebook'));
    expect(stored()).toMatchObject({
      semesterArchives: [], subjects: [], assignments: [], gpaCourses: [],
      settings: { studentEmail: '', studentName: 'Student', theme: 'light', aiEndpointUrl: '' },
    });
    expect(stored().entryDraft).toBeUndefined();
  });
});

describe('Drafts and grade bounds', () => {
  it('retains pending rows across navigation and reload, then saves valid work once', async () => {
    seed();
    window.history.replaceState(null, '', '#/data-entry');
    const user = userEvent.setup();
    const app = render(<App />);
    const before = stored().assignments.length;
    await user.selectOptions(screen.getByLabelText('Default subject'), 'subj-bio');
    await user.type(screen.getByLabelText('Row 1 assignment title'), 'Draft lab');
    await user.type(screen.getByLabelText('Row 1 score'), '980');
    await user.type(screen.getByLabelText('Row 2 assignment title'), 'Practice');
    await user.type(screen.getByLabelText('Row 2 score'), '0');
    const nav = within(screen.getByRole('navigation', { name: 'Main' }));
    await user.click(nav.getByText('Dashboard'));
    await user.click(nav.getByText('Data Entry'));
    expect(screen.getByLabelText('Row 1 assignment title')).toHaveValue('Draft lab');
    app.unmount();
    render(<App />);
    expect(screen.getByLabelText('Default subject')).toHaveValue('subj-bio');
    expect(screen.getByLabelText('Row 1 score')).toHaveValue(980);
    await user.click(screen.getByText('Save 2 assignments'));
    expect(stored().assignments).toHaveLength(before);
    expect(stored().entryDraft).toBeDefined();
    await user.clear(screen.getByLabelText('Row 1 score'));
    await user.type(screen.getByLabelText('Row 1 score'), '100');
    await user.click(screen.getByText('Save 2 assignments'));
    expect(stored().assignments).toHaveLength(before + 2);
    expect(stored().entryDraft).toBeUndefined();
    expect(screen.getByLabelText('Row 1 score')).toHaveValue(null);
  });

  it('rejects out-of-range edits and atomic batches in the grade context', () => {
    const result = start();
    const original: GradePilotData = result.current.data;
    const item = original.assignments[0];
    act(() => {
      result.current.setGpaCourses([{ ...original.gpaCourses[0], percentageValue: 980 }]);
      result.current.addAssignment({ ...item, score: 980 });
      result.current.updateAssignment(item.id, { score: -1 });
      result.current.addAssignmentsBulk([item, { ...item, score: 50.1, maxScore: 50, gradingType: 'points' }]);
    });
    expect(result.current.data).toBe(original);
    expect(stored()).toEqual(original);
  });

  it('explains the maximum when editing a points grade and allows the exact limit', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    const title = 'Cellular Respiration Lab Report';
    await user.click(screen.getByText(title));
    const score = screen.getByLabelText('Points earned');
    await user.type(score, '51');
    expect(screen.getByRole('alert')).toHaveTextContent(/cannot exceed 50/);
    await user.click(screen.getByText('Save grade'));
    expect(stored().assignments.find((a) => a.title === title)?.score).toBeNull();
    await user.clear(score);
    await user.type(score, '50');
    await user.click(screen.getByText('Save grade'));
    expect(stored().assignments.find((a) => a.title === title)?.score).toBe(50);
  });
});
