import type { EvidenceItem, Insight } from '../types';

/**
 * Enforces the grounding rule:
 * - Filters evidence_ids to valid IDs present in the current evidence set.
 * - If fewer than 3 evidence items support an insight, forces confidence to "thin"
 *   and ensures the caveat states this plainly.
 */
export function normalizeInsights(
  rawInsights: Array<Omit<Insight, 'private' | 'challenges'>>,
  validEvidenceIds: Set<string>,
): Insight[] {
  return rawInsights.map((item, idx) => {
    const cleanIds = Array.from(
      new Set((item.evidence_ids ?? []).filter((id) => validEvidenceIds.has(id))),
    );
    const isThin = cleanIds.length < 3;
    const confidence = isThin ? 'thin' : item.confidence;

    let caveat = (item.caveat ?? '').trim();
    if (isThin) {
      const thinNotice = `Thin evidence: supported by only ${cleanIds.length} evidence item${cleanIds.length === 1 ? '' : 's'} (<3 required for stronger confidence).`;
      if (!caveat.toLowerCase().includes('thin') && !caveat.includes('<3')) {
        caveat = caveat ? `${thinNotice} ${caveat}` : thinNotice;
      }
    }

    return {
      id: item.id || `I${idx + 1}`,
      title: item.title,
      insight: item.insight,
      type: item.type,
      evidence_ids: cleanIds,
      confidence,
      caveat,
      private: false,
      challenges: [],
    };
  });
}

/**
 * Returns only non-private evidence and insights for Story generation.
 * Also strips any private evidence_ids from public insights so no private
 * references are passed to the story generator.
 */
export function filterPublicContent(
  evidence: EvidenceItem[],
  insights: Insight[],
): {
  publicEvidence: EvidenceItem[];
  publicInsights: Insight[];
  privateEvidence: EvidenceItem[];
  privateInsights: Insight[];
} {
  const privateEvidence = evidence.filter((e) => e.private);
  const publicEvidence = evidence.filter((e) => !e.private);
  const publicEvidenceIds = new Set(publicEvidence.map((e) => e.id));

  const privateInsights = insights.filter((i) => i.private);
  const publicInsights = insights
    .filter((i) => !i.private)
    .map((i) => ({
      ...i,
      evidence_ids: i.evidence_ids.filter((id) => publicEvidenceIds.has(id)),
    }));

  return {
    publicEvidence,
    publicInsights,
    privateEvidence,
    privateInsights,
  };
}
