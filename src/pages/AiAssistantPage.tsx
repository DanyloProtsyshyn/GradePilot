import React, { useMemo, useRef, useState } from 'react';
import { Bot, Cpu, Send, Sparkles, Trash2 } from 'lucide-react';
import { useGradePilot } from '../context/GradeContext';
import { AssistantMessage, createAssistantProvider } from '../services/aiAssistant';
import { Badge, Card } from '../components/ui/Primitives';
import { RichText } from '../components/ui/RichText';

const SUGGESTED_QUESTIONS = [
  'Why did my Biology grade decrease?',
  'Which subject should I focus on?',
  'How much did my last test affect my grade?',
  'What do I need to score to get an A?',
  'Which assignment category affects my GPA the most?',
  'Am I improving in Calculus?',
  'What is my strongest subject?',
  'How can I improve my overall academic performance?',
  'What should I do today?',
  'Create a study plan around my deadlines',
];

export const AiAssistantPage: React.FC = () => {
  const { data, overall, openSubjectDetail, setActivePage } = useGradePilot();

  const provider = useMemo(
    () => createAssistantProvider(data.settings.aiEndpointUrl),
    [data.settings.aiEndpointUrl]
  );

  const welcomeMessage = useMemo<AssistantMessage>(
    () => ({
      id: 'welcome',
      role: 'assistant',
      content: `Hello **${data.settings.studentName}**! I am your GradePilot Academic Analyst.\n\nI inspect your real stored subjects, category weights, and assignment history to explain grade changes, pinpoint bottlenecks, and calculate target scores.`,
      timestamp: new Date().toISOString(),
      mode: provider.mode,
      highlights: [
        { label: 'Unweighted GPA', value: overall.unweightedGpa.toFixed(2), tone: 'neutral' },
        { label: 'Weighted GPA', value: overall.weightedGpa.toFixed(2), tone: 'positive' },
        {
          label: 'Overall Avg',
          value: `${overall.overallAveragePercentage.toFixed(1)}%`,
          tone: 'neutral',
        },
      ],
    }),
    [data.settings.studentName, provider.mode, overall.unweightedGpa, overall.weightedGpa, overall.overallAveragePercentage]
  );

  const [conversation, setConversation] = useState<AssistantMessage[]>([]);
  const messages = useMemo(
    () => (conversation.length > 0 ? conversation : [welcomeMessage]),
    [conversation, welcomeMessage]
  );

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const handleAsk = async (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || loading) return;

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: query,
      timestamp: new Date().toISOString(),
      mode: provider.mode,
    };

    const nextHistory = conversation.length > 0 ? [...conversation, userMsg] : [welcomeMessage, userMsg];
    setConversation(nextHistory);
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
        nextHistory
      );
      setConversation((prev) => [...prev, reply]);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth' }), 60);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setConversation([]);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            AI Academic Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Ask questions about your grades, category weights, and study priorities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={provider.mode === 'external-api' ? 'green' : 'blue'}>
            <Cpu className="h-3.5 w-3.5" />
            {provider.mode === 'external-api'
              ? 'Custom AI Endpoint Active'
              : 'Local Analytics Engine (No External API Key)'}
          </Badge>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear Chat
          </button>
        </div>
      </div>

      {/* Honest Mode Explanation Banner */}
      {provider.mode === 'local-analytics' && (
        <div className="flex flex-col justify-between gap-2 rounded-2xl border border-blue-200/80 bg-blue-50/60 px-4 py-3 text-xs text-slate-700 sm:flex-row sm:items-center dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-300">
          <span>
            <strong>Transparent Mode:</strong> No external LLM API key is configured, so responses are powered directly by GradePilot&rsquo;s deterministic grade analytics engine using your live data.
          </span>
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            className="shrink-0 font-semibold text-[#2563EB] hover:underline dark:text-blue-400"
          >
            Configure API Endpoint →
          </button>
        </div>
      )}

      {/* Main Chat Container */}
      <Card className="flex h-[calc(100vh-19rem)] min-h-[440px] flex-col overflow-hidden">
        {/* Messages */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2563EB] text-white">
                  <Bot className="h-4 w-4" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm sm:max-w-[75%] ${
                  m.role === 'user'
                    ? 'bg-[#2563EB] text-white'
                    : 'border border-slate-200/80 bg-slate-50/80 text-slate-700 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-200'
                }`}
              >
                {m.role === 'user' ? (
                  <p>{m.content}</p>
                ) : (
                  <div className="space-y-3">
                    <RichText text={m.content} />

                    {m.highlights && m.highlights.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {m.highlights.map((h, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                          >
                            <span className="text-slate-400">{h.label}: </span>
                            <span
                              className={`font-mono-num font-semibold ${
                                h.tone === 'positive'
                                  ? 'text-[#16A34A]'
                                  : h.tone === 'danger'
                                    ? 'text-[#DC2626]'
                                    : h.tone === 'warning'
                                      ? 'text-[#F59E0B]'
                                      : 'text-slate-900 dark:text-white'
                              }`}
                            >
                              {h.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {m.suggestedSubjectId && (
                      <div>
                        <button
                          type="button"
                          onClick={() => openSubjectDetail(m.suggestedSubjectId!)}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-400"
                        >
                          Open Subject Analytics →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Sparkles className="h-4 w-4 animate-pulse text-[#2563EB]" />
              Calculating answer from your gradebook...
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Suggested Questions */}
        <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAsk(q)}
                className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="flex items-center gap-3 border-t border-slate-100 p-4 dark:border-slate-800"
        >
          <input
            id="assistant-question"
            aria-label="Ask about your grades"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask e.g. 'Why did my Biology grade decrease?' or 'What do I need to get an A?'"
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-[#2563EB] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Ask</span>
          </button>
        </form>
      </Card>
    </div>
  );
};

