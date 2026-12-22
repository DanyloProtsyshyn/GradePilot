import React from 'react';
import { GradeProvider, useGradePilot } from './context/GradeContext';
import { AppShell } from './components/layout/AppShell';
import { FloatingAssistant } from './components/layout/FloatingAssistant';
import { AssignmentModal } from './components/modals/AssignmentModal';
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

const GradePilotRouter: React.FC = () => {
  const {
    data,
    activePage,
    toasts,
    dismissToast,
    quickAddOpen,
    quickAddSubjectId,
    closeQuickAddAssignment,
    addAssignment,
  } = useGradePilot();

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
      default:
        return <DashboardPage />;
    }
  };

  return (
    <>
      <AppShell>{renderPage()}</AppShell>
      <FloatingAssistant />
      <AssignmentModal
        open={quickAddOpen}
        onClose={closeQuickAddAssignment}
        subjects={data.subjects}
        defaultSubjectId={quickAddSubjectId}
        onSave={(payload) => addAssignment(payload)}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export function App() {
  return (
    <GradeProvider>
      <GradePilotRouter />
    </GradeProvider>
  );
}

export default App;

