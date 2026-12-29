import React, { useEffect, useRef, useState } from 'react';
import {
  Archive, Bell, BookOpen, CalendarDays, ChevronDown, GraduationCap, LayoutDashboard,
  Menu, Moon, PanelLeft, Plus, Search, Settings, Sparkles, Sun, UserRound,
} from 'lucide-react';
import { PageId, useGradePilot } from '../../context/GradeContext';
import { dateKey, shortDate } from '../../utils/dates';
import { Dialog } from '../ui/Primitives';
import { PageTransition } from '../ui/MotionPrimitives';
import { Brand, Navigation, pages } from './Navigation';
import { FloatingAssistant } from './FloatingAssistant';
import { SearchDialog } from './SearchDialog';

type Popup = 'alerts' | 'profile' | 'period';

function HeaderControls() {
  const { data, overall, setActivePage, openSubjectDetail, openAssignment, updateSettings } = useGradePilot();
  const { settings } = data;
  const [popup, setPopup] = useState<Popup | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const dark = settings.theme === 'dark';
  const toggle = (name: Popup) => setPopup((old) => old === name ? null : name);
  const go = (page: PageId) => { setPopup(null); setActivePage(page); };
  const initials = settings.studentName.trim().split(/\s+/).map((name) => name[0]).join('').slice(0, 2).toUpperCase();

  useEffect(() => {
    if (!popup) return;
    const outside = (event: Event) => {
      if (!controls.current?.contains(event.target as Node)) setPopup(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        controls.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
        setPopup(null);
      }
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', escape);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [popup]);

  const alerts = settings.notificationsEnabled ? [
    ...overall.attentionSubjects.map((sa) => ({
      title: sa.subject.name, detail: sa.attentionReasons.join(' · '),
      color: sa.missingCount ? '#e34d64' : '#f59e0b', run: () => openSubjectDetail(sa.subject.id),
    })),
    ...data.assignments.filter((a) => a.status === 'upcoming').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3)
      .map((a) => ({
        title: a.title, detail: (a.date < dateKey() ? 'Overdue · ' : 'Due ') + shortDate(a.date),
        color: '#5064ed', run: () => openAssignment(a),
      })),
  ] : [];

  const popover = 'overlay absolute top-full z-30 mt-2 p-2 text-sm';
  return (
    <div className="relative flex shrink-0 items-center gap-0.5 sm:gap-1.5" ref={controls}>
      <div className="relative hidden sm:block">
        <button type="button" className="flex h-10 items-center gap-2 rounded-lg px-2 text-[13px] font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-expanded={popup === 'period'} onClick={() => toggle('period')}>
          <CalendarDays size={17} className="text-slate-500 dark:text-slate-400" />
          <span className="max-w-44 truncate">{settings.academicPeriod || 'Current semester'}</span>
          <ChevronDown size={14} />
        </button>
        {popup === 'period' && (
          <div className={popover + ' left-0 w-60'}>
            <div className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">Academic year {settings.academicYear}</div>
            <button className="panel-row p-3" onClick={() => go('data-entry')}><GraduationCap size={16}/>Edit semester</button>
            <button className="panel-row p-3" onClick={() => go('semesters')}><Archive size={16}/>Semester archive</button>
          </div>
        )}
      </div>
      <button type="button" className="icon-button max-[360px]:hidden" aria-label={dark ? 'Use light theme' : 'Use dark theme'}
        onClick={() => { setPopup(null); updateSettings({ theme: dark ? 'light' : 'dark' }); }}>
        {dark ? <Sun size={20} /> : <Moon size={19} />}
      </button>
      <button type="button" className="icon-button relative" aria-label="Notifications" aria-expanded={popup === 'alerts'} onClick={() => toggle('alerts')}>
        <Bell size={20} />
        {alerts.length > 0 && <span className="absolute right-[9px] top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />}
      </button>
      {popup === 'alerts' && (
        <div className={popover + ' right-0 max-h-[70dvh] w-[min(22rem,calc(100vw-2rem))] sm:right-12'}>
          <h2 className="px-3 py-2 font-semibold">Notifications</h2>
          {alerts.map((alert, i) => (
            <button key={i} className="panel-row items-start p-3" onClick={() => { setPopup(null); alert.run(); }}>
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: alert.color }} />
              <span className="break-words font-medium">{alert.title}
                <span className="mt-0.5 block text-xs font-normal leading-relaxed text-slate-500 dark:text-slate-400">{alert.detail}</span>
              </span>
            </button>
          ))}
          {!alerts.length && <p className="p-3 text-slate-500">{settings.notificationsEnabled ? 'You’re all caught up.' : 'Notifications are off in Settings.'}</p>}
        </div>
      )}
      <span className="mx-2 hidden h-7 w-px bg-slate-200 dark:bg-slate-700 sm:block" />
      <button type="button" aria-label="Profile menu" aria-expanded={popup === 'profile'} onClick={() => toggle('profile')}
        className="flex items-center gap-2.5 rounded-lg p-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800">
        {settings.studentName === 'Maya Chen' && settings.studentEmail === 'maya.chen@lincolnprep.edu' ?
          <img className="h-9 w-9 rounded-full" src="/student.svg" alt="" /> :
          <span className="grid h-9 w-9 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">{initials || 'GP'}</span>}
        <span className="hidden max-w-36 xl:block">
          <span className="block truncate text-sm font-semibold tracking-tight">{settings.studentName || 'Student'}</span>
          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{settings.gradeLevel}</span>
        </span>
        <ChevronDown size={15} className="ml-1 hidden text-slate-500 md:block" />
      </button>
      {popup === 'profile' && (
        <div className={popover + ' right-0 w-60'}>
          <div className="border-b border-slate-100 p-3 dark:border-slate-800">
            <p className="truncate font-semibold">{settings.studentName}</p>
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{settings.schoolName}</p>
          </div>
          <button className="panel-row p-3" onClick={() => go('data-entry')}><UserRound size={16}/>Academic profile</button>
          <button className="panel-row p-3" onClick={() => go('settings')}><Settings size={16}/>Settings</button>
        </div>
      )}
    </div>
  );
}

const shortcuts = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'assistant', label: 'Assistant', icon: Sparkles },
] as const;

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { data, activePage, selectedSubjectId, setActivePage, openQuickAddAssignment } = useGradePilot();
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [compact, setCompact] = useState(false);
  const [chat, setChat] = useState(false);

  useEffect(() => {
    document.title = pages.find((item) => item.id === activePage)?.label + ' · GradePilot';
    setDrawer(false);
    setChat(false);
    window.scrollTo(0, 0);
    if (!document.querySelector('dialog[open]')) document.getElementById('main')?.focus({ preventScroll: true });
  }, [activePage, selectedSubjectId]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!document.querySelector('dialog[open]')) setSearch(true);
      }
      if (event.key === 'Escape') setChat(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  const toggleChat = () => {
    if (activePage === 'assistant') document.getElementById('assistant-question')?.focus();
    else setChat(!chat);
  };
  const add = () => data.subjects.length ? openQuickAddAssignment(activePage === 'subjects' && selectedSubjectId ? selectedSubjectId : undefined) : setActivePage('subjects');

  return (
    <div className="min-h-dvh bg-brand-bg text-[#171f36] dark:bg-[#0b1120] dark:text-slate-100">
      <a href="#main" className="skip-link">Skip to content</a>
      <aside className={`fixed inset-y-0 left-0 z-30 hidden border-r border-[#e5e8f1] dark:border-slate-800 lg:block ${compact ? 'w-[76px]' : 'w-[232px] xl:w-[244px]'}`}>
        <Navigation compact={compact} onAssistant={toggleChat} />
      </aside>
      <div className={compact ? 'lg:pl-[76px]' : 'lg:pl-[232px] xl:pl-[244px]'}>
        <header className="sticky top-0 z-20 border-b border-[#e5e8f1] bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto flex h-16 max-w-[1512px] items-center gap-1 px-3 sm:gap-3 sm:px-6 lg:h-[72px] xl:px-8 2xl:px-10">
            <button type="button" aria-label="Open navigation" className="icon-button -ml-1 lg:hidden" onClick={() => setDrawer(true)}><Menu size={22}/></button>
            <div className="sm:hidden"><Brand /></div>
            <button type="button" aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'} className="icon-button -ml-2 hidden lg:inline-flex" onClick={() => setCompact(!compact)}><PanelLeft size={19}/></button>
            <button type="button" aria-label="Open search" aria-keyshortcuts="Meta+k Control+k" onClick={() => setSearch(true)}
              className="icon-button ml-auto sm:ml-0 sm:mr-auto sm:w-full sm:max-w-[372px] sm:shrink sm:justify-start sm:gap-2.5 sm:rounded-[10px] sm:border sm:border-slate-200/70 sm:bg-[#f7f8fb] sm:px-3 sm:text-[13px] sm:text-slate-500 dark:sm:border-slate-700 dark:sm:bg-slate-800">
              <Search size={18} />
              <span className="hidden truncate sm:block">Search subjects, assignments...</span>
              <kbd className="ml-auto hidden shrink-0 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-sans text-[11px] text-slate-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 md:block">{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl'} K</kbd>
            </button>
            <HeaderControls />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto scroll-mt-20 outline-none max-w-[1512px] px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 sm:pt-7 lg:pb-10 xl:px-8 xl:pt-8 2xl:px-10">
          <PageTransition key={activePage + (selectedSubjectId ?? '')}>
            {children}
          </PageTransition>
          <footer className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
            <span>GradePilot · Academic data stored locally in your browser</span>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActivePage('privacy')}
                className="font-medium hover:text-brand-blue hover:underline dark:hover:text-indigo-300"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setActivePage('terms')}
                className="font-medium hover:text-brand-blue hover:underline dark:hover:text-indigo-300"
              >
                Terms of Use
              </button>
            </div>
          </footer>
        </main>
      </div>

      {search && <SearchDialog onClose={() => setSearch(false)} />}
      {drawer && (
        <Dialog label="Navigation" onClose={() => setDrawer(false)} className="m-0 h-dvh max-h-dvh w-[min(86vw,300px)]">
          <Navigation closeDrawer={() => setDrawer(false)} onAssistant={() => setActivePage('assistant')} />
        </Dialog>
      )}
      <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 items-center border-t border-slate-200 bg-white px-1 pt-2 pb-[calc(.5rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-slate-900 lg:hidden">
        {shortcuts.map(({ id, icon: Icon, label }, i) => (
          <React.Fragment key={id}>
            {i === 2 && <button type="button" className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-brand-blue text-white shadow-md shadow-indigo-500/20"
              aria-label={data.subjects.length ? 'Add assignment' : 'Go to My Subjects'} onClick={add}><Plus size={22} /></button>}
            <button type="button" onClick={() => setActivePage(id)} aria-current={activePage === id ? 'page' : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-1 text-[11px] font-medium ${activePage === id ? 'text-brand-blue dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}>
              <Icon size={20} />{label}
            </button>
          </React.Fragment>
        ))}
      </nav>
      <FloatingAssistant open={chat} onClose={() => setChat(false)} />
    </div>
  );
};
