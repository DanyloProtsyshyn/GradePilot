import { useEffect, useState } from 'react';
import { BookOpen, CornerDownLeft, FileText, Search, X } from 'lucide-react';
import { useGradePilot } from '../../context/GradeContext';
import { CATEGORY_LABELS } from '../../engine/gradeEngine';
import { shortDate } from '../../utils/dates';
import { Dialog } from '../ui/Primitives';
import { pages } from './Navigation';

export function SearchDialog({ onClose }: { onClose: () => void }) {
  const { data, openSubjectDetail, openAssignment, setActivePage } = useGradePilot();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const term = query.trim().toLowerCase();
  const matches = (...parts: (string | undefined)[]) => parts.some((part) => part?.toLowerCase().includes(term));
  const subjects = new Map(data.subjects.map((s) => [s.id, s]));
  const results = [
    ...data.subjects.filter((s) => matches(s.name, s.teacher, s.code)).map((s) => ({
      title: s.name, detail: s.code || 'Subject', icon: BookOpen, color: s.color, run: () => openSubjectDetail(s.id),
    })),
    ...data.assignments.filter((a) => term && matches(a.title, CATEGORY_LABELS[a.category], subjects.get(a.subjectId)?.name))
      .sort((a, b) => b.date.localeCompare(a.date)).map((a) => ({
        title: a.title, detail: [subjects.get(a.subjectId)?.name, shortDate(a.date)].filter(Boolean).join(' · '),
        icon: FileText, color: subjects.get(a.subjectId)?.color, run: () => openAssignment(a),
      })),
    ...pages.filter((p) => matches(p.label)).map((p) => ({
      title: p.label, detail: 'Go to page', icon: p.icon, color: undefined, run: () => setActivePage(p.id),
    })),
  ];
  function choose(i: number) {
    if (!results[i]) return;
    onClose();
    results[i].run();
  }
  useEffect(() => {
    document.getElementById('result-' + index)?.scrollIntoView?.({ block: 'nearest' });
  }, [index, query]);

  return (
    <Dialog label="Search GradePilot" onClose={onClose} className="overlay mt-[9dvh] w-[calc(100%-1.5rem)] max-w-xl">
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-2 dark:border-slate-800">
        <Search size={19} className="text-slate-500" />
        <input className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none" placeholder="Search subjects, assignments, pages…"
          aria-label="Search GradePilot" role="combobox" aria-expanded={true} aria-controls="search-results"
          aria-activedescendant={results.length ? 'result-' + index : undefined} data-initial-focus
          value={query} onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !results.length) return;
            if (e.key === 'Enter') {
              // The selected result can focus an input in a new form during this event.
              e.preventDefault();
              choose(index);
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((index + (e.key === 'ArrowUp' ? -1 : 1) + results.length) % results.length);
            }
          }} />
        <button type="button" className="icon-button" aria-label="Close search" onClick={onClose}><X size={18} /></button>
      </div>
      <div className="max-h-[60dvh] overflow-auto p-2" id="search-results" role="listbox" aria-label="Search results">
        {results.map(({ title, detail, icon: Icon, color }, i) => (
          <button key={i} role="option" aria-selected={i === index} id={'result-' + i} type="button" tabIndex={-1}
            className={`panel-row px-3 py-2.5 ${i === index ? 'bg-indigo-50 dark:bg-indigo-950' : ''}`}
            onClick={() => choose(i)}>
            <Icon size={17} className="text-slate-500 dark:text-slate-400" style={{ color }} />
            <span className="min-w-0">
              <span className="block truncate font-medium">{title}</span>
              <span className="block truncate text-xs text-slate-500 dark:text-slate-400">{detail}</span>
            </span>
            {i === index && <CornerDownLeft size={15} className="ml-auto text-slate-400" />}
          </button>
        ))}
      </div>
      {!results.length && <p role="status" className="px-5 pb-6 text-sm text-slate-500">No results. Try another name or course code.</p>}
    </Dialog>
  );
}
