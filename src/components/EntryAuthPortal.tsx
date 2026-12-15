import { useState, type FormEvent } from 'react';
import {
  KeyRound,
  UserPlus,
  LogIn,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Lock,
} from 'lucide-react';
import type { WorkspaceUser } from '../types/nova';
import { WatermarkLayer } from './WatermarkLayer';
import { signInWithGoogle } from '../firebase';

interface EntryAuthPortalProps {
  onAuthenticated: (token: string, user: WorkspaceUser) => void;
}

export function EntryAuthPortal({ onAuthenticated }: EntryAuthPortalProps) {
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
        body: JSON.stringify({ email: email.trim(), name: name.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || (mode === 'register' ? 'Registration failed.' : 'Sign-in failed.'));
      }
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
      if (!userEmail) throw new Error('Google account did not return a valid email address.');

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
    <div className="relative min-h-screen w-full flex flex-col justify-between bg-gradient-to-b from-[#050811] via-[#070D1E] to-[#0A1227] text-[#F3F7FF] overflow-y-auto px-4 py-8 sm:px-6 lg:px-8">
      {/* Background ambient lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full bg-cyan-500/10 blur-[150px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 right-10 w-[500px] h-[500px] rounded-full bg-indigo-500/10 blur-[140px]"
      />

      {/* Subtle photographic watermark backdrop */}
      <WatermarkLayer themeId="milky-way" />

      {/* Top Brand Header */}
      <header className="relative z-10 flex flex-col items-center justify-center pt-2 sm:pt-4 text-center">
        <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl p-[2px] bg-gradient-to-tr from-[#22D3EE] via-[#818CF8] to-[#C084FC] shadow-[0_0_35px_rgba(34,211,238,0.45)]">
          <span className="flex h-full w-full items-center justify-center rounded-[14px] bg-[#070B16]">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <polygon
                points="12,2.5 20.5,7.5 20.5,16.5 12,21.5 3.5,16.5 3.5,7.5"
                stroke="#22D3EE"
                strokeWidth="1.8"
                fill="rgba(34,211,238,0.18)"
              />
              <circle cx="12" cy="12" r="3.2" stroke="#A855F7" strokeWidth="1.8" fill="#A855F7" />
            </svg>
          </span>
        </div>
        <h1 className="mt-3 font-display text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white via-[#E2ECFF] to-[#A5C3FF] bg-clip-text text-transparent">
          NOVA AI OS
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#9CB0D4]">
          Dark Futuristic Cognitive Operating System &middot; Multi-Model Intelligence
        </p>
      </header>

      {/* Main Authentication Card */}
      <main className="relative z-10 my-6 flex items-center justify-center">
        <div className="w-full max-w-[480px] rounded-3xl border border-white/12 bg-[#090F21]/90 p-6 sm:p-8 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
          {/* Header pill */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-950/40 px-3 py-1 text-[11px] font-semibold text-cyan-300">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Identity Verification Required</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#9CB0D4]">
              <Sparkles className="h-3 w-3 text-cyan-400" aria-hidden="true" />
              <span>Gemini 4 / 3.8</span>
            </span>
          </div>

          <h2 className="mt-4 font-display text-xl sm:text-2xl font-bold text-[#F3F7FF]">
            {mode === 'register' ? 'Register Your Account' : 'Sign In to NOVA AI'}
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-[#9CB0D4] leading-relaxed">
            {mode === 'register'
              ? 'Create a verified account to unlock the full cognitive operating system, autonomous agent workflows, and private project workspaces.'
              : 'Welcome back. Sign in with your registered account credentials or your verified Google device account.'}
          </p>

          {/* Quick Google Sign-In with device account */}
          <div className="mt-5">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] px-4 py-3 text-xs sm:text-sm font-semibold text-[#F3F7FF] transition-all duration-150 shadow-sm cursor-pointer disabled:opacity-50"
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
              <span>Continue with Google Device Account</span>
            </button>

            <div className="relative my-4 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <span className="relative px-3 text-[10px] uppercase tracking-wider text-[#9CB0D4] bg-[#090F21]">
                Or continue with email
              </span>
            </div>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex rounded-xl border border-white/10 bg-[#060A16] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-[#22D3EE]/25 to-[#818CF8]/25 text-[#F3F7FF] border border-[#22D3EE]/50 shadow-sm'
                  : 'text-[#9CB0D4] hover:text-[#F3F7FF]'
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
              className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-[#22D3EE]/25 to-[#818CF8]/25 text-[#F3F7FF] border border-[#22D3EE]/50 shadow-sm'
                  : 'text-[#9CB0D4] hover:text-[#F3F7FF]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign In</span>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {mode === 'register' && (
              <div>
                <label htmlFor="portal-name" className="block text-xs font-semibold text-[#9CB0D4]">
                  Full Name
                </label>
                <input
                  id="portal-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Fabian Dickson"
                  className="mt-1 w-full rounded-xl border border-white/12 bg-[#060A16] px-3.5 py-2.5 text-sm text-[#F3F7FF] placeholder-[#9CB0D4]/40 focus:border-[#22D3EE] focus:outline-none transition-colors"
                />
              </div>
            )}

            <div>
              <label htmlFor="portal-email" className="block text-xs font-semibold text-[#9CB0D4]">
                Email Address
              </label>
              <input
                id="portal-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#060A16] px-3.5 py-2.5 text-sm text-[#F3F7FF] placeholder-[#9CB0D4]/40 focus:border-[#22D3EE] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="portal-pass" className="block text-xs font-semibold text-[#9CB0D4]">
                Password {mode === 'register' && <span className="text-[11px] text-[#9CB0D4]/70">(min 8 characters)</span>}
              </label>
              <input
                id="portal-pass"
                type="password"
                required
                minLength={mode === 'register' ? 8 : 1}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1 w-full rounded-xl border border-white/12 bg-[#060A16] px-3.5 py-2.5 text-sm text-[#F3F7FF] placeholder-[#9CB0D4]/40 focus:border-[#22D3EE] focus:outline-none transition-colors"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/70 p-3 text-xs text-rose-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#22D3EE] via-[#6366F1] to-[#A855F7] px-5 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(34,211,238,0.35)] hover:brightness-110 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'register' ? 'Register Account & Open NOVA AI' : 'Sign In & Launch NOVA AI'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {/* Admin notice */}
          <div className="mt-5 rounded-xl border border-white/8 bg-[#060A16]/60 p-3 text-[11px] text-[#9CB0D4] leading-relaxed">
            <span className="font-semibold text-white">Administrator Access:</span> Sign in with an authorized email (e.g.{' '}
            <span className="text-[#22D3EE]">fabiandickson14@gmail.com</span>) to automatically unlock the NOVA AI Admin Console &amp; Model Orchestration plane.
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center text-[11px] text-[#9CB0D4]/70 pb-2">
        <span>NOVA AI Cognitive OS &middot; Protected with HMAC Bearer Sessions &amp; Firebase Authentication</span>
      </footer>
    </div>
  );
}
