import { useState, type FormEvent } from 'react';
import { KeyRound, UserPlus, LogIn, AlertTriangle, RefreshCw, LogOut } from 'lucide-react';
import type { ThemeId, WorkspaceUser } from '../types/nova';
import { TOOL_THEMES } from '../styles/toolThemes';
import { WatermarkLayer } from './WatermarkLayer';
import { ThemeMotif } from './ThemeMotif';
import { signInWithGoogle } from '../firebase';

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

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      const googleUser = await signInWithGoogle();
      const userEmail = googleUser.email;
      const userName = googleUser.displayName || userEmail?.split('@')[0] || 'Google User';
      if (!userEmail) throw new Error('Google account did not return a valid email.');
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, name: userName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Google authentication failed.');
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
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

          <div className="mt-5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold transition-all duration-150 hover:bg-white/10 shadow-sm cursor-pointer"
              style={{
                borderColor: theme.cardBorder,
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: theme.primaryText,
              }}
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.13 0-5.78-2.11-6.73-4.96H1.18v3.15C3.15 21.32 7.23 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.24c-.25-.72-.38-1.49-.38-2.24s.13-1.52.38-2.24V6.6H1.18C.43 8.12 0 9.82 0 12s.43 3.88 1.18 5.4l4.09-3.16z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.23 0 3.15 2.68 1.18 6.6l4.09 3.15c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Sign in with Google Device Account</span>
            </button>
            <div className="relative my-4 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <span
                className="relative px-3 text-[10px] uppercase tracking-wider text-[#9CB0D4]"
                style={{ backgroundColor: '#0D152C' }}
              >
                Or sign in with email
              </span>
            </div>
          </div>

          <div
            className="flex rounded-xl border p-1"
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
