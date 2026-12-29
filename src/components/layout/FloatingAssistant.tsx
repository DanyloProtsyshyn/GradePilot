import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, ExternalLink, Send, Sparkles, X } from 'lucide-react';
import { useGradePilot } from '../../context/GradeContext';
import { AssistantMessage, createAssistantProvider } from '../../services/aiAssistant';
import { RichText } from '../ui/RichText';

const QUICK_PROMPTS = [
  'Which subject should I focus on?',
  'What do I need to score to get an A?',
  'How much did my last test affect my grade?',
  'What should I do today?',
];

export const FloatingAssistant: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { data, overall, activePage, setActivePage, openSubjectDetail } = useGradePilot();
  const scrollArea = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const provider = useMemo(
    () => createAssistantProvider(data.settings.aiEndpointUrl),
    [data.settings.aiEndpointUrl]
  );

  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome-float',
      role: 'assistant',
      content:
        'Hi! I analyze your real GradePilot subjects, weights, and assignment history. Ask me anything about your grades.',
      timestamp: new Date().toISOString(),
      mode: provider.mode,
    },
  ]);

  useEffect(() => {
    if (open && scrollArea.current) scrollArea.current.scrollTop = scrollArea.current.scrollHeight;
  }, [messages, open, loading]);

  if (activePage === 'assistant') return null;

  const handleSend = async (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || loading) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
      mode: provider.mode,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!promptText) setInput('');
    setLoading(true);

    try {
      const reply = await provider.ask(
        query,
        {
          subjects: data.subjects,
          assignments: data.assignments,
          settings: data.settings,
          overall,
        },
        messages
      );
      setMessages((prev) => [...prev, reply]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 lg:bottom-4 lg:right-6">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            role="region" aria-label="AI Assistant"
            className="flex h-[min(510px,calc(100dvh-7rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                    GradePilot Analyst
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {provider.mode === 'external-api'
                      ? 'Custom API Connected'
                      : 'Local Data Engine'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setActivePage('assistant');
                  }}
                  title="Open full AI Assistant page"
                  aria-label="Open full AI Assistant page"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close assistant panel"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/60 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div ref={scrollArea} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-3.5 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                      m.role === 'user'
                        ? 'bg-[#2563EB] text-white'
                        : 'border border-slate-200/80 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/80 dark:text-slate-200'
                    }`}
                  >
                    {m.role === 'user' ? (
                      <p>{m.content}</p>
                    ) : (
                      <>
                        <RichText text={m.content} />
                        {m.suggestedSubjectId && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              openSubjectDetail(m.suggestedSubjectId!);
                            }}
                            className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline dark:text-blue-400"
                          >
                            View Subject Analytics →
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Sparkles className="h-3.5 w-3.5 animate-pulse text-[#2563EB]" />
                  Analyzing your gradebook...
                </div>
              )}
            </div>

            {/* Quick suggestions */}
            <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2 dark:border-slate-800">
              {QUICK_PROMPTS.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => handleSend(qp)}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {qp}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                autoFocus aria-label="Ask about your grades" placeholder="Ask about your grades..."
                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                aria-label="Send message"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#2563EB] text-white transition hover:bg-blue-700 disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
