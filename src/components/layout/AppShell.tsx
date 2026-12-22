import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calculator,
  Calendar,
  Trophy,
  ClipboardCheck,
  Archive,
  PencilLine,
  Compass,
  FlaskConical,
  LayoutDashboard,
  Menu,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { PageId, useGradePilot } from '../../context/GradeContext';
import { CATEGORY_LABELS } from '../../engine/gradeEngine';
import { getGradeBgBadgeClass } from '../ui/Primitives';

interface NavItem {
  id: PageId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'subjects', label: 'My Subjects', shortLabel: 'Subjects', icon: BookOpen },
  { id: 'analytics', label: 'Grade Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'calendar', label: 'Deadline Calendar', shortLabel: 'Calendar', icon: Calendar },
  { id: 'achievements', label: 'Achievements', shortLabel: 'Wins', icon: Trophy },
  { id: 'planner', label: 'Study Planner', shortLabel: 'Plan', icon: ClipboardCheck },
  { id: 'reports', label: 'Reports & Forecast', shortLabel: 'Reports', icon: BarChart3 },
  { id: 'semesters', label: 'Semesters & Archive', shortLabel: 'Archive', icon: Archive },
  { id: 'data-entry', label: 'Enter Your Data', shortLabel: 'My Data', icon: PencilLine },
  { id: 'gpa-calculator', label: 'GPA Calculator', shortLabel: 'GPA', icon: Calculator },
  { id: 'simulator', label: 'Grade Simulator', shortLabel: 'Simulator', icon: FlaskConical },
  { id: 'assistant', label: 'AI Assistant', shortLabel: 'AI', icon: Bot },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    data,
    overall,
    activePage,
    setActivePage,
    openSubjectDetail,
    updateSettings,
    openQuickAddAssignment,
  } = useGradePilot();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { subjects: [], assignments: [] };
    const subjects = overall.subjectAnalytics
      .filter(
        (s) =>
          s.subject.name.toLowerCase().includes(q) ||
          (s.subject.code && s.subject.code.toLowerCase().includes(q)) ||
          (s.subject.teacher && s.subject.teacher.toLowerCase().includes(q))
      )
      .slice(0, 4);
    const subjectMap = new Map(data.subjects.map((s) => [s.id, s]));
    const assignments = data.assignments
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          CATEGORY_LABELS[a.category].toLowerCase().includes(q)
      )
      .slice(0, 5)
      .map((a) => ({
        assignment: a,
        subject: subjectMap.get(a.subjectId),
      }));
    return { subjects, assignments };
  }, [searchQuery, overall.subjectAnalytics, data.subjects, data.assignments]);

  const notifications = useMemo(() => {
    if (!data.settings.notificationsEnabled) return [];
    const items: Array<{
      id: string;
      title: string;
      detail: string;
      tone: 'danger' | 'warning' | 'info';
      subjectId?: string;
    }> = [];

    for (const sa of overall.attentionSubjects) {
      items.push({
        id: `attn-${sa.subject.id}`,
        title: `${sa.subject.name} needs attention`,
        detail: sa.attentionReasons[0] ?? 'Grade below target',
        tone: sa.missingCount > 0 ? 'danger' : 'warning',
        subjectId: sa.subject.id,
      });
    }

    const upcoming = data.assignments
      .filter((a) => a.status === 'upcoming')
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 3);
    const subjMap = new Map(data.subjects.map((s) => [s.id, s]));
    for (const u of upcoming) {
      const subj = subjMap.get(u.subjectId);
      items.push({
        id: `up-${u.id}`,
        title: `Upcoming: ${u.title}`,
        detail: `${subj?.name ?? 'Subject'} • Due ${u.date}`,
        tone: 'info',
        subjectId: u.subjectId,
      });
    }
    return items;
  }, [
    data.settings.notificationsEnabled,
    overall.attentionSubjects,
    data.assignments,
    data.subjects,
  ]);

  const initials = data.settings.studentName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const toggleTheme = () => {
    updateSettings({ theme: data.settings.theme === 'dark' ? 'light' : 'dark' });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100">
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5 dark:border-slate-800">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-blue-700 text-white shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-bold tracking-tight text-[#0F172A] dark:text-white">
              GradePilot
            </span>
            <span className="block text-[11px] font-medium text-slate-400">
              Academic Intelligence
            </span>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400'
                    : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active-pill"
                    className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-[#2563EB]"
                  />
                )}
                <Icon
                  className={`h-[18px] w-[18px] transition-colors ${
                    active ? 'text-[#2563EB] dark:text-blue-400' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                  }`}
                />
                <span>{item.label}</span>
                {item.id === 'subjects' && (
                  <span className="font-mono-num ml-auto rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {data.subjects.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick GPA Card + Add Assignment */}
        <div className="space-y-3 border-t border-slate-100 p-4 dark:border-slate-800">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Current GPA</span>
              <span className="font-medium text-[#2563EB] dark:text-blue-400">
                Goal {data.settings.targetGpa.toFixed(2)}
              </span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono-num text-xl font-bold text-slate-900 dark:text-white">
                {overall.unweightedGpa.toFixed(2)}
              </span>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                / {overall.weightedGpa.toFixed(2)} W
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openQuickAddAssignment()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            Add Assignment
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Mobile Logo */}
            <div
              onClick={() => setActivePage('dashboard')}
              className="flex cursor-pointer items-center gap-2 lg:hidden"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                <Compass className="h-4 w-4" />
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                GradePilot
              </span>
            </div>

            {/* Search Input */}
            <div className="relative hidden sm:block sm:w-72 md:w-80">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search subjects, assignments..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/80 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white focus:ring-2 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              {searchFocused && searchQuery.trim() && (
                <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
                  {searchResults.subjects.length === 0 &&
                  searchResults.assignments.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      No matching subjects or assignments.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto p-2">
                      {searchResults.subjects.length > 0 && (
                        <div className="mb-1">
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Subjects
                          </p>
                          {searchResults.subjects.map((sa) => (
                            <button
                              key={sa.subject.id}
                              type="button"
                              onMouseDown={() => {
                                openSubjectDetail(sa.subject.id);
                                setSearchQuery('');
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: sa.subject.color }}
                                />
                                <span className="font-medium text-slate-900 dark:text-white">
                                  {sa.subject.name}
                                </span>
                              </div>
                              <span
                                className={`font-mono-num rounded-md border px-1.5 py-0.5 text-xs ${getGradeBgBadgeClass(
                                  sa.currentPercentage
                                )}`}
                              >
                                {sa.currentPercentage !== null
                                  ? `${sa.currentPercentage.toFixed(1)}%`
                                  : '—'}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.assignments.length > 0 && (
                        <div>
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                            Assignments
                          </p>
                          {searchResults.assignments.map(({ assignment, subject }) => (
                            <button
                              key={assignment.id}
                              type="button"
                              onMouseDown={() => {
                                if (subject) openSubjectDetail(subject.id);
                                setSearchQuery('');
                              }}
                              className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                            >
                              <div className="min-w-0 pr-2">
                                <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                                  {assignment.title}
                                </p>
                                <p className="text-xs text-slate-400">
                                  {subject?.name} • {CATEGORY_LABELS[assignment.category]}
                                </p>
                              </div>
                              <span className="font-mono-num shrink-0 text-xs font-medium text-slate-600 dark:text-slate-300">
                                {assignment.status === 'completed' && assignment.score !== null
                                  ? `${assignment.score}/${assignment.maxScore}`
                                  : assignment.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Academic Period Pill */}
            <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 md:flex">
              <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />
              <span>{data.settings.academicPeriod}</span>
            </div>

            {/* Mobile Quick Add */}
            <button
              type="button"
              onClick={() => openQuickAddAssignment()}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2563EB] text-white shadow-sm lg:hidden"
              aria-label="Add Assignment"
            >
              <Plus className="h-4 w-4" />
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label="Toggle light/dark theme"
            >
              {data.settings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#DC2626]" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setNotifOpen(false)}
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.97 }}
                      className="absolute right-0 top-full z-20 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          Academic Alerts
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {notifications.length}
                        </span>
                      </div>
                      <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                        {notifications.length === 0 ? (
                          <div className="p-5 text-center text-xs text-slate-500">
                            All caught up! No urgent grade alerts right now.
                          </div>
                        ) : (
                          notifications.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => {
                                setNotifOpen(false);
                                if (n.subjectId) openSubjectDetail(n.subjectId);
                              }}
                              className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/70"
                            >
                              <span
                                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                                  n.tone === 'danger'
                                    ? 'bg-[#DC2626]'
                                    : n.tone === 'warning'
                                      ? 'bg-[#F59E0B]'
                                      : 'bg-[#2563EB]'
                                }`}
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                                  {n.title}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                  {n.detail}
                                </p>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* User Profile Pill */}
            <button
              type="button"
              onClick={() => setActivePage('settings')}
              className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pl-1.5 pr-3 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-semibold text-white">
                {initials || 'GP'}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-xs font-semibold leading-none text-slate-900 dark:text-white">
                  {data.settings.studentName}
                </p>
                <p className="mt-0.5 text-[10px] leading-none text-slate-500 dark:text-slate-400">
                  {data.settings.gradeLevel}
                </p>
              </div>
            </button>
          </div>
        </header>

        {/* Page Main Container */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:py-6 lg:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed inset-y-0 left-0 flex w-72 flex-col bg-white shadow-2xl dark:bg-slate-900"
            >
              <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                    <Compass className="h-4 w-4" />
                  </div>
                  <span className="text-base font-bold text-slate-900 dark:text-white">
                    GradePilot
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 p-3">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActivePage(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400'
                          : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-1 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden">
        {NAV_ITEMS.filter((item) => ['dashboard', 'subjects', 'calendar', 'assistant', 'achievements'].includes(item.id)).map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium ${
                active
                  ? 'text-[#2563EB] dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

