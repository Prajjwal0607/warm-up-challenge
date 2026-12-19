import { describe, expect, it } from 'vitest';
import { filterPublicContent, normalizeInsights } from '../src/services/privacy';
import type { EvidenceItem, Insight } from '../src/types';

describe('Grounding and privacy rules', () => {
  it('forces confidence to "thin" when fewer than 3 valid evidence items support an insight', () => {
    const validIds = new Set(['E1', 'E2', 'E3', 'E4']);
    const normalized = normalizeInsights(
      [
        {
          id: 'I1',
          title: 'Two-item claim',
          insight: 'Something happened twice.',
          type: 'pattern',
          evidence_ids: ['E1', 'E2', 'E99'], // E99 is invalid, leaving only 2
          confidence: 'high',
          caveat: '',
        },
        {
          id: 'I2',
          title: 'Three-item claim',
          insight: 'Something happened three times.',
          type: 'turning_point',
          evidence_ids: ['E1', 'E2', 'E3'],
          confidence: 'high',
          caveat: 'Self-reported data.',
        },
      ],
      validIds,
    );

    expect(normalized[0].evidence_ids).toEqual(['E1', 'E2']);
    expect(normalized[0].confidence).toBe('thin');
    expect(normalized[0].caveat.toLowerCase()).toContain('thin');

    expect(normalized[1].evidence_ids).toEqual(['E1', 'E2', 'E3']);
    expect(normalized[1].confidence).toBe('high');
  });

  it('excludes private (🔒) evidence and insights from public Story content', () => {
    const evidence: EvidenceItem[] = [
      { id: 'E1', source: 'j.md', date: '2026-01-01', text: 'Public note', private: false },
      { id: 'E2', source: 'j.md', date: '2026-02-01', text: 'Secret medical note', private: true },
    ];
    const insights: Insight[] = [
      {
        id: 'I1',
        title: 'Public insight',
        insight: 'Steady progress.',
        type: 'pattern',
        evidence_ids: ['E1', 'E2'],
        confidence: 'thin',
        caveat: 'Thin evidence',
        private: false,
        challenges: [],
      },
      {
        id: 'I2',
        title: 'Private insight',
        insight: 'Personal finance stress.',
        type: 'blind_spot',
        evidence_ids: ['E2'],
        confidence: 'thin',
        caveat: 'Thin evidence',
        private: true,
        challenges: [],
      },
    ];

    const { publicEvidence, publicInsights, privateEvidence, privateInsights } =
      filterPublicContent(evidence, insights);

    expect(publicEvidence.map((e) => e.id)).toEqual(['E1']);
    expect(privateEvidence.map((e) => e.id)).toEqual(['E2']);
    expect(publicInsights.map((i) => i.id)).toEqual(['I1']);
    expect(publicInsights[0].evidence_ids).toEqual(['E1']); // E2 stripped
    expect(privateInsights.map((i) => i.id)).toEqual(['I2']);
  });
});
