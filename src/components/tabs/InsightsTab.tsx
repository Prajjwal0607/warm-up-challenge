import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  Loader2,
  Lock,
  ShieldAlert,
  Unlock,
} from 'lucide-react';
import { useState } from 'react';
import { challengeInsight, generateInsights } from '../../services/gemini';
import type { EvidenceItem, Insight } from '../../types';

interface InsightsTabProps {
  apiKey: string;
  model: string;
  evidence: EvidenceItem[];
  insights: Insight[];
  onSetInsights: (insights: Insight[]) => void;
  onTogglePrivate: (id: string) => void;
}

const TYPE_STYLES: Record<Insight['type'], string> = {
  pattern: 'bg-sky-950/70 text-sky-300 border-sky-800/70',
  turning_point: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70',
  blind_spot: 'bg-rose-950/70 text-rose-300 border-rose-800/70',
};

const CONFIDENCE_STYLES: Record<Insight['confidence'], string> = {
  high: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/60',
  medium: 'bg-indigo-900/40 text-indigo-300 border-indigo-700/60',
  thin: 'bg-amber-900/40 text-amber-300 border-amber-700/60',
};

export function InsightsTab({
  apiKey,
  model,
  evidence,
  insights,
  onSetInsights,
  onTogglePrivate,
}: InsightsTabProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openDrawers, setOpenDrawers] = useState<Record<string, boolean>>({});
  const [challengingId, setChallengingId] = useState<string | null>(null);
  const [challengeReason, setChallengeReason] = useState('');
  const [challengeLoading, setChallengeLoading] = useState(false);

  const evidenceMap = new Map(evidence.map((e) => [e.id, e]));

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateInsights(apiKey, evidence, model);
      onSetInsights(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate insights.');
    } finally {
      setLoading(false);
    }
  };

  const handleChallengeSubmit = async (insight: Insight) => {
    if (!challengeReason.trim()) return;
    setChallengeLoading(true);
    setError(null);
    try {
      const res = await challengeInsight(apiKey, insight, challengeReason.trim(), evidence, model);
      const updated = insights.map((item) => {
        if (item.id !== insight.id) return item;
        return {
          ...item,
          insight: res.updated_insight || item.insight,
          confidence: item.evidence_ids.length < 3 ? 'thin' : res.updated_confidence,
          challenges: [
            ...item.challenges,
            {
              id: `C${item.challenges.length + 1}`,
              reason: challengeReason.trim(),
              verdict: res.verdict,
              why: res.why,
              updated_insight: res.updated_insight,
              timestamp: new Date().toISOString(),
            },
          ],
        };
      });
      onSetInsights(updated);
      setChallengeReason('');
      setChallengingId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate challenge.');
    } finally {
      setChallengeLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Evidence-Grounded Insights</h2>
          <p className="text-sm text-slate-400">
            Every claim cites <code className="text-indigo-300">evidence_ids</code>. Insights with
            fewer than 3 supporting items are automatically flagged{' '}
            <span className="text-amber-300">thin</span>.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || evidence.length === 0}
          onClick={handleGenerate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing {evidence.length} items...
            </>
          ) : (
            <>
              <Lightbulb className="h-4 w-4" />
              {insights.length > 0 ? 'Regenerate Insights' : 'Analyze Evidence'}
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-800/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {insights.length === 0 && !loading ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-500">
          {evidence.length === 0
            ? 'Upload or load sample data in the Upload tab first.'
            : 'Click "Analyze Evidence" to extract patterns, turning points, and blind spots.'}
        </div>
      ) : (
        <div className="grid gap-4">
          {insights.map((item) => {
            const drawerOpen = Boolean(openDrawers[item.id]);
            const isChallenging = challengingId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-xl border border-slate-800 bg-slate-900/70 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300">
                      {item.id}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${TYPE_STYLES[item.type]}`}
                    >
                      {item.type.replace('_', ' ')}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${CONFIDENCE_STYLES[item.confidence]}`}
                    >
                      {item.confidence} confidence ({item.evidence_ids.length} items)
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTogglePrivate(item.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                        item.private
                          ? 'border-amber-700 bg-amber-900/40 text-amber-200'
                          : 'border-slate-700 bg-slate-800 text-slate-300 hover:text-white'
                      }`}
                    >
                      {item.private ? (
                        <span className="inline-flex items-center gap-1">
                          <Lock className="h-3 w-3" /> Private
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1">
                          <Unlock className="h-3 w-3" /> Public
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChallengingId(isChallenging ? null : item.id);
                        setChallengeReason('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:border-indigo-500 hover:text-white"
                    >
                      <ShieldAlert className="h-3.5 w-3.5 text-indigo-400" />
                      Challenge this
                    </button>
                  </div>
                </div>

                <h3 className="mt-3 text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{item.insight}</p>

                {item.caveat && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-900/50 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>{item.caveat}</span>
                  </div>
                )}

                {isChallenging && (
                  <div className="mt-3 rounded-lg border border-indigo-800/60 bg-slate-950/80 p-3">
                    <label className="block text-xs font-medium text-indigo-300">
                      Why do you disagree or want Gemini to re-evaluate?
                    </label>
                    <textarea
                      rows={2}
                      value={challengeReason}
                      onChange={(e) => setChallengeReason(e.target.value)}
                      placeholder="e.g. February overtime was a one-off launch, not a recurring habit..."
                      className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                    />
                    <div className="mt-2 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setChallengingId(null)}
                        className="rounded-lg px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={challengeLoading || !challengeReason.trim()}
                        onClick={() => handleChallengeSubmit(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                      >
                        {challengeLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Submit Challenge
                      </button>
                    </div>
                  </div>
                )}

                {item.challenges.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {item.challenges.map((ch) => (
                      <div
                        key={ch.id}
                        className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded px-2 py-0.5 font-semibold uppercase ${
                              ch.verdict === 'revised'
                                ? 'bg-emerald-950 text-emerald-300'
                                : 'bg-sky-950 text-sky-300'
                            }`}
                          >
                            {ch.verdict}
                          </span>
                          <span className="text-slate-400">Your challenge: &ldquo;{ch.reason}&rdquo;</span>
                        </div>
                        <p className="mt-1.5 text-slate-300">{ch.why}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 border-t border-slate-800 pt-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setOpenDrawers((prev) => ({ ...prev, [item.id]: !drawerOpen }))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    {drawerOpen ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                    Evidence Drawer ({item.evidence_ids.length} cited)
                  </button>

                  {drawerOpen && (
                    <div className="mt-2 space-y-1.5">
                      {item.evidence_ids.map((eid) => {
                        const ev = evidenceMap.get(eid);
                        return (
                          <div
                            key={eid}
                            className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-xs text-slate-300"
                          >
                            <span className="mr-2 font-mono font-semibold text-indigo-300">
                              [{eid}]
                            </span>
                            {ev ? (
                              <>
                                <span className="mr-2 text-slate-500">
                                  ({ev.date} • {ev.source})
                                </span>
                                <span>{ev.text}</span>
                              </>
                            ) : (
                              <span className="text-slate-500">Evidence item not found.</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
