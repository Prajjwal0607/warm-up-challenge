import { Loader2, Send, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { askEvidence } from '../../services/gemini';
import type { ChatMessage, EvidenceItem } from '../../types';

interface AskTabProps {
  apiKey: string;
  model: string;
  evidence: EvidenceItem[];
  messages: ChatMessage[];
  onSetMessages: (messages: ChatMessage[]) => void;
}

const SUGGESTED_QUESTIONS = [
  'What caused my February burnout, and what changed in March? [cite IDs]',
  'How much did I save by canceling unused subscriptions?',
  'What was my exact resting heart rate in July?',
];

export function AskTab({ apiKey, model, evidence, messages, onSetMessages }: AskTabProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;
    setError(null);

    const userMsg: ChatMessage = {
      id: `M${Date.now()}-u`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    onSetMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const answer = await askEvidence(apiKey, trimmed, evidence, model);
      const assistantMsg: ChatMessage = {
        id: `M${Date.now()}-a`,
        role: 'assistant',
        text: answer,
        timestamp: new Date().toISOString(),
      };
      onSetMessages([...nextHistory, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to answer question.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Ask Your Evidence</h2>
          <p className="text-sm text-slate-400">
            Strictly grounded Q&amp;A. Answers cite <code className="text-indigo-300">[E12]</code>
            -style IDs or say &ldquo;not enough evidence&rdquo;.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => onSetMessages([])}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear chat
          </button>
        )}
      </div>

      {evidence.length > 0 && messages.length === 0 && (
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void sendQuestion(q)}
              className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 hover:border-indigo-500 hover:text-white"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-800/60 bg-rose-950/40 px-4 py-2.5 text-sm text-rose-300">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
        <div className="max-h-[420px] space-y-3 overflow-y-auto pr-1">
          {messages.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              {evidence.length === 0
                ? 'Upload or load sample data first to start asking questions.'
                : 'Ask anything about your year—Gemini will cite [E#] IDs or tell you when evidence is missing.'}
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`rounded-xl p-3.5 text-sm ${
                  msg.role === 'user'
                    ? 'ml-8 bg-indigo-600/20 border border-indigo-700/50 text-indigo-100'
                    : 'mr-8 bg-slate-950/80 border border-slate-800 text-slate-200'
                }`}
              >
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                  {msg.role === 'user' ? 'You' : 'Analyst'}
                </div>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
              </div>
            ))
          )}
          {loading && (
            <div className="mr-8 flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-400" />
              Checking evidence...
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={evidence.length === 0 || loading}
            placeholder="Ask a question grounded in your evidence..."
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={evidence.length === 0 || loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
