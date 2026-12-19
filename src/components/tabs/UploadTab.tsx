import { FileText, Lock, Sparkles, Trash2, Unlock, UploadCloud } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import {
  SAMPLE_CALENDAR_ICS,
  SAMPLE_EXPENSES_CSV,
  SAMPLE_JOURNAL_MD,
} from '../../data/sampleData';
import { parseFileContent, renumberEvidence } from '../../parsers/parseFiles';
import type { EvidenceItem } from '../../types';

interface UploadTabProps {
  evidence: EvidenceItem[];
  onSetEvidence: (items: EvidenceItem[]) => void;
  onTogglePrivate: (id: string) => void;
  onClearAll: () => void;
}

export function UploadTab({
  evidence,
  onSetEvidence,
  onTogglePrivate,
  onClearAll,
}: UploadTabProps) {
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setError(null);
    setStatus(null);

    try {
      let next = [...evidence];
      let added = 0;

      for (const file of Array.from(files)) {
        const text = await file.text();
        const parsed = parseFileContent(file.name, text, next.length + 1);
        next = [...next, ...parsed];
        added += parsed.length;
      }

      onSetEvidence(renumberEvidence(next));
      setStatus(`Parsed ${added} evidence items from ${files.length} file(s).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse uploaded file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleLoadSample = () => {
    setError(null);
    const journal = parseFileContent('2026-journal.md', SAMPLE_JOURNAL_MD, 1);
    const expenses = parseFileContent(
      '2026-expenses.csv',
      SAMPLE_EXPENSES_CSV,
      journal.length + 1,
    );
    const calendar = parseFileContent(
      '2026-calendar.ics',
      SAMPLE_CALENDAR_ICS,
      journal.length + expenses.length + 1,
    );
    const combined = renumberEvidence([...journal, ...expenses, ...calendar]);
    onSetEvidence(combined);
    setStatus(
      `Loaded ${combined.length} sample evidence items (12-month journal, expenses CSV, and calendar export).`,
    );
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Upload Your Year-in-Review Data</h2>
            <p className="text-sm text-slate-400">
              Accepts <code className="text-indigo-300">.txt</code>,{' '}
              <code className="text-indigo-300">.md</code>,{' '}
              <code className="text-indigo-300">.csv</code>, and{' '}
              <code className="text-indigo-300">.ics</code>. Everything is parsed locally in your
              browser.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              <Sparkles className="h-4 w-4" />
              Load sample data
            </button>
            {evidence.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-2 rounded-lg border border-rose-800/70 bg-rose-950/40 px-3 py-2 text-sm font-medium text-rose-300 hover:bg-rose-950/80"
              >
                <Trash2 className="h-4 w-4" />
                Clear all
              </button>
            )}
          </div>
        </div>

        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-700 bg-slate-950/50 p-6 text-center transition hover:border-indigo-500">
          <UploadCloud className="mb-2 h-8 w-8 text-indigo-400" />
          <span className="text-sm font-medium text-slate-200">
            Click to choose .txt, .md, .csv, or .ics files
          </span>
          <span className="mt-1 text-xs text-slate-500">
            Multiple files supported — items are numbered sequentially (E1, E2, ...)
          </span>
          <input
            type="file"
            multiple
            accept=".txt,.md,.csv,.ics"
            onChange={handleFiles}
            className="hidden"
          />
        </label>

        {status && (
          <p className="mt-3 rounded-lg border border-emerald-800/60 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-300">
            {status}
          </p>
        )}
        {error && (
          <p className="mt-3 rounded-lg border border-rose-800/60 bg-rose-950/40 px-3 py-2 text-sm text-rose-300">
            {error}
          </p>
        )}
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-semibold text-white">
            <FileText className="h-4 w-4 text-indigo-400" />
            Parsed Evidence Items ({evidence.length})
          </h3>
          <span className="text-xs text-slate-400">
            Use 🔒 to exclude sensitive items from Story generation
          </span>
        </div>

        {evidence.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No evidence loaded yet. Upload files above or click &ldquo;Load sample data&rdquo;.
          </p>
        ) : (
          <div className="max-h-[460px] space-y-2 overflow-y-auto pr-1">
            {evidence.map((item) => (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-sm ${
                  item.private
                    ? 'border-amber-800/60 bg-amber-950/20'
                    : 'border-slate-800 bg-slate-950/60'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded bg-indigo-950 px-1.5 py-0.5 font-mono font-semibold text-indigo-300">
                      {item.id}
                    </span>
                    <span className="text-slate-400">{item.date}</span>
                    <span className="text-slate-500">• {item.source}</span>
                  </div>
                  <p className="text-slate-200">{item.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onTogglePrivate(item.id)}
                  title={item.private ? 'Marked private (excluded from Story)' : 'Mark as private'}
                  className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                    item.private
                      ? 'border-amber-700 bg-amber-900/40 text-amber-200'
                      : 'border-slate-700 bg-slate-800/70 text-slate-300 hover:text-white'
                  }`}
                >
                  {item.private ? (
                    <span className="inline-flex items-center gap-1">
                      <Lock className="h-3.5 w-3.5" /> Private
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1">
                      <Unlock className="h-3.5 w-3.5" /> Public
                    </span>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
