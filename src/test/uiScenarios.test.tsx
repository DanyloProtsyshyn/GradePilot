import { render, screen, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../App';
import { OnboardingModal } from '../components/modals/OnboardingModal';
import { GradeProvider } from '../context/GradeContext';
import { DataEntryPage } from '../pages/DataEntryPage';
import { CalendarPage } from '../pages/CalendarPage';
import { PlannerPage } from '../pages/PlannerPage';
import { SettingsPage } from '../pages/SettingsPage';
import { AssignmentModal } from '../components/modals/AssignmentModal';
import { useGradePilot } from '../context/GradeContext';

function CalendarWithModal() {
  const { data, assignmentEditor, closeAssignment, addAssignment, updateAssignment } =
    useGradePilot();
  return (
    <>
      <CalendarPage />
      {assignmentEditor && (
        <AssignmentModal
          {...assignmentEditor}
          subjects={data.subjects}
          onClose={closeAssignment}
          onSave={(payload) => {
            if (assignmentEditor.assignment) updateAssignment(assignmentEditor.assignment.id, payload);
            else addAssignment(payload);
          }}
        />
      )}
    </>
  );
}

describe('Key UI Scenarios', () => {
  it('completes first-run onboarding modal with fresh mode and selected scale', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(<OnboardingModal open onComplete={onComplete} />);

    await user.type(screen.getByPlaceholderText(/alex rivera/i), 'Taras Shevchenko');
    await user.selectOptions(screen.getByLabelText(/grading scale/i), 'strict-college');
    await user.click(screen.getByText(/start fresh/i));
    await user.click(screen.getByRole('button', { name: /start my clean gradebook/i }));

    expect(onComplete).toHaveBeenCalledWith({
      mode: 'fresh',
      studentName: 'Taras Shevchenko',
      activeScaleId: 'strict-college',
    });
  });

  it('validates and saves multiple assignments via Bulk Grade Entry Table', async () => {
    const user = userEvent.setup();
    localStorage.setItem('gradepilot_onboarding_done_v1', '1');

    render(
      <GradeProvider>
        <DataEntryPage />
      </GradeProvider>
    );

    const row1Title = screen.getByLabelText('Row 1 assignment title');
    const row1Score = screen.getByLabelText('Row 1 score');
    await user.type(row1Title, 'Lab Report 1');

    // Submit without score -> shows validation error alert
    await user.click(screen.getByRole('button', { name: /save 1 assignment/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/enter a valid non-negative score/i);

    // Fill score + add a second row and save both
    await user.type(row1Score, '95');
    await user.type(screen.getByLabelText('Row 2 assignment title'), 'Quiz 4');
    await user.type(screen.getByLabelText('Row 2 score'), '87');

    await user.click(screen.getByRole('button', { name: /save 2 assignments/i }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Row 1 assignment title')).toHaveValue('');
  });

  it('opens AssignmentModal pre-filled with due date when clicking a calendar day', async () => {
    const user = userEvent.setup();
    localStorage.setItem('gradepilot_onboarding_done_v1', '1');

    render(
      <GradeProvider>
        <CalendarWithModal />
      </GradeProvider>
    );

    const addButtons = screen.getAllByRole('button', { name: /add deadline on/i });
    expect(addButtons.length).toBeGreaterThan(20);

    await user.click(addButtons[14]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: /add assignment/i })).toBeInTheDocument();
    const dateInput = within(dialog).getByLabelText(/due date/i) as HTMLInputElement;
    expect(dateInput.value).toMatch(/^\d{4}-\d{2}-15$/);
  });

  it('renders Privacy Policy and Terms of Use pages from the footer links', async () => {
    const user = userEvent.setup();
    localStorage.setItem('gradepilot_onboarding_done_v1', '1');

    render(<App />);

    await user.click(within(screen.getByRole('contentinfo')).getByRole('button', { name: /^privacy policy$/i }));
    expect(screen.getByRole('heading', { level: 1, name: /privacy policy/i })).toBeInTheDocument();
    expect(screen.getByText(/local-first by design/i)).toBeInTheDocument();

    await user.click(within(screen.getByRole('contentinfo')).getByRole('button', { name: /^terms of use$/i }));
    expect(screen.getByRole('heading', { level: 1, name: /terms of use/i })).toBeInTheDocument();
    expect(screen.getByText(/informational estimates only/i)).toBeInTheDocument();
  });

  it('allocates Study Planner minutes strictly within the selected 30-minute budget', () => {
    localStorage.setItem('gradepilot_onboarding_done_v1', '1');

    render(
      <GradeProvider>
        <PlannerPage />
      </GradeProvider>
    );

    const slider = screen.getByLabelText(/minutes available/i);
    fireEvent.change(slider, { target: { value: '30' } });

    const stepDurations = screen
      .getAllByText(/^\d+ min$/)
      .filter((el) => el.closest('.grid'))
      .map((el) => parseInt(el.textContent || '0', 10));

    expect(stepDurations.length).toBeGreaterThan(0);
    expect(stepDurations.reduce((sum, m) => sum + m, 0)).toBe(30);
  });

  it('keeps unsaved Settings edits when toggling dark mode', async () => {
    const user = userEvent.setup();
    localStorage.setItem('gradepilot_onboarding_done_v1', '1');

    render(
      <GradeProvider>
        <SettingsPage />
      </GradeProvider>
    );

    const nameInput = screen.getByDisplayValue('Maya Chen');
    await user.clear(nameInput);
    await user.type(nameInput, 'Unsaved Name');

    await user.click(screen.getByRole('button', { name: /dark mode/i }));
    expect(screen.getByDisplayValue('Unsaved Name')).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });
});
