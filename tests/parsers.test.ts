import { describe, expect, it } from 'vitest';
import {
  SAMPLE_CALENDAR_ICS,
  SAMPLE_EXPENSES_CSV,
  SAMPLE_JOURNAL_MD,
} from '../src/data/sampleData';
import {
  parseCsv,
  parseFileContent,
  parseIcs,
  parseTextOrMarkdown,
  renumberEvidence,
} from '../src/parsers/parseFiles';

describe('Client-side evidence parsers', () => {
  it('parses markdown journal entries with dates and sequential IDs', () => {
    const items = parseTextOrMarkdown(SAMPLE_JOURNAL_MD, '2026-journal.md');
    expect(items).toHaveLength(12);
    expect(items[0]).toMatchObject({
      id: 'E1',
      source: '2026-journal.md',
      date: '2026-01-14',
      private: false,
    });
    expect(items[11].id).toBe('E12');
    expect(items[11].date).toBe('2026-12-08');
  });

  it('parses plain text files split by blank lines', () => {
    const txt = `2026-03-01 Started morning walks.\n\n2026-03-10 Completed tax filing.`;
    const items = parseTextOrMarkdown(txt, 'notes.txt', 5);
    expect(items).toHaveLength(2);
    expect(items[0].id).toBe('E5');
    expect(items[1].id).toBe('E6');
    expect(items[1].date).toBe('2026-03-10');
  });

  it('parses CSV rows with headers and quoted commas', () => {
    const csv = `date,category,merchant,amount,notes\n2026-04-01,Dining,"Cafe, Downtown",18.50,"Coffee, pastry"`;
    const items = parseCsv(csv, 'expenses.csv');
    expect(items).toHaveLength(1);
    expect(items[0].date).toBe('2026-04-01');
    expect(items[0].text).toContain('merchant: Cafe, Downtown');
    expect(items[0].text).toContain('notes: Coffee, pastry');
  });

  it('parses sample expenses CSV into 12 evidence items', () => {
    const items = parseCsv(SAMPLE_EXPENSES_CSV, '2026-expenses.csv');
    expect(items).toHaveLength(12);
    expect(items[0].date).toBe('2026-01-10');
  });

  it('parses ICS calendar VEVENT blocks', () => {
    const items = parseIcs(SAMPLE_CALENDAR_ICS, '2026-calendar.ics');
    expect(items).toHaveLength(9);
    expect(items[0]).toMatchObject({
      id: 'E1',
      source: '2026-calendar.ics',
      date: '2026-01-15',
    });
    expect(items[0].text).toContain('5am Gym Sprint');
  });

  it('rejects unsupported file extensions', () => {
    expect(() => parseFileContent('photo.png', 'binary')).toThrow(/Unsupported file type/i);
  });

  it('renumbers combined evidence sequentially', () => {
    const a = parseFileContent('a.txt', '2026-01-01 First', 1);
    const b = parseFileContent('b.txt', '2026-01-02 Second', 1);
    const merged = renumberEvidence([...a, ...b]);
    expect(merged.map((m) => m.id)).toEqual(['E1', 'E2']);
  });
});
