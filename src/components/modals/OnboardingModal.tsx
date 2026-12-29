import React, { useState } from 'react';
import { ArrowRight, Check, HardDrive, Sparkles, SquarePen } from 'lucide-react';
import { DEFAULT_SCALES } from '../../engine/gradeEngine';
import { Dialog } from '../ui/Primitives';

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

  if (!open) return null;
  const options = [
    { id: 'demo', title: 'Try with demo data', icon: Sparkles, detail: 'Explore sample courses, grades and deadlines.' },
    { id: 'fresh', title: 'Start fresh', icon: SquarePen, detail: 'Add your own subjects to an empty gradebook.' },
  ] as const;

  return (
    <Dialog labelledBy="welcome-title" dismissible={false}
      onClose={() => onComplete({ mode: 'demo', studentName, activeScaleId })}
      className="overlay w-[calc(100%-1.5rem)] max-w-[600px] rounded-[22px] border-0">
      <div className="relative flex min-h-[125px] flex-col justify-center overflow-hidden bg-[#4654df] px-5 pb-4 text-white sm:min-h-[168px] sm:px-8">
        <img src="/skyline.svg" alt="" className="absolute inset-0 h-full w-full object-cover object-[76%_center] max-[420px]:object-[70%_center]" />
        <h1 tabIndex={-1} data-initial-focus className="relative outline-none text-[25px] font-bold leading-[1.12] tracking-[-.04em] sm:text-[32px]" id="welcome-title">
          <span className="mb-1 block text-base font-medium tracking-[-.01em] text-indigo-100 sm:text-lg">Welcome to</span>
          GradePilot
        </h1>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5 sm:space-y-6 sm:px-8 sm:py-7">
        <fieldset>
          <legend className="mb-3 text-[17px] font-semibold tracking-tight">How would you like to begin?</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {options.map(({ id, title, icon: Icon, detail }) => (
              <label className="cursor-pointer" key={id}>
                <input type="radio" className="peer sr-only" name="onboarding-mode" value={id}
                  checked={mode === id} onChange={() => setMode(id)} />
                <span className="block h-full rounded-[14px] border border-slate-200 p-3.5 transition peer-checked:border-brand-blue peer-checked:bg-indigo-50/60 peer-checked:ring-1 peer-checked:ring-brand-blue peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-indigo-400 dark:border-slate-700 dark:peer-checked:bg-indigo-400/10 sm:p-4">
                  <span className="flex items-center gap-2 text-sm font-semibold tracking-tight">
                    <Icon size={17} className="text-brand-blue dark:text-indigo-300"/>
                    {title}
                    <span className={`ml-auto grid h-4 w-4 place-items-center rounded-full ${mode === id ? 'bg-brand-blue text-white' : 'border border-slate-300 dark:border-slate-600'}`}>
                      {mode === id && <Check size={11} strokeWidth={3}/>}
                    </span>
                  </span>
                  <span className="mt-1.5 block text-[13px] leading-relaxed text-slate-600 dark:text-slate-400">{detail}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-3.5 text-[13px] font-medium sm:grid-cols-2">
          <label>
            Your name <span className="font-normal text-slate-500 dark:text-slate-400">(optional)</span>
            <input type="text" autoComplete="given-name" value={studentName} onChange={(e) => setStudentName(e.target.value)}
              placeholder="e.g., Alex Rivera" className="field mt-1.5" />
          </label>
          <label className="min-w-0">
            Grading scale
            <select value={activeScaleId} onChange={(e) => setActiveScaleId(e.target.value)} className="field mt-1.5">
              {DEFAULT_SCALES.map((scale) => <option key={scale.id} value={scale.id}>{scale.name}</option>)}
            </select>
          </label>
          <details className="text-xs font-normal text-slate-500 dark:text-slate-400 sm:col-span-2">
            <summary className="cursor-pointer font-medium hover:text-brand-blue">View grade cutoffs</summary>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {selectedScale.tiers.map((tier) => <span key={tier.letter}>{tier.letter} ≥ {tier.minPercent}% ({tier.gpaPoints.toFixed(1)})</span>)}
            </div>
          </details>
        </div>
        <div className="flex flex-col-reverse items-center justify-between gap-3 sm:flex-row">
          <span className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400"><HardDrive size={15} />Saved in this browser</span>
          <button type="submit" className="action min-h-11 w-full sm:w-auto">
            {mode === 'demo' ? 'Explore with demo data' : 'Start my clean gradebook'}<ArrowRight size={17}/>
          </button>
        </div>
      </form>
    </Dialog>
  );
};
