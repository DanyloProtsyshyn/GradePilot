import { act, renderHook } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import { GradeProvider, useGradePilot } from './GradeContext';
import { Subject } from '../types/grade';

const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <GradeProvider>{children}</GradeProvider>
);

const newSubjectInput: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'> = {
  name: 'Linear Algebra',
  code: 'MATH-310',
  color: '#2563EB',
  credits: 3,
  weighting: 'honors',
  gradingMode: 'weighted_categories',
  categoryWeights: [
    { category: 'tests', weight: 60 },
    { category: 'homework', weight: 40 },
  ],
  targetGrade: 90,
};

describe('GradeContext', () => {
  it('shows onboarding on first visit and completes fresh setup', () => {
    const { result } = renderHook(() => useGradePilot(), { wrapper });

    expect(result.current.showOnboarding).toBe(true);

    act(() => {
      result.current.completeOnboarding({
        mode: 'fresh',
        studentName: 'Olena K.',
        activeScaleId: 'us-standard-4',
      });
    });

    expect(result.current.showOnboarding).toBe(false);
    expect(result.current.data.settings.studentName).toBe('Olena K.');
    expect(result.current.data.settings.studentEmail).toBe('');
    expect(result.current.data.settings.schoolName).toBe('');
    expect(result.current.data.settings.academicPeriod).toBe('Current Semester');
    expect(result.current.data.settings.activeScaleId).toBe('us-standard-4');
    expect(result.current.data.subjects).toHaveLength(0);
    expect(result.current.activePage).toBe('data-entry');
    expect(localStorage.getItem('gradepilot_onboarding_done_v1')).toBe('1');
  });

  it('does not persist demo data during first-run onboarding before user chooses', () => {
    const first = renderHook(() => useGradePilot(), { wrapper });
    expect(first.result.current.showOnboarding).toBe(true);
    expect(localStorage.getItem('gradepilot_data_v1')).toBeNull();
    first.unmount();

    // Reloading before completing onboarding should keep showing onboarding.
    const reloaded = renderHook(() => useGradePilot(), { wrapper });
    expect(reloaded.result.current.showOnboarding).toBe(true);
  });

  it('syncs browser Back/Forward history navigation via hash and popstate', () => {
    const { result } = renderHook(() => useGradePilot(), { wrapper });

    act(() => {
      result.current.setActivePage('analytics');
    });
    expect(window.location.hash).toBe('#/analytics');

    act(() => {
      result.current.openSubjectDetail('subj-calc');
    });
    expect(window.location.hash).toBe('#/subjects/subj-calc');

    act(() => {
      window.history.replaceState(null, '', '#/analytics');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    expect(result.current.activePage).toBe('analytics');
    expect(result.current.selectedSubjectId).toBeNull();
  });

  it('skips onboarding when existing data is already stored', () => {
    const initial = renderHook(() => useGradePilot(), { wrapper });
    act(() => {
      initial.result.current.completeOnboarding({
        mode: 'demo',
        studentName: 'Returning Student',
        activeScaleId: 'us-plus-minus',
      });
    });
    initial.unmount();

    const second = renderHook(() => useGradePilot(), { wrapper });
    expect(second.result.current.showOnboarding).toBe(false);
    expect(second.result.current.data.settings.studentName).toBe('Returning Student');
  });

  it('supports subject CRUD, bulk assignment insert, and cascading delete', () => {
    const { result } = renderHook(() => useGradePilot(), { wrapper });

    act(() => {
      result.current.clearAllData();
    });
    expect(result.current.data.subjects).toHaveLength(0);

    let createdSubjectId = '';
    act(() => {
      const subj = result.current.addSubject(newSubjectInput);
      createdSubjectId = subj.id;
    });
    expect(result.current.data.subjects).toHaveLength(1);

    act(() => {
      result.current.addAssignmentsBulk([
        {
          subjectId: createdSubjectId,
          title: 'Midterm 1',
          category: 'tests',
          score: 92,
          maxScore: 100,
          gradingType: 'percentage',
          date: '2026-10-10',
          status: 'completed',
        },
        {
          subjectId: createdSubjectId,
          title: 'Problem Set 1',
          category: 'homework',
          score: 88,
          maxScore: 100,
          gradingType: 'percentage',
          date: '2026-10-12',
          status: 'completed',
        },
      ]);
    });
    expect(result.current.data.assignments).toHaveLength(2);
    expect(result.current.toasts[result.current.toasts.length - 1]?.title).toBe('Added 2 assignments');

    act(() => {
      result.current.updateSubject(createdSubjectId, { name: 'Linear Algebra II' });
    });
    expect(result.current.data.subjects[0].name).toBe('Linear Algebra II');

    act(() => {
      result.current.deleteSubject(createdSubjectId);
    });
    expect(result.current.data.subjects).toHaveLength(0);
    expect(result.current.data.assignments).toHaveLength(0);
  });

  it('archives current semester and clears active gradebook', () => {
    const { result } = renderHook(() => useGradePilot(), { wrapper });
    const countBefore = result.current.data.subjects.length;
    expect(countBefore).toBeGreaterThan(0);

    act(() => {
      result.current.archiveCurrentSemester('Fall 2026');
    });

    expect(result.current.data.semesterArchives).toHaveLength(1);
    expect(result.current.data.semesterArchives[0].name).toBe('Fall 2026');
    expect(result.current.data.semesterArchives[0].subjectCount).toBe(countBefore);
    expect(result.current.data.subjects).toHaveLength(0);
    expect(result.current.data.assignments).toHaveLength(0);
  });

  it('exports valid JSON and rejects malformed import payloads', () => {
    const { result } = renderHook(() => useGradePilot(), { wrapper });
    const exported = result.current.exportDataJson();

    const invalidJson = result.current.importDataJson('{not valid json');
    expect(invalidJson.ok).toBe(false);

    const missingFields = result.current.importDataJson(JSON.stringify({ hello: 'world' }));
    expect(missingFields.ok).toBe(false);

    const malformedEntries = result.current.importDataJson(
      JSON.stringify({ subjects: [null], assignments: [], settings: 'oops' })
    );
    expect(malformedEntries.ok).toBe(false);

    act(() => {
      result.current.clearAllData();
    });
    expect(result.current.data.subjects).toHaveLength(0);

    let okResult = { ok: false };
    act(() => {
      okResult = result.current.importDataJson(exported);
    });
    expect(okResult.ok).toBe(true);
    expect(result.current.data.subjects.length).toBeGreaterThan(0);
  });

  it('applies dark theme class to document root when toggled', () => {
    const { result } = renderHook(() => useGradePilot(), { wrapper });

    act(() => {
      result.current.updateSettings({ theme: 'dark' });
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    act(() => {
      result.current.updateSettings({ theme: 'light' });
    });
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
