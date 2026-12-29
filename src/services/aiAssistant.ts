import {
  AcademicSettings,
  Assignment,
  OverallAnalytics,
  Subject,
  SubjectAnalytics,
} from '../types/grade';
import {
  calculateTargetGradeRequirement,
  CATEGORY_LABELS,
  getActiveScale,
} from '../engine/gradeEngine';
import { dateKey } from '../utils/dates';

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode: 'local-analytics' | 'external-api';
  highlights?: Array<{ label: string; value: string; tone?: 'positive' | 'warning' | 'danger' | 'neutral' }>;
  suggestedSubjectId?: string;
}

export interface AssistantContext {
  subjects: Subject[];
  assignments: Assignment[];
  settings: AcademicSettings;
  overall: OverallAnalytics;
}

export interface IAIAssistantProvider {
  readonly mode: 'local-analytics' | 'external-api';
  readonly providerLabel: string;
  ask(
    query: string,
    context: AssistantContext,
    history: AssistantMessage[]
  ): Promise<AssistantMessage>;
}

function findMentionedSubject(
  query: string,
  subjectAnalytics: SubjectAnalytics[]
): SubjectAnalytics | null {
  const q = query.toLowerCase();
  // Match full name first, then meaningful tokens (e.g. "biology", "calc", "math", "english", "cs", "history", "chem")
  for (const sa of subjectAnalytics) {
    if (q.includes(sa.subject.name.toLowerCase())) return sa;
    if (sa.subject.code && q.includes(sa.subject.code.toLowerCase())) return sa;
  }

  const aliases: Array<[string[], string[]]> = [
    [['math', 'calc', 'calculus'], ['calc', 'math']],
    [['bio', 'biology'], ['bio']],
    [['eng', 'english', 'lit', 'literature'], ['eng', 'lit']],
    [['cs', 'comp sci', 'computer'], ['computer', 'cs']],
    [['hist', 'history'], ['hist']],
    [['chem', 'chemistry'], ['chem']],
  ];

  for (const [queryTerms, subjectTerms] of aliases) {
    if (queryTerms.some((t) => q.includes(t))) {
      const match = subjectAnalytics.find((sa) =>
        subjectTerms.some((st) => sa.subject.name.toLowerCase().includes(st))
      );
      if (match) return match;
    }
  }

  for (const sa of subjectAnalytics) {
    const words = sa.subject.name
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length >= 4 && !['honors', 'studies', 'principles'].includes(w));
    if (words.some((w) => q.includes(w))) return sa;
  }

  return null;
}

function createResponse(
  content: string,
  highlights?: AssistantMessage['highlights'],
  suggestedSubjectId?: string,
  mode: AssistantMessage['mode'] = 'local-analytics'
): AssistantMessage {
  return {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    role: 'assistant',
    content,
    timestamp: new Date().toISOString(),
    mode,
    highlights,
    suggestedSubjectId,
  };
}

/**
 * Local data-driven academic analyst. Uses real calculations from gradeEngine
 * and never fabricates external LLM connectivity.
 */
export class LocalRuleBasedAssistant implements IAIAssistantProvider {
  readonly mode = 'local-analytics' as const;
  readonly providerLabel = 'Local Analytics Engine (Offline — No External API Configured)';

  async ask(query: string, ctx: AssistantContext): Promise<AssistantMessage> {
    const q = query.toLowerCase().trim();
    const { overall, settings } = ctx;
    const scale = getActiveScale(settings);

    if (ctx.subjects.length === 0) {
      return createResponse(
        'You do not have any subjects added yet. Add your first subject and some assignments in **My Subjects** so I can analyze your grades, trends, and category weights.'
      );
    }

    const mentioned = findMentionedSubject(q, overall.subjectAnalytics);

    // 1. A concrete study plan based on deadlines, missing work, and grade risk.
    if (
      q.includes('study plan') ||
      q.includes('plan my') ||
      q.includes('what should i do') ||
      q.includes('today') ||
      q.includes('schedule') ||
      q.includes('deadline')
    ) {
      const subjectMap = new Map(ctx.subjects.map((subject) => [subject.id, subject]));
      const today = dateKey();
      const pending = ctx.assignments
        .filter((assignment) => assignment.status !== 'completed')
        .sort((a, b) => {
          const urgencyA = (a.status === 'missing' ? -1000000 : 0) + a.date.localeCompare(today);
          const urgencyB = (b.status === 'missing' ? -1000000 : 0) + b.date.localeCompare(today);
          return urgencyA - urgencyB;
        });
      const actions: string[] = [];

      const missing = pending.filter((assignment) => assignment.status === 'missing');
      if (missing[0]) {
        const item = missing[0];
        actions.push(`1. **Resolve ${item.title}** for **${subjectMap.get(item.subjectId)?.name ?? 'its subject'}** first. It is marked missing and currently counts as 0%.`);
      }

      const nextDue = pending.find((assignment) => assignment.status === 'upcoming');
      if (nextDue) {
        const subject = subjectMap.get(nextDue.subjectId);
        const subjectAnalytics = overall.subjectAnalytics.find((item) => item.subject.id === nextDue.subjectId);
        const riskNote = subjectAnalytics && (subjectAnalytics.currentPercentage ?? 100) < subjectAnalytics.subject.targetGrade
          ? ` This course is below its ${subjectAnalytics.subject.targetGrade}% target.`
          : '';
        actions.push(`${actions.length + 1}. **Prepare ${nextDue.title}** (${CATEGORY_LABELS[nextDue.category]}) for **${subject?.name ?? 'your course'}** by ${nextDue.date}.${riskNote}`);
      }

      const attention = mentioned ?? overall.attentionSubjects[0];
      if (attention) {
        const category = attention.weakestCategory;
        actions.push(`${actions.length + 1}. Spend a focused session on **${attention.subject.name}**${category ? `, especially ${category.label} (${category.averagePercent?.toFixed(1)}% average)` : ''}. It has the strongest current need for attention.`);
      }

      if (actions.length === 0) {
        actions.push('1. No urgent work is recorded. Add your next assignment or exam to the deadline calendar so I can prioritize it.');
      }

      return createResponse(
        `**Your next best academic actions:**\n\n${actions.join('\n\n')}\n\nUse the **Deadline Calendar** to mark work complete as you finish it.`,
        [
          { label: 'Open Deadlines', value: `${pending.length}`, tone: pending.length > 0 ? 'warning' : 'positive' },
          { label: 'Missing Work', value: `${overall.missingAssignments}`, tone: overall.missingAssignments > 0 ? 'danger' : 'positive' },
          { label: 'Priority Course', value: attention?.subject.name ?? 'None', tone: attention ? 'warning' : 'positive' },
        ],
        attention?.subject.id
      );
    }

    // 2. "Why did my [Subject] grade decrease / drop?"
    if (
      (q.includes('why') || q.includes('decrease') || q.includes('drop') || q.includes('down') || q.includes('fell')) &&
      (mentioned || overall.decliningSubjects.length > 0)
    ) {
      const target = mentioned ?? overall.decliningSubjects[0];
      if (!target) {
        return createResponse(
          'None of your subjects are currently showing a downward trend. All graded courses are either stable or improving!'
        );
      }

      const negativeSteps = [...target.gradeHistory]
        .filter((h) => h.impactDelta < -0.2 || h.status === 'missing')
        .sort((a, b) => a.impactDelta - b.impactDelta);

      const missingItems = target.gradeHistory.filter((h) => h.status === 'missing');
      const lines: string[] = [];

      lines.push(
        `**${target.subject.name}** is currently at **${target.currentPercentage?.toFixed(1) ?? '—'}% (${target.letterGrade})**${
          target.trend === 'declining'
            ? `, down **${Math.abs(target.trendDelta).toFixed(1)} percentage points** recently.`
            : '.'
        }`
      );

      if (missingItems.length > 0) {
        const m = missingItems[0];
        lines.push(
          `\n• **Missing Work Impact:** "${m.title}" (${CATEGORY_LABELS[m.category]}) is marked **missing** (counted as 0%), which changed your grade by **${m.impactDelta.toFixed(1)}%**.`
        );
      }

      const lowScored = negativeSteps.filter((s) => s.status !== 'missing').slice(0, 2);
      for (const item of lowScored) {
        lines.push(
          `\n• **Lower Assessment Score:** "${item.title}" (${CATEGORY_LABELS[item.category]}) scored **${item.scorePercent.toFixed(1)}%**, shifting your overall subject grade by **${item.impactDelta.toFixed(1)}%**.`
        );
      }

      if (target.weakestCategory && target.weakestCategory.averagePercent !== null) {
        lines.push(
          `\n• **Category Analysis:** Your lowest category in ${target.subject.name} is **${target.weakestCategory.label}** (${target.weakestCategory.averagePercent.toFixed(1)}% average, carrying ${target.weakestCategory.effectiveWeight.toFixed(0)}% effective weight).`
        );
      }

      return createResponse(
        lines.join(''),
        [
          {
            label: 'Current Grade',
            value: `${target.currentPercentage?.toFixed(1) ?? '—'}% (${target.letterGrade})`,
            tone: (target.currentPercentage ?? 0) < 82 ? 'warning' : 'neutral',
          },
          {
            label: 'Recent Trend',
            value: `${target.trendDelta >= 0 ? '+' : ''}${target.trendDelta.toFixed(1)}%`,
            tone: target.trendDelta < 0 ? 'danger' : 'positive',
          },
          {
            label: 'Missing Items',
            value: `${target.missingCount}`,
            tone: target.missingCount > 0 ? 'danger' : 'positive',
          },
        ],
        target.subject.id
      );
    }

    // 2. "What do I need to score to get an A?" / Target grade question
    if (
      q.includes('need to score') ||
      q.includes('get an a') ||
      q.includes('get a ') ||
      q.includes('target') ||
      q.includes('what score')
    ) {
      const targetSubj =
        mentioned ??
        overall.attentionSubjects[0] ??
        overall.subjectAnalytics.find((s) => s.currentPercentage !== null);

      if (!targetSubj) {
        return createResponse('Add at least one graded assignment first so I can calculate target scores.');
      }

      // Find "A" threshold in active scale (or 90% fallback)
      const aTier =
        scale.tiers.find((t) => t.letter === 'A-') ??
        scale.tiers.find((t) => t.letter.startsWith('A')) ??
        { letter: 'A', minPercent: 90 };
      const goalPercent = aTier.minPercent;

      // Pick highest-weighted category (or tests)
      const primaryCat =
        targetSubj.categoryBreakdown.find((c) => c.configuredWeight > 0)?.category ?? 'tests';

      const req = calculateTargetGradeRequirement(
        targetSubj.subject,
        ctx.assignments.filter((a) => a.subjectId === targetSubj.subject.id),
        goalPercent,
        primaryCat,
        scale,
        settings,
        100
      );

      return createResponse(
        `**Target Analysis for ${targetSubj.subject.name}** (Goal: **${goalPercent}% / ${aTier.letter}** on next **${CATEGORY_LABELS[primaryCat]}**):\n\n${req.explanation}\n\nYou can fine-tune the exact assessment category and point value in the **Grade Simulator**.`,
        [
          {
            label: 'Current Grade',
            value: `${targetSubj.currentPercentage?.toFixed(1) ?? '—'}%`,
            tone: 'neutral',
          },
          {
            label: `Goal (${aTier.letter})`,
            value: `${goalPercent}%`,
            tone: 'positive',
          },
          {
            label: 'Required Next Score',
            value:
              req.requiredScorePercent !== null
                ? `${req.requiredScorePercent.toFixed(1)}%`
                : 'N/A',
            tone:
              req.status === 'impossible'
                ? 'danger'
                : req.status === 'already_achieved'
                  ? 'positive'
                  : 'warning',
          },
        ],
        targetSubj.subject.id
      );
    }

    // 3. "Which assignment category affects my GPA the most?"
    // Checked before generic "affect" so category questions route here accurately.
    if (q.includes('category') || q.includes('weight')) {
      if (overall.categoryPerformance.length === 0) {
        return createResponse('No graded category data is available yet.');
      }
      const topCat = overall.categoryPerformance[0];
      const weakestCat = [...overall.categoryPerformance].sort(
        (a, b) => a.averagePercent - b.averagePercent
      )[0];

      return createResponse(
        `Across all your subjects, **${topCat.label}** carries the largest combined grading share at **${topCat.totalWeightShare}%** (averaging **${topCat.averagePercent}%** across ${topCat.assignmentsCount} items).\n\nMeanwhile, your lowest-scoring category overall is **${weakestCat.label}** at **${weakestCat.averagePercent}%**. Improving high-weight categories like ${topCat.label} moves your GPA fastest.`,
        [
          { label: 'Highest Impact Category', value: `${topCat.label} (${topCat.totalWeightShare}%)`, tone: 'neutral' },
          { label: 'Lowest Category Avg', value: `${weakestCat.label} (${weakestCat.averagePercent}%)`, tone: weakestCat.averagePercent < 85 ? 'warning' : 'positive' },
        ]
      );
    }

    // 4. "How much did my last test / assignment affect my grade?"
    if (q.includes('last test') || q.includes('last assignment') || q.includes('affect')) {
      const pool = mentioned ? [mentioned] : overall.subjectAnalytics;
      const allHistory = pool.flatMap((sa) =>
        sa.gradeHistory.map((h) => ({ ...h, subjectName: sa.subject.name, subjectId: sa.subject.id }))
      );
      const testsOnly = q.includes('test')
        ? allHistory.filter((h) => h.category === 'tests' || h.category === 'exams')
        : allHistory;
      const sorted = (testsOnly.length > 0 ? testsOnly : allHistory).sort((a, b) =>
        b.date.localeCompare(a.date)
      );

      if (sorted.length === 0) {
        return createResponse('No graded tests or assignments were found to measure impact.');
      }

      const last = sorted[0];
      const before =
        last.cumulativeGradeBefore !== null
          ? `${last.cumulativeGradeBefore.toFixed(1)}%`
          : 'N/A (first graded item)';

      return createResponse(
        `Your most recent ${q.includes('test') ? 'test/exam' : 'graded item'} was **${last.title}** in **${last.subjectName}** (${last.date}).\n\n• Score: **${last.scorePercent.toFixed(1)}%**\n• Grade before: **${before}**\n• Grade after: **${last.cumulativeGradeAfter.toFixed(1)}%**\n• Net impact: **${last.impactDelta >= 0 ? '+' : ''}${last.impactDelta.toFixed(2)} percentage points**`,
        [
          { label: 'Assignment Score', value: `${last.scorePercent.toFixed(1)}%`, tone: last.scorePercent >= 85 ? 'positive' : 'warning' },
          {
            label: 'Grade Impact',
            value: `${last.impactDelta >= 0 ? '+' : ''}${last.impactDelta.toFixed(2)}%`,
            tone: last.impactDelta >= 0 ? 'positive' : 'danger',
          },
        ],
        last.subjectId
      );
    }

    // 4. "Which subject should I focus on?"
    if (q.includes('focus') || q.includes('priority') || q.includes('weakest') || q.includes('worst')) {
      const ranked = [...overall.subjectAnalytics]
        .filter((s) => s.currentPercentage !== null)
        .sort((a, b) => {
          const scoreA = (a.currentPercentage ?? 100) - a.missingCount * 8 + (a.trendDelta < 0 ? a.trendDelta * 2 : 0);
          const scoreB = (b.currentPercentage ?? 100) - b.missingCount * 8 + (b.trendDelta < 0 ? b.trendDelta * 2 : 0);
          return scoreA - scoreB;
        });

      const topPriority = ranked[0];
      if (!topPriority) {
        return createResponse('Add graded assignments to see which subject needs the most attention.');
      }

      const reasons =
        topPriority.attentionReasons.length > 0
          ? topPriority.attentionReasons.join('; ')
          : `Lowest current average (${topPriority.currentPercentage?.toFixed(1)}%)`;

      return createResponse(
        `You should prioritize **${topPriority.subject.name}** right now.\n\n• **Why:** ${reasons}.\n• **Current Standing:** ${topPriority.currentPercentage?.toFixed(1)}% (${topPriority.letterGrade}) vs. your ${topPriority.subject.targetGrade}% target.\n• **Action Step:** ${
          topPriority.missingCount > 0
            ? `Submit your ${topPriority.missingCount} missing assignment(s) immediately — turning a 0% into a passing score produces the largest instant GPA jump.`
            : topPriority.weakestCategory
              ? `Focus study time on **${topPriority.weakestCategory.label}** (${topPriority.weakestCategory.averagePercent?.toFixed(1)}% avg, ${topPriority.weakestCategory.effectiveWeight.toFixed(0)}% weight).`
              : 'Prepare early for the next high-weight assessment.'
        }`,
        [
          { label: 'Priority Subject', value: topPriority.subject.name, tone: 'warning' },
          { label: 'Current Grade', value: `${topPriority.currentPercentage?.toFixed(1)}%`, tone: 'danger' },
        ],
        topPriority.subject.id
      );
    }

    // 6. "Am I improving in [Subject]?"
    if ((q.includes('improving') || q.includes('trend') || q.includes('progress')) && mentioned) {
      const t = mentioned;
      const first = t.gradeHistory[0]?.cumulativeGradeAfter;
      const last = t.gradeHistory[t.gradeHistory.length - 1]?.cumulativeGradeAfter;
      return createResponse(
        `In **${t.subject.name}**, your trend is currently **${t.trend.toUpperCase()}** (${t.trendDelta >= 0 ? '+' : ''}${t.trendDelta.toFixed(1)}% over recent graded work).\n\n• Current Grade: **${t.currentPercentage?.toFixed(1) ?? '—'}% (${t.letterGrade})**\n• Trajectory: ${first !== undefined && last !== undefined ? `Started at **${first.toFixed(1)}%** and currently sit at **${last.toFixed(1)}%** across ${t.totalGradedCount} graded items.` : 'Need more graded items to trace a trajectory.'}`,
        [
          { label: 'Trend', value: t.trend.toUpperCase(), tone: t.trend === 'improving' ? 'positive' : t.trend === 'declining' ? 'danger' : 'neutral' },
          { label: 'Recent Shift', value: `${t.trendDelta >= 0 ? '+' : ''}${t.trendDelta.toFixed(1)}%`, tone: t.trendDelta >= 0 ? 'positive' : 'danger' },
        ],
        t.subject.id
      );
    }

    // 7. "What is my strongest subject?"
    if (q.includes('strongest') || q.includes('best subject') || q.includes('highest')) {
      const best = overall.topSubjects[0];
      if (!best) {
        return createResponse('No graded subjects found yet.');
      }
      return createResponse(
        `Your strongest subject is **${best.subject.name}** at **${best.currentPercentage?.toFixed(1)}% (${best.letterGrade})**.\n\n• Weighted GPA contribution: **${best.weightedGpa?.toFixed(2)}**\n• Strongest category: **${best.strongestCategory?.label ?? 'N/A'}** (${best.strongestCategory?.averagePercent?.toFixed(1) ?? '—'}%)`,
        [
          { label: 'Top Subject', value: best.subject.name, tone: 'positive' },
          { label: 'Grade', value: `${best.currentPercentage?.toFixed(1)}% (${best.letterGrade})`, tone: 'positive' },
        ],
        best.subject.id
      );
    }

    // 8. Subject-specific summary if a subject was mentioned
    if (mentioned) {
      return createResponse(
        `**${mentioned.subject.name} Summary:**\n• Current Grade: **${mentioned.currentPercentage?.toFixed(1) ?? '—'}% (${mentioned.letterGrade})**\n• Weighted GPA: **${mentioned.weightedGpa?.toFixed(2) ?? '—'}** (Unweighted: ${mentioned.unweightedGpa?.toFixed(2) ?? '—'})\n• Trend: **${mentioned.trend}** (${mentioned.trendDelta >= 0 ? '+' : ''}${mentioned.trendDelta.toFixed(1)}%)\n• Strongest Category: **${mentioned.strongestCategory?.label ?? 'N/A'}** (${mentioned.strongestCategory?.averagePercent?.toFixed(1) ?? '—'}%)\n• Weakest Category: **${mentioned.weakestCategory?.label ?? 'N/A'}** (${mentioned.weakestCategory?.averagePercent?.toFixed(1) ?? '—'}%)`,
        [
          { label: 'Grade', value: `${mentioned.currentPercentage?.toFixed(1) ?? '—'}%`, tone: 'neutral' },
          { label: 'Completed / Missing', value: `${mentioned.completedCount} / ${mentioned.missingCount}`, tone: mentioned.missingCount > 0 ? 'danger' : 'positive' },
        ],
        mentioned.subject.id
      );
    }

    // 9. General improvement / overview fallback
    const actionItems: string[] = [];
    if (overall.missingAssignments > 0) {
      actionItems.push(`1. **Clear missing work (${overall.missingAssignments} item):** Missing items score 0% and are dragging down your average.`);
    }
    if (overall.attentionSubjects.length > 0) {
      actionItems.push(
        `${actionItems.length + 1}. **Stabilize ${overall.attentionSubjects[0].subject.name}:** Currently at ${overall.attentionSubjects[0].currentPercentage?.toFixed(1)}%, below your target.`
      );
    }
    if (overall.upcomingAssignments > 0) {
      actionItems.push(
        `${actionItems.length + 1}. **Simulate upcoming exams (${overall.upcomingAssignments} upcoming):** Use the Grade Simulator to find exact target scores needed before finals.`
      );
    }

    return createResponse(
      `Here is your live academic snapshot:\n• **Unweighted GPA:** ${overall.unweightedGpa.toFixed(2)} | **Weighted GPA:** ${overall.weightedGpa.toFixed(2)}\n• **Overall Average:** ${overall.overallAveragePercentage.toFixed(1)}% (${overall.overallLetterGrade})\n• **Top Subject:** ${overall.topSubjects[0]?.subject.name ?? 'N/A'} (${overall.topSubjects[0]?.currentPercentage?.toFixed(1) ?? '—'}%)\n\n**Recommended Actions:**\n${actionItems.join('\n') || 'Keep up your current study cadence across your subjects!'}`,
      [
        { label: 'Unweighted GPA', value: overall.unweightedGpa.toFixed(2), tone: 'positive' },
        { label: 'Weighted GPA', value: overall.weightedGpa.toFixed(2), tone: 'positive' },
        { label: 'Overall Avg', value: `${overall.overallAveragePercentage.toFixed(1)}%`, tone: 'neutral' },
      ]
    );
  }
}

/**
 * Optional external API adapter (only used when user explicitly configures a backend proxy URL).
 * Never stores or exposes API keys in frontend code.
 */
export class ExternalEndpointAssistant implements IAIAssistantProvider {
  readonly mode = 'external-api' as const;
  readonly providerLabel: string;
  private endpointUrl: string;
  private fallback = new LocalRuleBasedAssistant();

  constructor(endpointUrl: string) {
    this.endpointUrl = endpointUrl;
    this.providerLabel = `Custom Backend Endpoint (${endpointUrl})`;
  }

  async ask(
    query: string,
    context: AssistantContext,
    history: AssistantMessage[]
  ): Promise<AssistantMessage> {
    try {
      const response = await fetch(this.endpointUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          history: history.slice(-6).map((m) => ({ role: m.role, content: m.content })),
          summary: {
            unweightedGpa: context.overall.unweightedGpa,
            weightedGpa: context.overall.weightedGpa,
            overallAverage: context.overall.overallAveragePercentage,
            subjects: context.overall.subjectAnalytics.map((s) => ({
              name: s.subject.name,
              grade: s.currentPercentage,
              letter: s.letterGrade,
              trend: s.trend,
              missingCount: s.missingCount,
            })),
          },
        }),
      });
      if (!response.ok) {
        throw new Error(`Endpoint returned ${response.status}`);
      }
      const data = (await response.json()) as { reply?: string };
      if (!data.reply) {
        throw new Error('Malformed AI endpoint response');
      }
      return createResponse(data.reply, undefined, undefined, 'external-api');
    } catch (err) {
      const localReply = await this.fallback.ask(query, context);
      const errMsg = err instanceof Error ? err.message : 'Connection failed';
      return {
        ...localReply,
        content: `*(External endpoint unreachable: ${errMsg}. Falling back to Local Analytics Engine.)*\n\n${localReply.content}`,
      };
    }
  }
}

export function createAssistantProvider(aiEndpointUrl?: string): IAIAssistantProvider {
  const trimmed = aiEndpointUrl?.trim();
  if (trimmed) {
    return new ExternalEndpointAssistant(trimmed);
  }
  return new LocalRuleBasedAssistant();
}

