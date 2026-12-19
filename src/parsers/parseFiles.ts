import type { EvidenceItem } from '../types';

const DATE_REGEX = /\b(\d{4}-\d{2}-\d{2}|\d{4}\/\d{2}\/\d{2}|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4})\b/i;

function extractDate(text: string, fallback = 'Undated'): string {
  const match = text.match(DATE_REGEX);
  if (!match) return fallback;
  const parsed = new Date(match[1]);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return match[1];
}

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

export function parseTextOrMarkdown(
  content: string,
  source: string,
  startIndex = 1,
): EvidenceItem[] {
  const normalized = content.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  // Split by markdown headings or blank-line separated blocks
  const blocks = normalized
    .split(/\n(?=#{1,3}\s)|\n{2,}/)
    .map((b) => b.trim())
    .filter((b) => b.length > 0);

  let currentDate = 'Undated';
  return blocks.map((block, idx) => {
    const detected = extractDate(block, currentDate);
    if (detected !== 'Undated') {
      currentDate = detected;
    }
    const cleanText = block.replace(/^#{1,6}\s+/, '').replace(/\s+/g, ' ').trim();
    return {
      id: `E${startIndex + idx}`,
      source,
      date: detected,
      text: cleanText,
      private: false,
    };
  });
}

export function parseCsv(
  content: string,
  source: string,
  startIndex = 1,
): EvidenceItem[] {
  const lines = content
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateCol = headers.findIndex((h) => h.includes('date') || h.includes('time'));
  const hasHeader =
    headers.some((h) =>
      ['date', 'amount', 'category', 'description', 'merchant', 'note', 'item', 'title'].some(
        (key) => h.includes(key),
      ),
    ) && lines.length > 1;

  const dataLines = hasHeader ? lines.slice(1) : lines;

  return dataLines.map((line, idx) => {
    const cols = parseCsvLine(line);
    const dateVal =
      dateCol >= 0 && cols[dateCol] ? extractDate(cols[dateCol], cols[dateCol]) : extractDate(line);

    const summary = hasHeader
      ? headers
          .map((h, i) => (cols[i] ? `${h}: ${cols[i]}` : ''))
          .filter(Boolean)
          .join(' | ')
      : cols.join(' | ');

    return {
      id: `E${startIndex + idx}`,
      source,
      date: dateVal,
      text: summary,
      private: false,
    };
  });
}

function formatIcsDate(raw: string): string {
  const clean = raw.replace(/^.*:/, '').trim();
  const match = clean.match(/^(\d{4})(\d{2})(\d{2})/);
  if (match) {
    return `${match[1]}-${match[2]}-${match[3]}`;
  }
  return extractDate(clean);
}

export function parseIcs(
  content: string,
  source: string,
  startIndex = 1,
): EvidenceItem[] {
  // Unfold folded iCalendar lines (RFC 5545: CRLF followed by space or tab)
  const unfolded = content.replace(/\r\n[ \t]/g, '').replace(/\r\n/g, '\n');
  const eventBlocks = unfolded.split('BEGIN:VEVENT').slice(1);

  const items: EvidenceItem[] = [];
  eventBlocks.forEach((rawBlock) => {
    const block = rawBlock.split('END:VEVENT')[0] ?? rawBlock;
    const lines = block.split('\n').map((l) => l.trim());

    let dtStart = 'Undated';
    let summary = '';
    let description = '';
    let location = '';

    for (const line of lines) {
      if (line.startsWith('DTSTART')) {
        dtStart = formatIcsDate(line);
      } else if (line.startsWith('SUMMARY:')) {
        summary = line.slice('SUMMARY:'.length).trim();
      } else if (line.startsWith('DESCRIPTION:')) {
        description = line.slice('DESCRIPTION:'.length).replace(/\\n/g, ' ').trim();
      } else if (line.startsWith('LOCATION:')) {
        location = line.slice('LOCATION:'.length).trim();
      }
    }

    const parts = [summary, description, location ? `Location: ${location}` : ''].filter(Boolean);
    if (parts.length > 0) {
      items.push({
        id: `E${startIndex + items.length}`,
        source,
        date: dtStart,
        text: parts.join(' — '),
        private: false,
      });
    }
  });

  return items;
}

export function parseFileContent(
  filename: string,
  content: string,
  startIndex = 1,
): EvidenceItem[] {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.csv')) {
    return parseCsv(content, filename, startIndex);
  }
  if (lower.endsWith('.ics')) {
    return parseIcs(content, filename, startIndex);
  }
  if (lower.endsWith('.txt') || lower.endsWith('.md')) {
    return parseTextOrMarkdown(content, filename, startIndex);
  }
  throw new Error(`Unsupported file type "${filename}". Please upload .txt, .md, .csv, or .ics.`);
}

export function renumberEvidence(items: EvidenceItem[]): EvidenceItem[] {
  return items.map((item, idx) => ({
    ...item,
    id: `E${idx + 1}`,
  }));
}
