import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { GradePilotData } from '../types/grade';

function openDashboard() {
  localStorage.setItem('gradepilot_onboarding_done_v1', '1');
  render(<App />);
  return userEvent.setup();
}

function savedAssignment(title: string) {
  const saved: GradePilotData = JSON.parse(localStorage.getItem('gradepilot_data_v1')!);
  return saved.assignments.find((item) => item.title === title);
}

describe('Dashboard actions', () => {
  it('requires the student’s score and leaves a missing grade unchanged on cancel', async () => {
    const user = openDashboard();
    const title = 'Cellular Respiration Lab Report';
    const original = savedAssignment(title);
    await user.click(screen.getByText(title));
    const dialog = within(screen.getByRole('dialog'));
    expect(dialog.getByLabelText('Max points')).toHaveValue(50);
    expect(dialog.getByLabelText('Points earned')).toHaveValue(null);
    await user.click(dialog.getByText('Save grade'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.type(dialog.getByLabelText('Points earned'), '42');
    await user.click(dialog.getByText('Cancel'));
    expect(savedAssignment(title)).toEqual(original);
    await user.click(screen.getByText(title));
    await user.type(screen.getByLabelText('Points earned'), '37');
    await user.click(screen.getByText('Save grade'));
    expect(savedAssignment(title)).toMatchObject({ score: 37, maxScore: 50, status: 'completed' });
  });

  it('opens the selected search result with Enter without submitting the editor', async () => {
    const user = openDashboard();
    const title = 'Integration Techniques Test';
    const original = savedAssignment(title);
    await user.keyboard('{Control>}k{/Control}');
    const search = screen.getByRole('combobox', { name: 'Search GradePilot' });
    await user.type(search, title + '{Enter}');
    expect(screen.getByRole('dialog', { name: 'Edit assignment' })).toBeInTheDocument();
    expect(screen.getByLabelText('Assignment name')).toHaveValue(title);
    expect(savedAssignment(title)).toEqual(original);
  });

  it('keeps the selected subject when moving from details to the simulator', async () => {
    const user = openDashboard();
    await user.click(screen.getByRole('button', { name: /^Honors Biology [0-9]/ }));
    await user.click(screen.getByRole('button', { name: 'Simulate Grade' }));
    expect(screen.getByRole('combobox', { name: 'Subject' })).toHaveDisplayValue('Honors Biology');
  });
});
