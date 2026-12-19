import {
  BookOpen,
  Check,
  Copy,
  Download,
  Loader2,
  Lock,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { useState } from 'react';
import { generateShareableStory } from '../../services/gemini';
import { filterPublicContent } from '../../services/privacy';
import type { EvidenceItem, Insight, StoryResult } from '../../types';

interface StoryTabProps {
  apiKey: string;
  model: string;
  evidence: EvidenceItem[];
  insights: Insight[];
  story: StoryResult | null;
  onSetStory: (story: StoryResult) => void;
  onToggleEvidencePrivate: (id: string) => void;
  onToggleInsightPrivate: (id: string) => void;
}

export function StoryTab({
  apiKey,
  model,
  evidence,
  insights,
  story,
  onSetStory,
  onToggleEvidencePrivate,
  onToggleInsightPrivate,
}: StoryTabProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const { publicEvidence, publicInsights, privateEvidence, privateInsights } =
    filterPublicContent(evidence, insights);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await generateShareableStory(apiKey, evidence, insights, model);
      onSetStory(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate story.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!story) return;
    await navigator.clipboard.writeText(story.markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!story) return;
    const blob = new Blob([story.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'year-in-review-story.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Shareable Story &amp; Privacy Check</h2>
          <p className="text-sm text-slate-400">
            Uses ONLY non-private items ({publicInsights.length} insights, {publicEvidence.length}{' '}
            evidence). Locked 🔒 items ({privateInsights.length} insights, {privateEvidence.length}{' '}
            evidence) are excluded and audited in a 2nd Gemini pass.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || (publicEvidence.length === 0 && publicInsights.length === 0)}
          onClick={handleGenerate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating &amp; Auditing...
            </>
          ) : (
            <>
              <BookOpen className="h-4 w-4" />
              {story ? 'Regenerate Story' : 'Generate Shareable Story'}
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-800/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {/* Quick privacy toggles */}
      {(insights.length > 0 || evidence.length > 0) && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="mb-2 text-sm font-semibold text-white">
              Insights Privacy ({privateInsights.length} 🔒)
            </h3>
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {insights.length === 0 ? (
                <p className="text-xs text-slate-500">No insights yet.</p>
              ) : (
                insights.map((ins) => (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() => onToggleInsightPrivate(ins.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                      ins.private
                        ? 'border-amber-800/60 bg-amber-950/30 text-amber-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">
                      <strong className="font-mono">{ins.id}</strong> {ins.title}
                    </span>
                    <Lock className={`h-3.5 w-3.5 shrink-0 ${ins.private ? 'opacity-100' : 'opacity-25'}`} />
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            <h3 className="mb-2 text-sm font-semibold text-white">
              Evidence Privacy ({privateEvidence.length} 🔒)
            </h3>
            <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
              {evidence.length === 0 ? (
                <p className="text-xs text-slate-500">No evidence yet.</p>
              ) : (
                evidence.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onToggleEvidencePrivate(ev.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs ${
                      ev.private
                        ? 'border-amber-800/60 bg-amber-950/30 text-amber-200'
                        : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="truncate">
                      <strong className="font-mono">{ev.id}</strong> ({ev.date}) {ev.text}
                    </span>
                    <Lock className={`h-3.5 w-3.5 shrink-0 ${ev.private ? 'opacity-100' : 'opacity-25'}`} />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {story && (
        <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
          <div
            className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${
              story.leakCheck.passed
                ? 'border-emerald-800/60 bg-emerald-950/30 text-emerald-200'
                : 'border-rose-800/60 bg-rose-950/30 text-rose-200'
            }`}
          >
            {story.leakCheck.passed ? (
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            )}
            <div>
              <p className="font-semibold">
                {story.leakCheck.passed
                  ? 'Privacy Leak Check Passed'
                  : 'Potential Private Content Leak Detected'}
              </p>
              <p className="text-xs opacity-90">{story.leakCheck.summary}</p>
              {story.leakCheck.flagged_snippets.length > 0 && (
                <ul className="mt-1 list-disc pl-4 text-xs">
                  {story.leakCheck.flagged_snippets.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Generated {new Date(story.generatedAt).toLocaleString()}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy Markdown'}
              </button>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Download className="h-3.5 w-3.5" />
                Download .md
              </button>
            </div>
          </div>

          <pre className="max-h-[420px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-800 bg-slate-950 p-4 font-sans text-sm leading-relaxed text-slate-200">
            {story.markdown}
          </pre>
        </div>
      )}
    </div>
  );
}
