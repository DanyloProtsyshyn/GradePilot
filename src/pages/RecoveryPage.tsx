import { useRef, useState } from 'react';
import { Download, FileWarning, RotateCcw, Upload } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/Primitives';
import { parseGradebook } from '../data/gradebook';
import { clearGradebook, downloadBackup, saveGradebook } from '../data/storage';
import type { GradePilotData } from '../types/grade';
import { dateKey } from '../utils/dates';

interface RecoveryProps {
  raw: string | null;
  message: string;
  onRecovered: () => void;
}

export function RecoveryPage({ raw, message, onRecovered }: RecoveryProps) {
  const input = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<GradePilotData | null>(null);
  const [reset, setReset] = useState(false);
  const [error, setError] = useState('');

  async function readBackup(file: File) {
    setError('');
    try {
      setBackup(parseGradebook(await file.text()));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read this file.');
    }
  }

  function recover(replacement: GradePilotData | null) {
    try {
      // Replace a damaged record in a single write. A failed write keeps the original.
      if (replacement) saveGradebook(replacement);
      else clearGradebook();
      onRecovered();
    } catch {
      setError('Could not update browser storage. Check available space and site permissions.');
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <section className="w-full max-w-lg space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-card dark:border-slate-700 dark:bg-slate-900 sm:p-8">
        <div className="flex items-center gap-2 font-bold">
          <img src="/gradepilot.svg" alt="" width="32" height="32" />GradePilot
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">Recover your gradebook</h1>
          <p className="text-sm leading-relaxed">
            GradePilot couldn’t open your saved data. Automatic saving is paused.
            {raw !== null && ' Download the original before restoring a backup or starting over.'}
          </p>
        </div>
        <div role="alert" className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <FileWarning size={18} className="shrink-0" />
          <span className="min-w-0 break-words">{message}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {raw !== null && <button className="action" onClick={() => downloadBackup(raw, `gradepilot-original-${dateKey()}.json`)}>
            <Download size={16} />Download original
          </button>}
          <button className="action-secondary" onClick={() => input.current?.click()}>
            <Upload size={16} />Restore backup
          </button>
          <input ref={input} type="file" aria-label="Choose a GradePilot backup" className="hidden" accept=".json,application/json"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void readBackup(file);
            }} />
        </div>
        {error && <p role="alert" className="break-words text-sm text-rose-600 dark:text-rose-400">{error}</p>}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm font-semibold dark:border-slate-700">
          <button onClick={() => window.location.reload()} className="text-action"><RotateCcw size={15} />Try again</button>
          <button onClick={() => setReset(true)} className="text-rose-600 dark:text-rose-400">Start over</button>
        </div>
      </section>
      <ConfirmDialog open={!!backup} onClose={() => setBackup(null)} onConfirm={() => backup && recover(backup)}
        title="Restore this backup?" confirmLabel="Restore backup"
        description={`This replaces the local gradebook with ${backup?.subjects.length} subjects, ${backup?.assignments.length} assignments and ${backup?.semesterArchives.length} archives. Download the original first if you need to keep it.`} />
      <ConfirmDialog open={reset} onClose={() => setReset(false)} onConfirm={() => recover(null)}
        title="Delete all local data?" confirmLabel="Delete all data"
        description="Your gradebook, drafts, archives, calculator courses, profile and preferences will be permanently removed from this browser." />
    </main>
  );
}
