import React from 'react';
import {
  ArrowLeft,
  Bot,
  Database,
  Download,
  FileText,
  HardDrive,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { Card } from '../components/ui/Primitives';

const LAST_UPDATED = 'December 29, 2026';

export const PrivacyPolicyPage: React.FC = () => {
  const { setActivePage } = useGradePilot();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <button
            type="button"
            onClick={() => setActivePage('dashboard')}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Dashboard
          </button>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-6 w-6 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Privacy Policy
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActivePage('terms')}
          className="action-secondary self-start"
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Terms of Use
        </button>
      </div>

      <Card className="border-emerald-200/80 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#15803D] dark:text-emerald-400" aria-hidden="true" />
          <div className="space-y-1 text-sm text-slate-700 dark:text-slate-200">
            <p className="font-semibold text-slate-900 dark:text-white">
              Local-first by design
            </p>
            <p>
              GradePilot currently stores all of your academic records exclusively in your browser&apos;s{' '}
              <code className="rounded bg-white/80 px-1.5 py-0.5 text-xs dark:bg-slate-800">
                localStorage
              </code>
              . We do not operate tracking cookies, advertising SDKs, or cloud databases for your grades.
            </p>
          </div>
        </div>
      </Card>

      <div className="space-y-4">
        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <HardDrive className="h-5 w-5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              1. Information Stored on Your Device
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            When you use GradePilot, the following data is saved locally in your browser under the{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
              gradepilot_data_v1
            </code>{' '}
            and{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-slate-800">
              gradepilot_onboarding_done_v1
            </code>{' '}
            keys:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Student profile fields you choose to enter (name, email, school, grade level, semester, GPA goal).</li>
            <li>Subjects, category weights, assignments, scores, notes, deadlines and unfinished Data Entry rows.</li>
            <li>GPA Calculator courses, custom grading scales, and archived semester snapshots.</li>
            <li>Interface preferences such as light/dark theme, notification toggle, and onboarding completion.</li>
          </ul>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <Bot className="h-5 w-5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              2. AI Assistant &amp; Optional External Endpoint
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            By default, the GradePilot Assistant runs <strong>100% offline</strong> inside your browser using the local analytics engine—no prompts or grades leave your device.
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            If you explicitly enter a custom backend proxy URL in <strong>Settings</strong>, GradePilot sends your question, recent chat history (up to 6 messages), and a compact academic summary (GPA, overall average, subject names, grades, letters, trends, and missing counts) to that URL via HTTPS POST. That third-party endpoint is governed by its own privacy practices. Never enter API keys into the frontend.
          </p>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <Database className="h-5 w-5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              3. Cookies, Analytics &amp; Future Accounts
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            GradePilot does not currently use third-party analytics, behavioral telemetry, or advertising cookies. If optional user accounts, cloud synchronization, or privacy-respecting analytics are introduced in a future release, this policy will be updated beforehand and participation will require clear notice and consent.
          </p>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <Download className="h-5 w-5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              4. Your Data Controls
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Because your data lives directly on your device, you have full control at all times from <strong>Settings</strong>:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li><strong>Export:</strong> Download a complete backup of your records as a JSON file.</li>
            <li><strong>Import:</strong> Restore your gradebook from a previously exported JSON backup.</li>
            <li><strong>Delete:</strong> Erase your profile, settings, archives, drafts, courses and grades with <em>Clear All Data</em>, or clear site data in your browser settings.</li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActivePage('settings')}
              className="action-secondary"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Manage data in Settings
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};
