import { useState, type FormEvent } from 'react';
import { KeyRound, UserPlus, LogIn, AlertTriangle, RefreshCw, LogOut } from 'lucide-react';
import type { ThemeId, WorkspaceUser } from '../types/nova';
import { TOOL_THEMES } from '../styles/toolThemes';
import { WatermarkLayer } from './WatermarkLayer';
import { ThemeMotif } from './ThemeMotif';

interface WorkspaceAuthGateProps {
  themeId: ThemeId;
  moduleTitle: string;
  moduleDescription: string;
  user: WorkspaceUser | null;
  onAuthenticated: (token: string, user: WorkspaceUser) => void;
  onSignOut?: () => void;
}

export function WorkspaceAuthBanner({
  user,
  onSignOut,
  accentHex,
  chipBorder,
  primaryText,
  secondaryText,
}: {
  user: WorkspaceUser;
  onSignOut: () => void;
  accentHex: string;
  chipBorder: string;
  primaryText: string;
  secondaryText: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="text-right">
        <p className="text-xs font-bold" style={{ color: primaryText }}>
          {user.name}
        </p>
        <p className="font-mono text-[10px]" style={{ color: secondaryText }}>
          {user.email}
        </p>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="inline-flex items-center gap-1.5 rounded-xl border bg-[#0B1122] px-3 py-1.5 text-xs font-semibold hover:bg-rose-950/60"
        style={{ borderColor: chipBorder, color: accentHex }}
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Switch / Sign Out</span>
      </button>
    </div>
  );
}

export function WorkspaceAuthGate({
  themeId,
  moduleTitle,
  moduleDescription,
  onAuthenticated,
}: WorkspaceAuthGateProps) {
  const theme = TOOL_THEMES[themeId];
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Authentication failed.');
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[560px] px-4 py-10 sm:px-6">
      <div
        className="relative overflow-hidden rounded-3xl p-7 sm:p-9 backdrop-blur-xl"
        style={{
          background: theme.surfaceBackground,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <WatermarkLayer themeId={themeId} />
        <ThemeMotif theme={theme} />

        <div className="relative z-10">
          <div
            className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
            style={{ background: theme.ctaStyle }}
          >
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
            {moduleTitle}
          </h1>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.secondaryText }}>
            {moduleDescription} Sign in or create a private workspace account so your projects,
            agents, and workflows stay strictly isolated to you.
          </p>

          <div
            className="mt-5 flex rounded-xl border p-1"
            style={{ borderColor: theme.cardBorder, backgroundColor: theme.inputBg }}
          >
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-white/14 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create Account</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-white/14 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <div>
                <label htmlFor="ws-name" className="block text-xs font-semibold" style={{ color: theme.secondaryText }}>
                  Full Name
                </label>
                <input
                  id="ws-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Amara Okafor"
                  className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.chipBorder,
                    color: theme.primaryText,
                  }}
                />
              </div>
            )}

            <div>
              <label htmlFor="ws-email" className="block text-xs font-semibold" style={{ color: theme.secondaryText }}>
                Email Address
              </label>
              <input
                id="ws-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
            </div>

            <div>
              <label htmlFor="ws-pass" className="block text-xs font-semibold" style={{ color: theme.secondaryText }}>
                Password (min 8 characters)
              </label>
              <input
                id="ws-pass"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/70 p-3 text-xs text-rose-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-55"
              style={{ background: theme.ctaStyle }}
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <span>{mode === 'register' ? 'Create Private Workspace' : 'Unlock Workspace'}</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
