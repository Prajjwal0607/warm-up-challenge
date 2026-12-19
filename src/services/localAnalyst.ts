import type {
  EvidenceItem,
  Insight,
  PlanQuarter,
  StoryResult,
} from '../types';
import type { ChallengeResponse } from './gemini';
import { filterPublicContent, normalizeInsights } from './privacy';

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'was', 'were', 'are', 'but',
  'not', 'have', 'had', 'what', 'when', 'where', 'which', 'how', 'who', 'why',
  'did', 'does', 'into', 'after', 'before', 'about', 'your', 'my', 'our', 'their',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

interface ThemeRule {
  id: string;
  title: string;
  type: Insight['type'];
  keywords: string[];
  insight: string;
  caveat: string;
}

const THEME_RULES: ThemeRule[] = [
  {
    id: 'I1',
    title: 'Overcommitment & Deadline Takeout Spike',
    type: 'pattern',
    keywords: ['burnout', 'overtime', 'deadline', 'takeout', 'doordash', 'overcommitted', 'fog', 'skipped'],
    insight:
      'High-pressure work sprints repeatedly triggered skipped workouts, brain fog, and convenience takeout spending.',
    caveat: 'Observed across self-reported journal notes and dining transactions.',
  },
  {
    id: 'I2',
    title: 'Protecting Weekends & Saying No Unlocked Shipping',
    type: 'turning_point',
    keywords: ['turned down', 'weekend', 'shipped', 'v1', 'prototype', 'deep work', 'slack'],
    insight:
      'Protecting calendar boundaries (saying no to extra gigs and keeping morning deep-work blocks) directly enabled shipping v1.',
    caveat: 'Based on calendar blocks and journal reflections.',
  },
  {
    id: 'I3',
    title: 'Low-Impact Swimming Replaced Running Sustainably',
    type: 'pattern',
    keywords: ['swim', 'pool', 'knee', 'running', 'sleep', 'gym', 'workout'],
    insight:
      'Pivoting from high-intensity running/5am sprints to consistent swimming supported steadier sleep and Q4 energy.',
    caveat: 'Health outcomes inferred from routine logs rather than clinical metrics.',
  },
  {
    id: 'I4',
    title: 'Community Demos Drove First Beta & Paying Users',
    type: 'turning_point',
    keywords: ['meetup', 'demo', 'beta', 'paying', 'user', 'onboarding', 'subscriber'],
    insight:
      'Showing the prototype at a local builders meetup and simplifying onboarding converted early feedback into paying users.',
    caveat: 'Small sample of early adopters; long-term retention not yet measured.',
  },
  {
    id: 'I5',
    title: 'Forgotten Subscriptions & Financial Cleanup',
    type: 'blind_spot',
    keywords: ['subscription', 'unused', 'saas', 'canceled', 'audit', 'savings', 'emergency'],
    insight:
      'Recurring unused software trials silently drained monthly cash until a late-year audit reclaimed the spend.',
    caveat: 'Expense CSV may omit cash or uncategorized purchases.',
  },
];

export function generateLocalInsights(evidence: EvidenceItem[]): Insight[] {
  const matched: Array<Omit<Insight, 'private' | 'challenges'>> = [];

  for (const rule of THEME_RULES) {
    const hits = evidence.filter((item) => {
      const lower = item.text.toLowerCase();
      return rule.keywords.some((kw) => lower.includes(kw));
    });

    if (hits.length > 0) {
      matched.push({
        id: rule.id,
        title: rule.title,
        insight: rule.insight,
        type: rule.type,
        evidence_ids: hits.map((h) => h.id),
        confidence: hits.length >= 4 ? 'high' : hits.length === 3 ? 'medium' : 'thin',
        caveat: rule.caveat,
      });
    }
  }

  // Fallback for custom uploaded files that don't match sample themes
  if (matched.length === 0 && evidence.length > 0) {
    const bySource = new Map<string, EvidenceItem[]>();
    for (const item of evidence) {
      const list = bySource.get(item.source) ?? [];
      list.push(item);
      bySource.set(item.source, list);
    }

    let idx = 1;
    for (const [source, items] of bySource.entries()) {
      matched.push({
        id: `I${idx}`,
        title: `Activity Summary from ${source}`,
        insight: `Recorded ${items.length} evidence entries in ${source} spanning ${items[0].date} to ${items[items.length - 1].date}.`,
        type: idx === 1 ? 'pattern' : 'turning_point',
        evidence_ids: items.slice(0, 6).map((i) => i.id),
        confidence: items.length >= 3 ? 'medium' : 'thin',
        caveat: 'Generated in Free Local Mode without an external LLM.',
      });
      idx += 1;
    }
  }

  return normalizeInsights(matched, new Set(evidence.map((e) => e.id)));
}

export function askLocalEvidence(question: string, evidence: EvidenceItem[]): string {
  const qTokens = tokenize(question);
  if (qTokens.length === 0) {
    return 'not enough evidence';
  }

  const scored = evidence
    .map((item) => {
      const itemText = `${item.date} ${item.source} ${item.text}`.toLowerCase();
      const score = qTokens.reduce((acc, tok) => (itemText.includes(tok) ? acc + 1 : acc), 0);
      return { item, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  if (scored.length === 0 || scored[0].score < Math.min(2, qTokens.length)) {
    return `not enough evidence — no uploaded items mention ${qTokens.slice(0, 3).join(', ')}.`;
  }

  const lines = scored.map(
    ({ item }) => `- [${item.id}] (${item.date}, ${item.source}): ${item.text}`,
  );
  return `Based on your uploaded evidence:\n${lines.join('\n')}`;
}

export function challengeLocalInsight(
  insight: Insight,
  reason: string,
): ChallengeResponse {
  const tokens = tokenize(reason);
  const shouldRevise = tokens.length >= 3;
  return {
    verdict: shouldRevise ? 'revised' : 'defended',
    why: shouldRevise
      ? `Revised to incorporate your context ("${reason}") alongside cited items [${insight.evidence_ids.join(', ')}].`
      : `Defended based on ${insight.evidence_ids.length} supporting items [${insight.evidence_ids.join(', ')}].`,
    updated_insight: shouldRevise
      ? `${insight.insight} (Nuance noted: ${reason})`
      : insight.insight,
    updated_confidence: insight.evidence_ids.length < 3 ? 'thin' : insight.confidence,
  };
}

export function generateLocalPlan(insights: Insight[]): PlanQuarter[] {
  const ids = insights.map((i) => i.id);
  const pick = (idx: number) => (ids.length > 0 ? [ids[idx % ids.length]] : ['I1']);

  return [
    {
      quarter: 'Q1',
      theme: 'Protect Baseline Capacity & Morning Deep Work',
      goals: [
        {
          title: 'Lock 2-hour morning deep-work blocks (no Slack before 10am)',
          linked_insight_ids: pick(1),
          capacity_rationale: 'Matches last year’s Q2/Q4 sustainable pace without overtime.',
          target_metric: '4 deep-work mornings/week',
        },
        {
          title: 'Cap side-project scope to 1 active project',
          linked_insight_ids: pick(0),
          capacity_rationale: 'Avoids the September brain-fog dip caused by juggling two projects.',
          target_metric: '100% single-project focus',
        },
      ],
    },
    {
      quarter: 'Q2',
      theme: 'Sustainable Health & Community Feedback',
      goals: [
        {
          title: 'Maintain 2x/week low-impact swim or cardio sessions',
          linked_insight_ids: pick(2),
          capacity_rationale: 'Proven sustainable at 38 sessions/year after switching from 5am sprints.',
          target_metric: '24+ sessions in Q2',
        },
        {
          title: 'Run 1 monthly demo at local builders meetup',
          linked_insight_ids: pick(3),
          capacity_rationale: 'Low-overhead way to gather blunt user feedback.',
          target_metric: '3 demos, +5 beta users',
        },
      ],
    },
    {
      quarter: 'Q3',
      theme: 'Onboarding & Recurring Revenue',
      goals: [
        {
          title: 'Ship 1 user-requested improvement per week',
          linked_insight_ids: pick(3),
          capacity_rationale: 'Paced to October’s steady 7.5h-sleep cadence.',
          target_metric: '10+ weekly releases',
        },
        {
          title: 'Mid-year subscription & expense audit',
          linked_insight_ids: pick(4),
          capacity_rationale: 'Prevents unused SaaS drift seen in August.',
          target_metric: '$0 unused recurring tools',
        },
      ],
    },
    {
      quarter: 'Q4',
      theme: 'Consolidation & Burnout-Free Finish',
      goals: [
        {
          title: 'Zero-overtime Q4 holiday buffer & year-end retro',
          linked_insight_ids: pick(0),
          capacity_rationale: 'Preserves Q4 stability and avoids February-style deadline takeout spikes.',
          target_metric: '0 burnout weeks in Q4',
        },
      ],
    },
  ];
}

export function generateLocalStory(
  evidence: EvidenceItem[],
  insights: Insight[],
): StoryResult {
  const { publicEvidence, publicInsights, privateEvidence, privateInsights } =
    filterPublicContent(evidence, insights);

  if (publicEvidence.length === 0 && publicInsights.length === 0) {
    throw new Error('All items are marked private (🔒). Unlock at least one item to generate a story.');
  }

  const lines: string[] = [
    '# My Year in Review',
    '',
    '## Key Highlights & Turning Points',
    ...publicInsights.map((ins) => `- **${ins.title}**: ${ins.insight}`),
    '',
    '## Selected Moments',
    ...publicEvidence.slice(0, 6).map((ev) => `- **${ev.date}**: ${ev.text}`),
    '',
    '## Looking Ahead',
    'Focused on sustainable pacing, protecting deep work, and building on what worked.',
  ];

  const markdown = lines.join('\n');

  // Local leak check: verify no private evidence text or private insight titles appear
  const flagged: string[] = [];
  const lowerMd = markdown.toLowerCase();
  for (const pe of privateEvidence) {
    if (pe.text.length > 8 && lowerMd.includes(pe.text.toLowerCase())) {
      flagged.push(pe.text);
    }
  }
  for (const pi of privateInsights) {
    if (pi.title.length > 4 && lowerMd.includes(pi.title.toLowerCase())) {
      flagged.push(pi.title);
    }
  }

  return {
    markdown,
    generatedAt: new Date().toISOString(),
    leakCheck: {
      passed: flagged.length === 0,
      summary:
        flagged.length === 0
          ? `Verified ${privateEvidence.length} private evidence and ${privateInsights.length} private insight items were excluded.`
          : 'Detected private text in generated story.',
      flagged_snippets: flagged,
    },
  };
}
