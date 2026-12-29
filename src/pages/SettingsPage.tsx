import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Database,
  Download,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { DEFAULT_SCALES } from '../engine/gradeEngine';
import { dateKey } from '../utils/dates';
import { Card, ConfirmDialog } from '../components/ui/Primitives';

export const SettingsPage: React.FC = () => {
  const {
    data,
    updateSettings,
    exportDataJson,
    importDataJson,
    resetToSampleData,
    clearAllData,
    pushToast,
  } = useGradePilot();

  const { settings } = data;
  const [form, setForm] = useState(settings);
  const [honorsBonusDraft, setHonorsBonusDraft] = useState(String(settings.honorsBonus));
  const [apBonusDraft, setApBonusDraft] = useState(String(settings.apBonus));
  const [targetGpaDraft, setTargetGpaDraft] = useState(String(settings.targetGpa));
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Only reset draft form when profile/scale fields change externally,
  // so toggling instant preferences (theme, notifications) keeps unsaved edits intact.
  const externalFormSignature = JSON.stringify({
    studentName: settings.studentName,
    studentEmail: settings.studentEmail,
    schoolName: settings.schoolName,
    gradeLevel: settings.gradeLevel,
    academicYear: settings.academicYear,
    academicPeriod: settings.academicPeriod,
    activeScaleId: settings.activeScaleId,
    customScales: settings.customScales,
    honorsBonus: settings.honorsBonus,
    apBonus: settings.apBonus,
    targetGpa: settings.targetGpa,
    aiEndpointUrl: settings.aiEndpointUrl ?? '',
  });

  useEffect(() => {
    setForm((prev) => ({
      ...settings,
      theme: prev.theme,
      notificationsEnabled: prev.notificationsEnabled,
    }));
    setHonorsBonusDraft(String(settings.honorsBonus));
    setApBonusDraft(String(settings.apBonus));
    setTargetGpaDraft(String(settings.targetGpa));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalFormSignature]);

  const allScales = [...DEFAULT_SCALES, ...settings.customScales];

  const parseBounded = (raw: string, fallback: number, min: number, max: number) => {
    const parsed = parseFloat(raw);
    if (Number.isNaN(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const { theme: _theme, notificationsEnabled: _notif, ...rest } = form;
    updateSettings({
      ...rest,
      honorsBonus: parseBounded(honorsBonusDraft, settings.honorsBonus, 0, 2),
      apBonus: parseBounded(apBonusDraft, settings.apBonus, 0, 2),
      targetGpa: parseBounded(targetGpaDraft, settings.targetGpa, 0, 5),
    });
    pushToast({ type: 'success', title: 'Settings saved successfully' });
  };

  const handleExport = () => {
    const json = exportDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gradepilot-backup-${dateKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushToast({ type: 'success', title: 'Exported GradePilot data JSON' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importDataJson(text);
      if (!res.ok) {
        setImportError(res.error || 'Import failed.');
      }
    } catch {
      setImportError('Could not read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your student profile, GPA grading scales, appearance, and persistent data backup.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Student Profile & Academic Info */}
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <User className="h-5 w-5 text-[#2563EB]" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Student Profile & Academic Information
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Student Name
              </label>
              <input
                type="text"
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Email
              </label>
              <input
                type="email"
                value={form.studentEmail}
                onChange={(e) => setForm({ ...form, studentEmail: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                School Name
              </label>
              <input
                type="text"
                value={form.schoolName}
                onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Current Grade Level
              </label>
              <input
                type="text"
                value={form.gradeLevel}
                onChange={(e) => setForm({ ...form, gradeLevel: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Academic Year
              </label>
              <input
                type="text"
                value={form.academicYear}
                onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Current Academic Period
              </label>
              <input
                type="text"
                value={form.academicPeriod}
                onChange={(e) => setForm({ ...form, academicPeriod: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>
        </Card>

        {/* GPA & Grading Preferences */}
        <Card className="p-6">
          <h2 className="mb-4 text-base font-semibold text-slate-900 dark:text-white">
            GPA Scale & Grading Preferences
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-1">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                GPA Scale
              </label>
              <select
                value={form.activeScaleId}
                onChange={(e) => setForm({ ...form, activeScaleId: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {allScales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Honors Bonus
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={honorsBonusDraft}
                onChange={(e) => setHonorsBonusDraft(e.target.value)}
                onBlur={() => {
                  const val = parseBounded(honorsBonusDraft, settings.honorsBonus, 0, 2);
                  setHonorsBonusDraft(String(val));
                  setForm((prev) => ({ ...prev, honorsBonus: val }));
                }}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                AP / IB Bonus
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="2"
                value={apBonusDraft}
                onChange={(e) => setApBonusDraft(e.target.value)}
                onBlur={() => {
                  const val = parseBounded(apBonusDraft, settings.apBonus, 0, 2);
                  setApBonusDraft(String(val));
                  setForm((prev) => ({ ...prev, apBonus: val }));
                }}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Target GPA Goal
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="5"
                value={targetGpaDraft}
                onChange={(e) => setTargetGpaDraft(e.target.value)}
                onBlur={() => {
                  const val = parseBounded(targetGpaDraft, settings.targetGpa, 0, 5);
                  setTargetGpaDraft(String(val));
                  setForm((prev) => ({ ...prev, targetGpa: val }));
                }}
                className="font-mono-num w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="mt-4">
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Optional AI Backend Proxy URL (Never put API keys in frontend)
            </label>
            <input
              type="url"
              value={form.aiEndpointUrl ?? ''}
              onChange={(e) => setForm({ ...form, aiEndpointUrl: e.target.value })}
              placeholder="Leave blank to use GradePilot's built-in Local Analytics Engine"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </Card>

        {/* Theme & Notifications */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="p-6">
            <h2 className="mb-3 text-base font-semibold text-slate-900 dark:text-white">
              Appearance
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, theme: 'light' }));
                  updateSettings({ theme: 'light' });
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  settings.theme === 'light'
                    ? 'border-[#2563EB] bg-blue-50 text-[#2563EB]'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Sun className="h-4 w-4" />
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => {
                  setForm((prev) => ({ ...prev, theme: 'dark' }));
                  updateSettings({ theme: 'dark' });
                }}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition ${
                  settings.theme === 'dark'
                    ? 'border-[#2563EB] bg-blue-950/60 text-blue-400'
                    : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Moon className="h-4 w-4" />
                Dark Mode
              </button>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-start gap-3">
                <Bell className="mt-0.5 h-5 w-5 text-[#2563EB]" />
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Academic Alert Notifications
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Show top-bar alerts for missing assignments, grade drops, and upcoming tests.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const next = !settings.notificationsEnabled;
                  setForm((prev) => ({ ...prev, notificationsEnabled: next }));
                  updateSettings({ notificationsEnabled: next });
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  form.notificationsEnabled ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-slate-700'
                }`}
                aria-label="Toggle notifications"
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                    form.notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </Card>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
          >
            <Save className="h-4 w-4" />
            Save All Preferences
          </button>
        </div>
      </form>

      {/* Data Management */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <Database className="h-5 w-5 text-[#2563EB]" />
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Data Management (LocalStorage)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All changes are automatically saved locally in your browser. Export backups anytime.
            </p>
          </div>
        </div>

        {importError && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-[#DC2626] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            {importError}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4 text-[#2563EB]" />
            Export Data (.json)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Upload className="h-4 w-4 text-[#16A34A]" />
            Import Backup (.json)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-medium text-[#D97706] hover:bg-amber-100 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to Sample Data
          </button>

          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-[#DC2626] hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
            Clear All Data
          </button>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetToSampleData();
        }}
        title="Restore Sample Academic Data?"
        description="This will replace your current subjects and assignments with GradePilot's demonstration dataset."
        confirmLabel="Restore Sample Data"
        danger={false}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAllData();
        }}
        title="Clear All Subjects & Assignments?"
        description="This will erase all stored subjects, assignments, and GPA calculator rows so you can start completely fresh."
        confirmLabel="Clear Everything"
      />
    </div>
  );
};

