import { CheckCircle2, Eye, EyeOff, KeyRound, Sparkles, X } from 'lucide-react';
import { useState } from 'react';

export const GEMINI_MODELS = [
  { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash (Balanced • Default)' },
  { id: 'gemini-2.5-pro', label: 'gemini-2.5-pro (Deepest Reasoning)' },
  { id: 'gemini-2.5-flash-lite', label: 'gemini-2.5-flash-lite (Fastest)' },
  { id: 'gemini-2.0-flash', label: 'gemini-2.0-flash (Previous Gen)' },
] as const;

interface ApiKeyBannerProps {
  apiKey: string;
  model: string;
  onChangeKey: (key: string) => void;
  onChangeModel: (model: string) => void;
}

export function ApiKeyBanner({
  apiKey,
  model,
  onChangeKey,
  onChangeModel,
}: ApiKeyBannerProps) {
  const [visible, setVisible] = useState(false);
  const hasKey = apiKey.trim().length > 0;

  return (
    <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-200">
          <KeyRound className="h-4 w-4 text-indigo-400" />
          <span className="font-medium">Analysis Engine</span>
          {hasKey ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/70 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              Connected: {model}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-950/70 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
              <Sparkles className="h-3 w-3" />
              Free Local Model (No key needed)
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={model}
            onChange={(e) => onChangeModel(e.target.value)}
            aria-label="Select Gemini model"
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          >
            {GEMINI_MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>

          <input
            type={visible ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => onChangeKey(e.target.value)}
            placeholder="Paste Gemini API key (AIza...)"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none sm:w-64"
          />

          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-white"
            aria-label={visible ? 'Hide API key' : 'Show API key'}
          >
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>

          {hasKey && (
            <button
              type="button"
              onClick={() => onChangeKey('')}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-rose-300"
              aria-label="Clear API key"
              title="Clear saved API key and switch back to Free Local Model"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-400">
        {hasKey
          ? `Using ${model} with your browser-stored API key for full AI reasoning.`
          : 'Currently connected to the Free Local Model. For deeper AI evaluation, paste your Gemini API key above and choose a Gemini model.'}
      </p>
    </div>
  );
}
