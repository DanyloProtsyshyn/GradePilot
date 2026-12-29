import { createEmptyData, parseGradebook } from './gradebook';
import { createSampleData } from './sampleData';
import type { GradePilotData } from '../types/grade';

export const STORAGE_KEY = 'gradepilot_data_v1';
export const ONBOARDING_KEY = 'gradepilot_onboarding_done_v1';

export function clearGradebook() {
  localStorage.removeItem(ONBOARDING_KEY);
  localStorage.removeItem(STORAGE_KEY);
}

export function loadGradebook() {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      return { data: parseGradebook(raw), onboarding: false, saved: true };
    }
    const onboarding = localStorage.getItem(ONBOARDING_KEY) !== '1';
    // The onboarding preview is temporary until the student chooses a workspace.
    return { data: createSampleData(), onboarding, saved: onboarding };
  } catch (error) {
    return {
      data: createEmptyData(), onboarding: false, saved: true,
      recovery: {
        raw,
        message: raw === null ? 'Allow browser storage and try again.' :
          error instanceof Error ? error.message : 'Could not read your gradebook.',
      },
    };
  }
}

export function saveGradebook(data: GradePilotData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function downloadBackup(raw: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
