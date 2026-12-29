import React from 'react';
import { MotionConfig } from 'framer-motion';
import { GradeProvider, useGradePilot } from './context/GradeContext';
import { AppShell } from './components/layout/AppShell';
import { AssignmentModal } from './components/modals/AssignmentModal';
import { OnboardingModal } from './components/modals/OnboardingModal';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { ToastContainer } from './components/ui/Primitives';
import { DashboardPage } from './pages/DashboardPage';
import { SubjectsPage } from './pages/SubjectsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { GpaCalculatorPage } from './pages/GpaCalculatorPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { SettingsPage } from './pages/SettingsPage';
import { CalendarPage } from './pages/CalendarPage';
import { AchievementsPage } from './pages/AchievementsPage';
import { PlannerPage } from './pages/PlannerPage';
import { SemestersPage } from './pages/SemestersPage';
import { ReportsPage } from './pages/ReportsPage';
import { DataEntryPage } from './pages/DataEntryPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { TermsOfUsePage } from './pages/TermsOfUsePage';

const GradePilotRouter: React.FC = () => {
  const {
    data,
    activePage,
    toasts,
    dismissToast,
    assignmentEditor,
    closeAssignment,
    updateAssignment,
    addAssignment,
    showOnboarding,
    completeOnboarding,
  } = useGradePilot();

  if (showOnboarding) return <OnboardingModal open onComplete={completeOnboarding} />;

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'subjects':
        return <SubjectsPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'calendar':
        return <CalendarPage />;
      case 'achievements':
        return <AchievementsPage />;
      case 'planner': return <PlannerPage />;
      case 'semesters': return <SemestersPage />;
      case 'reports': return <ReportsPage />;
      case 'data-entry': return <DataEntryPage />;
      case 'gpa-calculator':
        return <GpaCalculatorPage />;
      case 'simulator':
        return <SimulatorPage />;
      case 'assistant':
        return <AiAssistantPage />;
      case 'settings':
        return <SettingsPage />;
      case 'privacy':
        return <PrivacyPolicyPage />;
      case 'terms':
        return <TermsOfUsePage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <>
      <AppShell>{renderPage()}</AppShell>
      {assignmentEditor && (
        <AssignmentModal
          {...assignmentEditor}
          onClose={closeAssignment}
          subjects={data.subjects}
          onSave={(payload) => {
            if (assignmentEditor.assignment) updateAssignment(assignmentEditor.assignment.id, payload);
            else addAssignment(payload);
          }}
        />
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <GradeProvider>
          <GradePilotRouter />
        </GradeProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;

