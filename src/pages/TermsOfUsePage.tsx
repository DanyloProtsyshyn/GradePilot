import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileText,
  HardDriveDownload,
  Scale,
  ShieldCheck,
} from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { Card } from '../components/ui/Primitives';

const LAST_UPDATED = 'December 29, 2026';

export const TermsOfUsePage: React.FC = () => {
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
            <FileText className="h-6 w-6 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              Terms of Use
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActivePage('privacy')}
          className="action-secondary self-start"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Privacy Policy
        </button>
      </div>

      <div className="space-y-4">
        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              1. Acceptance &amp; Purpose
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            By accessing or using GradePilot, you agree to these Terms of Use. GradePilot is provided as a personal academic organization, grade-tracking, and planning web application intended to help students understand their coursework and plan study time.
          </p>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-[#B45309] dark:text-amber-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              2. Informational Estimates Only
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            All GPA calculations, weighted averages, grade forecasts, &ldquo;what-if&rdquo; simulations, and AI Assistant recommendations are <strong>informational estimates</strong> based on the numbers and grading rules you configure. Schools and instructors may apply rounding policies, drop-lowest rules, curve adjustments, or extra credit differently. Always verify official grades with your educational institution.
          </p>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <HardDriveDownload className="h-5 w-5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              3. Local Data &amp; Backups
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            Because GradePilot stores data locally in your browser without mandatory cloud accounts, clearing browser storage, using private/incognito browsing, or switching devices can result in loss of unsaved records. You are encouraged to export regular JSON backups from <strong>Settings</strong>.
          </p>
        </Card>

        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <Scale className="h-5 w-5 text-[#2563EB] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              4. External Endpoints, Liability &amp; Updates
            </h2>
          </div>
          <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <li>
              <strong>Optional external AI proxy:</strong> If you configure a custom backend URL in Settings, you are responsible for ensuring that service is trustworthy and complies with applicable laws.
            </li>
            <li>
              <strong>No warranty:</strong> GradePilot is provided &ldquo;as is&rdquo; without warranties of uninterrupted availability, fitness for a particular purpose, or absolute mathematical equivalence to any school&apos;s grading portal.
            </li>
            <li>
              <strong>Acceptable use:</strong> Do not attempt to misuse optional integrations, inject malicious scripts, or redistribute the application unlawfully.
            </li>
            <li>
              <strong>Changes to these terms:</strong> Before introducing optional user accounts, cloud sync, or analytics, we will update both these Terms and the{' '}
              <button
                type="button"
                onClick={() => setActivePage('privacy')}
                className="font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
              >
                Privacy Policy
              </button>
              .
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
};
