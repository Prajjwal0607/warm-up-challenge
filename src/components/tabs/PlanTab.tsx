import { CalendarRange, Link2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { generatePlan } from '../../services/gemini';
import type { EvidenceItem, Insight, PlanQuarter } from '../../types';

interface PlanTabProps {
  apiKey: string;
  model: string;
  evidence: EvidenceItem[];
  insights: Insight[];
  plan: PlanQuarter[];
  onSetPlan: (plan: PlanQuarter[]) => void;
}

export function PlanTab({ apiKey, model, evidence, insights, plan, onSetPlan }: PlanTabProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generatePlan(apiKey, insights, evidence, model);
      onSetPlan(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quarterly plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Next-Year Quarterly Plan</h2>
          <p className="text-sm text-slate-400">
            Realistic Q1–Q4 goals linked to your insight IDs and sized to last year&apos;s real
            capacity.
          </p>
        </div>
        <button
          type="button"
          disabled={loading || insights.length === 0}
          onClick={handleGenerate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Building Plan...
            </>
          ) : (
            <>
              <CalendarRange className="h-4 w-4" />
              {plan.length > 0 ? 'Regenerate Plan' : 'Generate Quarterly Plan'}
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-800/60 bg-rose-950/40 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {plan.length === 0 && !loading ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-500">
          {insights.length === 0
            ? 'Generate insights in the Insights tab first so goals can link to them.'
            : 'Click "Generate Quarterly Plan" to create a capacity-calibrated roadmap.'}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {plan.map((q) => (
            <div
              key={q.quarter}
              className="rounded-xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-indigo-950 px-2.5 py-1 font-mono text-sm font-bold text-indigo-300">
                  {q.quarter}
                </span>
                <span className="text-xs font-medium text-slate-400">{q.goals.length} goals</span>
              </div>
              <h3 className="mt-2.5 text-base font-semibold text-white">{q.theme}</h3>

              <div className="mt-3 space-y-3">
                {q.goals.map((goal, idx) => (
                  <div
                    key={`${q.quarter}-${idx}`}
                    className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 text-sm"
                  >
                    <p className="font-medium text-slate-100">{goal.title}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      <span className="font-semibold text-slate-300">Capacity fit:</span>{' '}
                      {goal.capacity_rationale}
                    </p>
                    <p className="mt-1 text-xs text-emerald-300">
                      <span className="font-semibold">Target:</span> {goal.target_metric}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Link2 className="h-3.5 w-3.5 text-indigo-400" />
                      {goal.linked_insight_ids.map((id) => (
                        <span
                          key={id}
                          className="rounded bg-indigo-950/80 px-1.5 py-0.5 font-mono text-xs text-indigo-300"
                        >
                          {id}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
