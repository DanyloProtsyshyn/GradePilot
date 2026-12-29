import { describe, expect, it, vi } from 'vitest';
import {
  AssistantContext,
  createAssistantProvider,
  ExternalEndpointAssistant,
  LocalRuleBasedAssistant,
} from './aiAssistant';
import { calculateOverallStats } from '../engine/gradeEngine';
import { createSampleData } from '../data/sampleData';

function buildContext(empty = false): AssistantContext {
  const sample = createSampleData();
  const subjects = empty ? [] : sample.subjects;
  const assignments = empty ? [] : sample.assignments;
  const overall = calculateOverallStats(subjects, assignments, sample.settings);
  return {
    subjects,
    assignments,
    settings: sample.settings,
    overall,
  };
}

describe('aiAssistant', () => {
  it('guides user when no subjects exist', async () => {
    const assistant = new LocalRuleBasedAssistant();
    const reply = await assistant.ask('How am I doing?', buildContext(true));

    expect(reply.role).toBe('assistant');
    expect(reply.mode).toBe('local-analytics');
    expect(reply.content).toMatch(/do not have any subjects/i);
  });

  it('builds a study plan highlighting open deadlines and missing work', async () => {
    const assistant = new LocalRuleBasedAssistant();
    const ctx = buildContext();
    const reply = await assistant.ask('What should I do today for my study plan?', ctx);

    expect(reply.content).toMatch(/next best academic actions/i);
    expect(reply.highlights?.some((h) => h.label === 'Open Deadlines')).toBe(true);
    expect(reply.highlights?.some((h) => h.label === 'Missing Work')).toBe(true);
  });

  it('explains why a subject grade dropped', async () => {
    const assistant = new LocalRuleBasedAssistant();
    const ctx = buildContext();
    const reply = await assistant.ask('Why did my biology grade decrease?', ctx);

    expect(reply.content.toLowerCase()).toContain('bio');
    expect(reply.highlights?.some((h) => h.label === 'Current Grade')).toBe(true);
    expect(reply.suggestedSubjectId).toBeDefined();
  });

  it('calculates what score is needed to reach a target grade', async () => {
    const assistant = new LocalRuleBasedAssistant();
    const ctx = buildContext();
    const reply = await assistant.ask('What do I need to score to get an A in calculus?', ctx);

    expect(reply.content).toMatch(/target analysis/i);
    expect(reply.highlights?.some((h) => h.label === 'Required Next Score')).toBe(true);
  });

  it('reports impact of the last test or assignment', async () => {
    const assistant = new LocalRuleBasedAssistant();
    const ctx = buildContext();
    const reply = await assistant.ask('How much did my last test affect my grade?', ctx);

    expect(reply.content).toMatch(/most recent test/i);
    expect(reply.highlights?.some((h) => h.label === 'Grade Impact')).toBe(true);
  });

  it('identifies priority subject, strongest subject, and category impact', async () => {
    const assistant = new LocalRuleBasedAssistant();
    const ctx = buildContext();

    const priority = await assistant.ask('Which subject should I focus on?', ctx);
    expect(priority.content).toMatch(/prioritize/i);
    expect(priority.suggestedSubjectId).toBeDefined();

    const strongest = await assistant.ask('What is my strongest subject?', ctx);
    expect(strongest.content).toMatch(/strongest subject/i);

    const category = await assistant.ask('Which assignment category affects my GPA the most?', ctx);
    expect(category.content).toMatch(/largest combined grading share/i);
  });

  it('returns subject-specific summary and general snapshot fallback', async () => {
    const assistant = new LocalRuleBasedAssistant();
    const ctx = buildContext();

    const firstSubject = ctx.subjects[0];
    const summary = await assistant.ask(`Tell me about ${firstSubject.name}`, ctx);
    expect(summary.content).toContain(`${firstSubject.name} Summary`);

    const overview = await assistant.ask('Give me a quick overview', ctx);
    expect(overview.content).toMatch(/live academic snapshot/i);
    expect(overview.highlights?.some((h) => h.label === 'Unweighted GPA')).toBe(true);
  });

  it('uses external endpoint when configured and falls back cleanly on error', async () => {
    const ctx = buildContext();
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({ reply: 'Custom proxy response!' }),
    } as Response);

    const provider = createAssistantProvider('https://example.com/api/assistant');
    expect(provider).toBeInstanceOf(ExternalEndpointAssistant);

    const okReply = await provider.ask('Hello', ctx, []);
    expect(okReply.mode).toBe('external-api');
    expect(okReply.content).toBe('Custom proxy response!');
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockRejectedValueOnce(new Error('Network down'));
    const fallbackReply = await provider.ask('What is my strongest subject?', ctx, []);
    expect(fallbackReply.mode).toBe('local-analytics');
    expect(fallbackReply.content).toMatch(/External endpoint unreachable: Network down/i);
    expect(fallbackReply.content).toMatch(/strongest subject/i);
  });
});
