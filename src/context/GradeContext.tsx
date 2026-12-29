import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AcademicSettings,
  Assignment,
  GpaCalculatorCourse,
  GradePilotData,
  OverallAnalytics,
  SemesterArchive,
  Subject,
} from '../types/grade';
import { createSampleData } from '../data/sampleData';
import { calculateOverallStats } from '../engine/gradeEngine';

const STORAGE_KEY = 'gradepilot_data_v1';
const ONBOARDING_KEY = 'gradepilot_onboarding_done_v1';

export type PageId =
  | 'dashboard'
  | 'subjects'
  | 'analytics'
  | 'calendar'
  | 'achievements'
  | 'planner'
  | 'reports'
  | 'semesters'
  | 'data-entry'
  | 'gpa-calculator'
  | 'simulator'
  | 'assistant'
  | 'settings'
  | 'privacy'
  | 'terms';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

interface AssignmentEditor {
  subjectId?: string;
  assignment?: Assignment;
  recordScore?: boolean;
  dueDate?: string;
}

interface GradeContextValue {
  data: GradePilotData;
  overall: OverallAnalytics;
  activePage: PageId;
  selectedSubjectId: string | null;
  setActivePage: (page: PageId) => void;
  openSubjectDetail: (subjectId: string) => void;
  closeSubjectDetail: () => void;

  // Subject CRUD
  addSubject: (subject: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) => Subject;
  updateSubject: (id: string, updates: Partial<Subject>) => void;
  deleteSubject: (id: string) => void;

  // Assignment CRUD
  addAssignment: (assignment: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>) => Assignment;
  addAssignmentsBulk: (assignments: Array<Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>>) => Assignment[];
  updateAssignment: (id: string, updates: Partial<Assignment>) => void;
  deleteAssignment: (id: string) => void;

  // Onboarding
  showOnboarding: boolean;
  completeOnboarding: (options: {
    mode: 'demo' | 'fresh';
    studentName: string;
    activeScaleId: string;
  }) => void;

  // GPA Calculator courses
  setGpaCourses: (courses: GpaCalculatorCourse[]) => void;

  // Settings & Data Management
  updateSettings: (updates: Partial<AcademicSettings>) => void;
  exportDataJson: () => string;
  importDataJson: (raw: string) => { ok: boolean; error?: string };
  resetToSampleData: () => void;
  clearAllData: () => void;
  archiveCurrentSemester: (name: string) => void;

  // Notifications & Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;

  assignmentEditor: AssignmentEditor | null;
  openQuickAddAssignment: (subjectId?: string, dueDate?: string) => void;
  openAssignment: (assignment: Assignment, recordScore?: boolean) => void;
  closeAssignment: () => void;
}

const GradeContext = createContext<GradeContextValue | null>(null);

function loadInitialData(): GradePilotData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSampleData();
    const parsed = JSON.parse(raw) as Partial<GradePilotData>;
    if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray(parsed.subjects) &&
      Array.isArray(parsed.assignments) &&
      parsed.settings
    ) {
      const sample = createSampleData();
      return {
        version: parsed.version ?? 1,
        settings: { ...sample.settings, ...parsed.settings },
        subjects: parsed.subjects,
        assignments: parsed.assignments,
        gpaCourses: Array.isArray(parsed.gpaCourses) ? parsed.gpaCourses : sample.gpaCourses,
        semesterArchives: Array.isArray(parsed.semesterArchives) ? parsed.semesterArchives : [],
      };
    }
  } catch {
    // Fallback to sample data if localStorage is corrupted
  }
  return createSampleData();
}

function shouldShowOnboarding(): boolean {
  try {
    if (localStorage.getItem(ONBOARDING_KEY) === '1') return false;
    if (localStorage.getItem(STORAGE_KEY)) return false;
    return true;
  } catch {
    return false;
  }
}

export const GradeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<GradePilotData>(loadInitialData);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(shouldShowOnboarding);
  const [activePage, setActivePageState] = useState<PageId>('dashboard');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [assignmentEditor, setAssignmentEditor] = useState<AssignmentEditor | null>(null);

  // Persist to LocalStorage whenever data changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [data]);

  // Apply light/dark theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (data.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data.settings.theme]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  const overall = useMemo(
    () => calculateOverallStats(data.subjects, data.assignments, data.settings),
    [data.subjects, data.assignments, data.settings]
  );

  const setActivePage = useCallback((page: PageId) => {
    setActivePageState(page);
    if (page !== 'simulator') setSelectedSubjectId(null);
  }, []);

  const openSubjectDetail = useCallback((subjectId: string) => {
    setActivePageState('subjects');
    setSelectedSubjectId(subjectId);
  }, []);

  const closeSubjectDetail = useCallback(() => {
    setSelectedSubjectId(null);
  }, []);

  const addSubject = useCallback(
    (input: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newSubj: Subject = {
        ...input,
        id: `subj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        subjects: [...prev.subjects, newSubj],
      }));
      pushToast({ type: 'success', title: `Added ${newSubj.name}` });
      return newSubj;
    },
    [pushToast]
  );

  const updateSubject = useCallback(
    (id: string, updates: Partial<Subject>) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        subjects: prev.subjects.map((s) =>
          s.id === id ? { ...s, ...updates, updatedAt: now } : s
        ),
      }));
      pushToast({ type: 'success', title: 'Subject updated' });
    },
    [pushToast]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
        assignments: prev.assignments.filter((a) => a.subjectId !== id),
      }));
      if (selectedSubjectId === id) {
        setSelectedSubjectId(null);
      }
      pushToast({ type: 'info', title: 'Subject and its assignments deleted' });
    },
    [pushToast, selectedSubjectId]
  );

  const addAssignment = useCallback(
    (input: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newAssign: Assignment = {
        ...input,
        id: `assign-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      };
      setData((prev) => ({
        ...prev,
        assignments: [...prev.assignments, newAssign],
      }));
      pushToast({ type: 'success', title: `Saved "${newAssign.title}"` });
      return newAssign;
    },
    [pushToast]
  );

  const addAssignmentsBulk = useCallback(
    (inputs: Array<Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>>) => {
      if (inputs.length === 0) return [];
      const now = new Date().toISOString();
      const created: Assignment[] = inputs.map((input, idx) => ({
        ...input,
        id: `assign-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: now,
        updatedAt: now,
      }));
      setData((prev) => ({
        ...prev,
        assignments: [...prev.assignments, ...created],
      }));
      pushToast({
        type: 'success',
        title: `Added ${created.length} assignment${created.length === 1 ? '' : 's'}`,
      });
      return created;
    },
    [pushToast]
  );

  const completeOnboarding = useCallback(
    ({
      mode,
      studentName,
      activeScaleId,
    }: {
      mode: 'demo' | 'fresh';
      studentName: string;
      activeScaleId: string;
    }) => {
      try {
        localStorage.setItem(ONBOARDING_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      const trimmedName = studentName.trim();
      if (mode === 'demo') {
        const sample = createSampleData();
        setData({
          ...sample,
          settings: {
            ...sample.settings,
            studentName: trimmedName || sample.settings.studentName,
            activeScaleId,
          },
        });
        setActivePageState('dashboard');
        pushToast({ type: 'success', title: 'Welcome! Demo data loaded.' });
      } else {
        const sample = createSampleData();
        setData({
          ...sample,
          settings: {
            ...sample.settings,
            studentName: trimmedName || 'Student',
            schoolName: '',
            gradeLevel: 'Student',
            activeScaleId,
          },
          subjects: [],
          assignments: [],
          gpaCourses: [],
          semesterArchives: [],
        });
        setActivePageState('data-entry');
        pushToast({
          type: 'success',
          title: 'Workspace ready — add your first subject!',
        });
      }
      setSelectedSubjectId(null);
      setShowOnboarding(false);
    },
    [pushToast]
  );

  const updateAssignment = useCallback(
    (id: string, updates: Partial<Assignment>) => {
      const now = new Date().toISOString();
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.map((a) =>
          a.id === id ? { ...a, ...updates, updatedAt: now } : a
        ),
      }));
      pushToast({ type: 'success', title: 'Assignment updated' });
    },
    [pushToast]
  );

  const deleteAssignment = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        assignments: prev.assignments.filter((a) => a.id !== id),
      }));
      pushToast({ type: 'info', title: 'Assignment removed' });
    },
    [pushToast]
  );

  const setGpaCourses = useCallback((courses: GpaCalculatorCourse[]) => {
    setData((prev) => ({ ...prev, gpaCourses: courses }));
  }, []);

  const updateSettings = useCallback((updates: Partial<AcademicSettings>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
  }, []);

  const exportDataJson = useCallback(() => {
    return JSON.stringify(data, null, 2);
  }, [data]);

  const importDataJson = useCallback(
    (raw: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(raw) as Partial<GradePilotData>;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !Array.isArray(parsed.subjects) ||
          !Array.isArray(parsed.assignments) ||
          !parsed.settings
        ) {
          return {
            ok: false,
            error: 'Invalid GradePilot export file. Missing subjects, assignments, or settings.',
          };
        }
        const sample = createSampleData();
        setData({
          version: parsed.version ?? 1,
          settings: { ...sample.settings, ...parsed.settings },
          subjects: parsed.subjects,
          assignments: parsed.assignments,
          gpaCourses: Array.isArray(parsed.gpaCourses) ? parsed.gpaCourses : [],
          semesterArchives: Array.isArray(parsed.semesterArchives) ? parsed.semesterArchives : [],
        });
        pushToast({ type: 'success', title: 'Academic data imported successfully' });
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to parse JSON file.',
        };
      }
    },
    [pushToast]
  );

  const resetToSampleData = useCallback(() => {
    const sample = createSampleData();
    setData(sample);
    setSelectedSubjectId(null);
    pushToast({ type: 'info', title: 'Sample academic data restored' });
  }, [pushToast]);

  const clearAllData = useCallback(() => {
    setData((prev) => ({
      ...prev,
      subjects: [],
      assignments: [],
      gpaCourses: [],
    }));
    setSelectedSubjectId(null);
    pushToast({ type: 'info', title: 'All subjects and assignments cleared' });
  }, [pushToast]);

  const archiveCurrentSemester = useCallback((name: string) => {
    if (data.subjects.length === 0) {
      pushToast({ type: 'warning', title: 'Add data before creating an archive' });
      return;
    }
    const archive: SemesterArchive = {
      id: `semester-${Date.now()}`,
      name: name.trim() || data.settings.academicPeriod || 'Archived semester',
      archivedAt: new Date().toISOString(),
      subjectCount: data.subjects.length,
      assignmentCount: data.assignments.length,
      unweightedGpa: overall.unweightedGpa,
      weightedGpa: overall.weightedGpa,
      overallAverage: overall.overallAveragePercentage,
      subjects: data.subjects,
      assignments: data.assignments,
    };
    setData((prev) => ({ ...prev, semesterArchives: [archive, ...(prev.semesterArchives ?? [])], subjects: [], assignments: [], gpaCourses: [] }));
    setSelectedSubjectId(null);
    pushToast({ type: 'success', title: `${archive.name} archived — ready for a new semester` });
  }, [data, overall, pushToast]);

  const openQuickAddAssignment = useCallback((subjectId?: string, dueDate?: string) => {
    setAssignmentEditor({ subjectId, dueDate });
  }, []);

  const openAssignment = useCallback((assignment: Assignment, recordScore = false) => {
    setAssignmentEditor({ assignment, recordScore });
  }, []);

  const closeAssignment = useCallback(() => setAssignmentEditor(null), []);

  const value: GradeContextValue = {
    data,
    overall,
    activePage,
    selectedSubjectId,
    setActivePage,
    openSubjectDetail,
    closeSubjectDetail,
    addSubject,
    updateSubject,
    deleteSubject,
    addAssignment,
    addAssignmentsBulk,
    updateAssignment,
    deleteAssignment,
    showOnboarding,
    completeOnboarding,
    setGpaCourses,
    updateSettings,
    exportDataJson,
    importDataJson,
    resetToSampleData,
    clearAllData,
    archiveCurrentSemester,
    toasts,
    pushToast,
    dismissToast,
    assignmentEditor,
    openAssignment,
    openQuickAddAssignment,
    closeAssignment,
  };

  return <GradeContext.Provider value={value}>{children}</GradeContext.Provider>;
};

export function useGradePilot(): GradeContextValue {
  const ctx = useContext(GradeContext);
  if (!ctx) {
    throw new Error('useGradePilot must be used within GradeProvider');
  }
  return ctx;
}

