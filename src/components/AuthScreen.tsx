import { Lock, LogIn, Sparkles, User } from 'lucide-react';
import { useState, type FormEvent } from 'react';

export const DEMO_CREDENTIALS = {
  email: 'demo@rewindlite.app',
  password: 'rewind2026',
  name: 'Demo Analyst',
} as const;

interface AuthScreenProps {
  onLogin: (email: string) => void;
}

export function AuthScreen({ onLogin }: AuthScreenProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      email.trim().toLowerCase() === DEMO_CREDENTIALS.email &&
      password === DEMO_CREDENTIALS.password
    ) {
      onLogin(DEMO_CREDENTIALS.email);
      return;
    }

    setError('Invalid credentials. Use the demo login & password shown below.');
  };

  const handleFillDemo = () => {
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    setError(null);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Rewind Lite</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in to access your Year-in-Review Analyst workspace
          </p>
        </div>

        <div className="rounded-xl border border-indigo-800/50 bg-indigo-950/30 p-3.5 text-xs text-indigo-200">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-indigo-300">Demo Login Credentials</p>
              <p className="mt-1 font-mono">
                Email: <span className="text-white">{DEMO_CREDENTIALS.email}</span>
              </p>
              <p className="font-mono">
                Password: <span className="text-white">{DEMO_CREDENTIALS.password}</span>
              </p>
            </div>
            <button
              type="button"
              onClick={handleFillDemo}
              className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
            >
              Use Demo
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Email</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={DEMO_CREDENTIALS.email}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-rose-800/60 bg-rose-950/40 px-3 py-2 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}
