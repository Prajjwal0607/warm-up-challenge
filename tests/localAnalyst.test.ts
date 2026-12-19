import { describe, expect, it } from 'vitest';
import { SAMPLE_EXPENSES_CSV, SAMPLE_JOURNAL_MD } from '../src/data/sampleData';
import { parseFileContent, renumberEvidence } from '../src/parsers/parseFiles';
import {
  askLocalEvidence,
  challengeLocalInsight,
  generateLocalInsights,
  generateLocalPlan,
  generateLocalStory,
} from '../src/services/localAnalyst';

describe('Free Local Mode (No API Key)', () => {
  const sampleEvidence = renumberEvidence([
    ...parseFileContent('2026-journal.md', SAMPLE_JOURNAL_MD, 1),
    ...parseFileContent('2026-expenses.csv', SAMPLE_EXPENSES_CSV, 1),
  ]);

  it('generates grounded insights with evidence_ids and thin-evidence enforcement', () => {
    const insights = generateLocalInsights(sampleEvidence);
    expect(insights.length).toBeGreaterThanOrEqual(3);
    for (const ins of insights) {
      expect(ins.evidence_ids.length).toBeGreaterThan(0);
      if (ins.evidence_ids.length < 3) {
        expect(ins.confidence).toBe('thin');
      }
    }
  });

  it('answers supported questions with [E#] citations and says "not enough evidence" otherwise', () => {
    const hit = askLocalEvidence('Why did February burnout and takeout happen?', sampleEvidence);
    expect(hit).toMatch(/\[E\d+\]/);

    const miss = askLocalEvidence('What was my exact resting heart rate in July?', sampleEvidence);
    expect(miss.toLowerCase()).toContain('not enough evidence');
  });

  it('evaluates insight challenges, builds a 4-quarter plan, and excludes private items in Story', () => {
    const insights = generateLocalInsights(sampleEvidence);
    const challenge = challengeLocalInsight(
      insights[0],
      'February overtime was a one-off launch week',
    );
    expect(challenge.verdict).toBe('revised');

    const plan = generateLocalPlan(insights);
    expect(plan).toHaveLength(4);
    expect(plan.map((q) => q.quarter)).toEqual(['Q1', 'Q2', 'Q3', 'Q4']);

    const privateEvidence = sampleEvidence.map((e, idx) =>
      idx === 0 ? { ...e, private: true } : e,
    );
    const story = generateLocalStory(privateEvidence, insights);
    expect(story.leakCheck.passed).toBe(true);
    expect(story.markdown).not.toContain(privateEvidence[0].text);
  });
});
