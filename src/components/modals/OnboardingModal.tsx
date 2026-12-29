import React, { useState } from 'react';
import { Compass, Sparkles, SquarePen } from 'lucide-react';
import { DEFAULT_SCALES } from '../../engine/gradeEngine';
import { Modal } from '../ui/Primitives';

interface OnboardingModalProps {
  open: boolean;
  onComplete: (options: {
    mode: 'demo' | 'fresh';
    studentName: string;
    activeScaleId: string;
  }) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ open, onComplete }) => {
  const [studentName, setStudentName] = useState('');
  const [activeScaleId, setActiveScaleId] = useState(DEFAULT_SCALES[0].id);
  const [mode, setMode] = useState<'demo' | 'fresh'>('demo');

  const selectedScale =
    DEFAULT_SCALES.find((scale) => scale.id === activeScaleId) ?? DEFAULT_SCALES[0];

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onComplete({
      mode,
      studentName,
      activeScaleId,
    });
  };

  return (
    <Modal
      open={open}
      onClose={() => onComplete({ mode: 'demo', studentName, activeScaleId })}
      dismissible={false}
      maxWidth="max-w-xl"
      title="Welcome to GradePilot"
      subtitle="Pick how you want to start. Everything stays saved locally in your browser."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-3.5 dark:border-blue-900/50 dark:bg-blue-950/30">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
            Track grades, model &ldquo;what-if&rdquo; scores, and plan upcoming deadlines. You can change your name, grading scale, or reset data anytime in <strong>Settings</strong>.
          </p>
        </div>

        <label className="block text-sm font-medium text-slate-800 dark:text-slate-100">
          Your name <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
          <input
            type="text"
            data-initial-focus
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="e.g., Alex Rivera"
            className="field mt-1.5"
          />
        </label>

        <div>
          <label
            htmlFor="onboarding-scale"
            className="block text-sm font-medium text-slate-800 dark:text-slate-100"
          >
            Grading scale
          </label>
          <select
            id="onboarding-scale"
            value={activeScaleId}
            onChange={(e) => setActiveScaleId(e.target.value)}
            className="field mt-1.5"
          >
            {DEFAULT_SCALES.map((scale) => (
              <option key={scale.id} value={scale.id}>
                {scale.name}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            Sample cutoffs:{' '}
            {selectedScale.tiers
              .slice(0, 5)
              .map((t) => `${t.letter} ≥ ${t.minPercent}% (${t.gpaPoints.toFixed(1)})`)
              .join(' · ')}
          </p>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-100">
            How would you like to begin?
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="cursor-pointer">
              <input
                type="radio"
                name="onboarding-mode"
                value="demo"
                checked={mode === 'demo'}
                onChange={() => setMode('demo')}
                className="peer sr-only"
              />
              <span className="flex h-full flex-col gap-1.5 rounded-xl border-2 border-slate-200 bg-white p-4 transition peer-checked:border-[#2563EB] peer-checked:bg-blue-50/50 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800/60 dark:peer-checked:border-blue-400 dark:peer-checked:bg-blue-950/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <Sparkles className="h-4 w-4 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
                  Try with demo data
                </span>
                <span className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Explore charts, analytics, and the simulator right away with sample courses.
                </span>
              </span>
            </label>

            <label className="cursor-pointer">
              <input
                type="radio"
                name="onboarding-mode"
                value="fresh"
                checked={mode === 'fresh'}
                onChange={() => setMode('fresh')}
                className="peer sr-only"
              />
              <span className="flex h-full flex-col gap-1.5 rounded-xl border-2 border-slate-200 bg-white p-4 transition peer-checked:border-[#2563EB] peer-checked:bg-blue-50/50 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 dark:border-slate-700 dark:bg-slate-800/60 dark:peer-checked:border-blue-400 dark:peer-checked:bg-blue-950/40">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <SquarePen className="h-4 w-4 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
                  Start fresh
                </span>
                <span className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  Begin with a clean gradebook and jump straight into adding your subjects.
                </span>
              </span>
            </label>
          </div>
        </fieldset>

        <div className="flex justify-end pt-1">
          <button type="submit" className="action w-full sm:w-auto">
            {mode === 'demo' ? 'Explore with demo data' : 'Start my clean gradebook'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
