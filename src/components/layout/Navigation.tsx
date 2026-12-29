import { motion } from 'framer-motion';
import {
  Archive, BookOpen, Calculator, CalendarDays, ChartNoAxesCombined, ClipboardList,
  FileChartColumn, FileText, FlaskConical, LayoutDashboard, LucideIcon, PenLine, Settings,
  ShieldCheck, Sparkles, Trophy, X, ArrowUpRight,
} from 'lucide-react';
import { PageId, useGradePilot } from '../../context/GradeContext';
import { MOTION_SPRING } from '../ui/MotionPrimitives';

interface NavItem {
  id: PageId;
  label: string;
  icon: LucideIcon;
}

const groups: { title: string; items: NavItem[] }[] = [
  { title: 'Workspace', items: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'subjects', label: 'My Subjects', icon: BookOpen },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'planner', label: 'Study Planner', icon: ClipboardList },
    { id: 'achievements', label: 'Achievements', icon: Trophy },
  ] },
  { title: 'Tools', items: [
    { id: 'analytics', label: 'Grade Analytics', icon: ChartNoAxesCombined },
    { id: 'gpa-calculator', label: 'GPA Calculator', icon: Calculator },
    { id: 'simulator', label: 'Grade Simulator', icon: FlaskConical },
    { id: 'reports', label: 'Reports & Forecast', icon: FileChartColumn },
  ] },
  { title: 'Manage', items: [
    { id: 'semesters', label: 'Semesters', icon: Archive },
    { id: 'data-entry', label: 'Data Entry', icon: PenLine },
    { id: 'settings', label: 'Settings', icon: Settings },
  ] },
];

export const pages: NavItem[] = [
  ...groups.flatMap((group) => group.items),
  { id: 'assistant', label: 'AI Assistant', icon: Sparkles },
  { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'terms', label: 'Terms of Use', icon: FileText },
];

export function Brand({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { setActivePage } = useGradePilot();
  return (
    <button type="button" aria-label="GradePilot home" onClick={() => { setActivePage('dashboard'); onNavigate?.(); }}
      className="flex items-center gap-2 rounded-lg text-[19px] font-bold tracking-[-.055em] lg:text-[22px]">
      <img src="/gradepilot.svg" width="36" height="36" className="h-8 w-8 lg:h-9 lg:w-9" alt="" />
      {!compact && 'GradePilot'}
    </button>
  );
}

interface NavigationProps {
  compact?: boolean;
  closeDrawer?: () => void;
  onAssistant: () => void;
}

export function Navigation({ compact = false, closeDrawer, onAssistant }: NavigationProps) {
  const { data, activePage, setActivePage } = useGradePilot();

  return (
    <div className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className={`flex h-[72px] shrink-0 items-center ${compact ? 'justify-center' : 'justify-between px-6'}`}>
        <Brand compact={compact} onNavigate={closeDrawer} />
        {closeDrawer && <button type="button" className="icon-button" onClick={closeDrawer} aria-label="Close navigation"><X size={20}/></button>}
      </div>
      <nav aria-label="Main" className={`sidebar-nav flex-1 overflow-y-auto py-4 ${compact ? 'px-3' : 'px-4'}`}>
        {groups.map(({ title, items }) => (
          <section key={title} className="nav-group">
            <h2 className={compact ? 'sr-only' : 'mb-2 px-3 text-[11px] font-semibold uppercase tracking-[.105em] text-[#828ba0] dark:text-slate-400'}>{title}</h2>
            {items.map(({ id, label, icon: Icon }) => {
              const active = id === activePage;
              return (
                <button key={id} type="button" aria-label={label} title={compact ? label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={`nav-item relative my-0.5 flex h-[42px] w-full items-center gap-3 rounded-[10px] text-[14px] tracking-[-.012em] transition-colors ${compact ? 'justify-center' : 'px-3'} ${
                    active ? 'font-semibold text-[#4350e3] dark:text-indigo-300'
                      : 'font-medium text-[#535e75] hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                  onClick={() => { setActivePage(id); closeDrawer?.(); }}>
                  {active && (
                    <motion.span
                      layoutId={closeDrawer ? 'drawer-nav-active-bg' : 'sidebar-nav-active-bg'}
                      transition={MOTION_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 -z-0 rounded-[10px] bg-[#ecedff] dark:bg-indigo-500/20"
                    />
                  )}
                  <Icon size={19} strokeWidth={active ? 2 : 1.8} className={`relative z-10 ${active ? '' : 'text-[#768198] dark:text-slate-400'}`} fill={id === 'dashboard' && active ? 'currentColor' : 'none'} />
                  {!compact && <span className="relative z-10">{label}</span>}
                  {id === 'subjects' && !compact && (
                    <span className="relative z-10 ml-auto rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{data.subjects.length}</span>
                  )}
                </button>
              );
            })}
          </section>
        ))}
      </nav>
      <div className={compact ? 'p-3' : 'assistant-slot p-4 pt-2'}>
        <button type="button" aria-label="AI Assistant" title="AI Assistant" onClick={() => { closeDrawer?.(); onAssistant(); }}
          className={`group relative flex w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#f3f2ff] to-[#e7edff] text-left text-indigo-950 ring-1 ring-indigo-100 transition hover:ring-indigo-300 dark:from-indigo-950 dark:to-indigo-900 dark:text-white dark:ring-indigo-800 ${compact ? 'h-11 items-center justify-center' : 'assistant-tile flex-col px-3.5 py-3'}`}>
          <span className="flex w-full items-center justify-center gap-2 text-sm font-semibold tracking-tight">
            <Sparkles size={19} className="text-indigo-600 dark:text-indigo-300" />
            {!compact && <>AI Assistant<ArrowUpRight size={16} className="ml-auto text-indigo-500 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 dark:text-indigo-300" /></>}
          </span>
          {!compact && <>
            <span className="mt-1.5 text-xs text-slate-600 dark:text-indigo-200">Ask about your grades</span>
            <img src="/hills.svg" alt="" className="absolute inset-x-0 bottom-0 w-full dark:opacity-60" />
          </>}
        </button>
      </div>
    </div>
  );
}
