import { GoogleGenAI, Type } from '@google/genai';
import type {
  EvidenceItem,
  Insight,
  LeakCheckResult,
  PlanQuarter,
  StoryResult,
} from '../types';
import {
  askLocalEvidence,
  challengeLocalInsight,
  generateLocalInsights,
  generateLocalPlan,
  generateLocalStory,
} from './localAnalyst';
import { filterPublicContent, normalizeInsights } from './privacy';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

async function callGemini(
  apiKey: string,
  prompt: string,
  config?: { responseMimeType?: string; responseSchema?: unknown },
  model: string = DEFAULT_GEMINI_MODEL,
): Promise<string | null> {
  const key = apiKey.trim();
  if (key) {
    const ai = new GoogleGenAI({ apiKey: key });
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      ...(config ? { config: config as Record<string, unknown> } : {}),
    });
    return response.text ?? '';
  }

  // Try serverless proxy (/api/gemini) if deployed with a server key;
  // return null if unavailable so caller can use Free Local Mode.
  try {
    const resp = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        responseMimeType: config?.responseMimeType,
        responseSchema: config?.responseSchema,
      }),
    });
    if (!resp.ok) {
      return null;
    }
    const data = (await resp.json().catch(() => ({}))) as { text?: string };
    return data.text ?? '';
  } catch {
    return null;
  }
}

function formatEvidenceForPrompt(evidence: EvidenceItem[]): string {
  return evidence
    .map((e) => `[${e.id}] (${e.date} | ${e.source}) ${e.text}`)
    .join('\n');
}

function parseJsonSafe<T>(raw: string | undefined, fallbackLabel: string): T {
  if (!raw) {
    throw new Error(`Gemini returned an empty response for ${fallbackLabel}.`);
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    throw new Error(`Could not parse structured JSON from Gemini for ${fallbackLabel}.`);
  }
}

export async function generateInsights(
  apiKey: string,
  evidence: EvidenceItem[],
  model: string = DEFAULT_GEMINI_MODEL,
): Promise<Insight[]> {
  if (evidence.length === 0) {
    throw new Error('Upload or load sample evidence before generating insights.');
  }

  const prompt = `You are a rigorous personal Year-in-Review Analyst.
Analyze the numbered evidence items below and extract 5 to 8 high-signal insights across three types:
- "pattern": recurring behaviors, habits, or tradeoffs
- "turning_point": moments that measurably shifted trajectory
- "blind_spot": overlooked gaps, contradictions, or hidden costs

STRICT RULES:
1. Every insight MUST cite supporting evidence_ids (e.g. ["E1", "E4", "E9"]).
2. Never invent evidence IDs. Only use IDs that appear in the list below.
3. If fewer than 3 evidence items support an insight, you MUST set confidence to "thin" and state plainly in caveat that fewer than 3 items support it.
4. Be honest, concrete, and grounded in dates/metrics from the evidence.

EVIDENCE:
${formatEvidenceForPrompt(evidence)}`;

  const text = await callGemini(
    apiKey,
    prompt,
    {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            insight: { type: Type.STRING },
            type: {
              type: Type.STRING,
              enum: ['pattern', 'turning_point', 'blind_spot'],
            },
            evidence_ids: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            confidence: {
              type: Type.STRING,
              enum: ['high', 'medium', 'thin'],
            },
            caveat: { type: Type.STRING },
          },
          required: ['id', 'title', 'insight', 'type', 'evidence_ids', 'confidence', 'caveat'],
        },
      },
    },
    model,
  );

  if (text === null) {
    return generateLocalInsights(evidence);
  }

  const raw = parseJsonSafe<Array<Omit<Insight, 'private' | 'challenges'>>>(text, 'insights');
  const validIds = new Set(evidence.map((e) => e.id));
  return normalizeInsights(raw, validIds);
}

export async function askEvidence(
  apiKey: string,
  question: string,
  evidence: EvidenceItem[],
  model: string = DEFAULT_GEMINI_MODEL,
): Promise<string> {
  if (evidence.length === 0) {
    throw new Error('Add evidence in the Upload tab before asking questions.');
  }

  const prompt = `You are a strictly evidence-grounded Year-in-Review Analyst.
Answer the user's question using ONLY the evidence items below.

RULES:
1. Cite every factual claim inline using [E12]-style IDs (e.g., [E2], [E14]).
2. Do NOT speculate or invent facts outside the evidence.
3. If the evidence does not contain enough information to answer reliably, say "not enough evidence" clearly and explain what is missing.

EVIDENCE:
${formatEvidenceForPrompt(evidence)}

USER QUESTION:
${question}`;

  const text = await callGemini(apiKey, prompt, undefined, model);
  if (text === null) {
    return askLocalEvidence(question, evidence);
  }

  return text.trim() || 'not enough evidence';
}

export interface ChallengeResponse {
  verdict: 'revised' | 'defended';
  why: string;
  updated_insight: string;
  updated_confidence: 'high' | 'medium' | 'thin';
}

export async function challengeInsight(
  apiKey: string,
  insight: Insight,
  reason: string,
  evidence: EvidenceItem[],
  model: string = DEFAULT_GEMINI_MODEL,
): Promise<ChallengeResponse> {
  const prompt = `You are re-evaluating one of your Year-in-Review insights after the user challenged it.

INSIGHT UNDER CHALLENGE:
ID: ${insight.id}
Title: ${insight.title}
Type: ${insight.type}
Current Insight: ${insight.insight}
Cited Evidence IDs: ${insight.evidence_ids.join(', ')}
Current Confidence: ${insight.confidence}

USER'S CHALLENGE REASON:
${reason}

ALL EVIDENCE:
${formatEvidenceForPrompt(evidence)}

Decide fairly whether the insight should be "revised" (the user has a valid point or nuance) or "defended" (the evidence still supports the original claim). Explain why with [E#] citations, provide updated_insight (if defended, keep or refine slightly; if revised, rewrite accurately), and set updated_confidence ("thin" if <3 supporting items).`;

  const text = await callGemini(
    apiKey,
    prompt,
    {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verdict: { type: Type.STRING, enum: ['revised', 'defended'] },
          why: { type: Type.STRING },
          updated_insight: { type: Type.STRING },
          updated_confidence: { type: Type.STRING, enum: ['high', 'medium', 'thin'] },
        },
        required: ['verdict', 'why', 'updated_insight', 'updated_confidence'],
      },
    },
    model,
  );

  if (text === null) {
    return challengeLocalInsight(insight, reason);
  }

  const parsed = parseJsonSafe<ChallengeResponse>(text, 'challenge');
  if (insight.evidence_ids.length < 3) {
    parsed.updated_confidence = 'thin';
  }
  return parsed;
}

export async function generatePlan(
  apiKey: string,
  insights: Insight[],
  evidence: EvidenceItem[],
  model: string = DEFAULT_GEMINI_MODEL,
): Promise<PlanQuarter[]> {
  if (insights.length === 0) {
    throw new Error('Generate insights first so the quarterly plan can link to them.');
  }

  const insightsSummary = insights
    .map(
      (i) =>
        `[${i.id}] (${i.type}, confidence: ${i.confidence}) ${i.title}: ${i.insight} (evidence: ${i.evidence_ids.join(', ')})`,
    )
    .join('\n');

  const prompt = `You are a pragmatic personal strategist.
Build a realistic next-year quarterly plan (Q1, Q2, Q3, Q4) sized to the user's REAL observed capacity from last year's evidence—avoid overcommitting or repeating burnout patterns.

RULES:
1. Return exactly 4 quarters: Q1, Q2, Q3, Q4.
2. Each quarter should have 2 to 3 concrete goals.
3. Every goal MUST include linked_insight_ids (from the insight IDs below), a capacity_rationale explaining why this workload fits last year's real capacity, and a measurable target_metric.

INSIGHTS:
${insightsSummary}

EVIDENCE CONTEXT:
${formatEvidenceForPrompt(evidence)}`;

  const text = await callGemini(
    apiKey,
    prompt,
    {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            quarter: { type: Type.STRING, enum: ['Q1', 'Q2', 'Q3', 'Q4'] },
            theme: { type: Type.STRING },
            goals: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  linked_insight_ids: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  capacity_rationale: { type: Type.STRING },
                  target_metric: { type: Type.STRING },
                },
                required: ['title', 'linked_insight_ids', 'capacity_rationale', 'target_metric'],
              },
            },
          },
          required: ['quarter', 'theme', 'goals'],
        },
      },
    },
    model,
  );

  if (text === null) {
    return generateLocalPlan(insights);
  }

  return parseJsonSafe<PlanQuarter[]>(text, 'quarterly plan');
}

export async function generateShareableStory(
  apiKey: string,
  evidence: EvidenceItem[],
  insights: Insight[],
  model: string = DEFAULT_GEMINI_MODEL,
): Promise<StoryResult> {
  const { publicEvidence, publicInsights, privateEvidence, privateInsights } =
    filterPublicContent(evidence, insights);

  if (publicEvidence.length === 0 && publicInsights.length === 0) {
    throw new Error('All items are marked private (🔒). Unlock at least one item to generate a shareable story.');
  }

  // Pass 1: Generate story using ONLY non-private items
  const storyPrompt = `Write a warm, concise, shareable Year-in-Review Markdown story using ONLY the non-private insights and evidence below.
Include a short title, 3–4 narrative sections (Highlights, Turning Points, Lessons Learned, Looking Ahead), and clean Markdown formatting.
Do NOT invent private details or reference anything not provided below.

PUBLIC INSIGHTS:
${publicInsights.map((i) => `- ${i.title}: ${i.insight}`).join('\n') || '(none)'}

PUBLIC EVIDENCE:
${formatEvidenceForPrompt(publicEvidence) || '(none)'}`;

  const storyText = await callGemini(apiKey, storyPrompt, undefined, model);
  if (storyText === null) {
    return generateLocalStory(evidence, insights);
  }

  const markdown = storyText.trim();
  if (!markdown) {
    throw new Error('Gemini returned an empty story.');
  }

  // Pass 2: Independent privacy leak check against locked (private) items
  let leakCheck: LeakCheckResult = {
    passed: true,
    summary: 'No private items were marked 🔒, so no private content could leak.',
    flagged_snippets: [],
  };

  if (privateEvidence.length > 0 || privateInsights.length > 0) {
    const privateList = [
      ...privateInsights.map((i) => `[PRIVATE INSIGHT ${i.id}] ${i.title}: ${i.insight}`),
      ...privateEvidence.map((e) => `[PRIVATE EVIDENCE ${e.id}] (${e.date}) ${e.text}`),
    ].join('\n');

    const auditPrompt = `You are a strict privacy auditor.
Compare the GENERATED STORY against the PRIVATE ITEMS list.
Determine whether ANY private fact, amount, event, name, or insight from the PRIVATE ITEMS leaked into the GENERATED STORY (either verbatim or paraphrased).

PRIVATE ITEMS (MUST NOT APPEAR):
${privateList}

GENERATED STORY:
${markdown}`;

    const auditText = await callGemini(
      apiKey,
      auditPrompt,
      {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            passed: { type: Type.BOOLEAN },
            summary: { type: Type.STRING },
            flagged_snippets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['passed', 'summary', 'flagged_snippets'],
        },
      },
      model,
    );

    if (auditText !== null) {
      leakCheck = parseJsonSafe<LeakCheckResult>(auditText, 'privacy leak check');
    }
  }

  return {
    markdown,
    generatedAt: new Date().toISOString(),
    leakCheck,
  };
}
