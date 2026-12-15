import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Cpu,
  CreditCard,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Network,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  Sliders,
  Trash2,
  Users,
  BarChart3,
  Zap,
  Star,
  Bot,
  Palette,
  Play,
  Pause,
  SkipForward,
  RotateCcw,
} from 'lucide-react';
import { ALL_THEME_IDS, TOOL_THEMES } from '../../styles/toolThemes';
import { useNovaTheme, useThemeControl } from '../../context/ThemeContext';
import type { AdminOverviewPayload, ThemeId } from '../../types/nova';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';

export type AdminTab =
  | 'overview'
  | 'ecosystem'
  | 'users'
  | 'roles'
  | 'models'
  | 'themes'
  | 'providers'
  | 'analytics'
  | 'tokens'
  | 'health'
  | 'security'
  | 'audit'
  | 'features'
  | 'notifications'
  | 'billing'
  | 'settings';

const ADMIN_TABS: { id: AdminTab; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'ecosystem', label: 'Agents & Workflows', icon: Bot },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'roles', label: 'Roles & RBAC', icon: Shield },
  { id: 'models', label: 'AI Model Engine', icon: Cpu },
  { id: 'themes', label: 'Themes & Auto-Cycle', icon: Palette },
  { id: 'providers', label: 'API Providers', icon: Network },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'tokens', label: 'Token & Cost', icon: Activity },
  { id: 'health', label: 'System Health', icon: CheckCircle2 },
  { id: 'security', label: 'Security Center', icon: Lock },
  { id: 'audit', label: 'Audit & Errors', icon: FileText },
  { id: 'features', label: 'Feature Controls', icon: Sliders },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'billing', label: 'Billing', icon: CreditCard },
  { id: 'settings', label: 'Admin Settings', icon: Settings },
];

const ALL_PERMISSIONS = [
  'analytics:read',
  'users:manage',
  'roles:manage',
  'models:manage',
  'providers:manage',
  'billing:manage',
  'security:audit',
  'settings:manage',
];

export function AdminDashboard({ initialTab }: { initialTab?: AdminTab }) {
  const theme = useNovaTheme('quantum-grid');
  const {
    settings: themeSettings,
    currentAutoThemeId,
    updateSettings: updateThemeSettings,
    toggleThemeInCycle,
    resetDefaults: resetThemeDefaults,
    stepNextTheme,
  } = useThemeControl();

  // Token kept strictly in React memory (never localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [envLocked, setEnvLocked] = useState(false);
  const [availableRoles, setAvailableRoles] = useState<string[]>([
    'Super Admin',
    'Operations Admin',
    'Security Auditor',
    'Analyst',
  ]);

  const [operatorName, setOperatorName] = useState('Amara Okafor');
  const [selectedRole, setSelectedRole] = useState('Super Admin');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab ?? 'overview');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [overview, setOverview] = useState<AdminOverviewPayload | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [testingModelId, setTestingModelId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<
    Record<string, { ok: boolean; latencyMs: number; message: string }>
  >({});

  // Interactive form states
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState('Analyst');
  const [userSearch, setUserSearch] = useState('');
  const [auditSeverityFilter, setAuditSeverityFilter] = useState<
    'All' | 'Info' | 'Warning' | 'Critical'
  >('All');

  const fetchStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      const data = await res.json();
      setConfigured(Boolean(data.configured));
      setEnvLocked(Boolean(data.envLocked));
      if (Array.isArray(data.availableRoles)) {
        setAvailableRoles(data.availableRoles);
      }
    } catch {
      setAuthError('Unable to reach server authentication status.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const fetchOverview = useCallback(async (bearer: string) => {
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${bearer}` },
      });
      const data = await res.json();
      if (res.status === 401) {
        setToken(null);
        setOverview(null);
        return;
      }
      if (!res.ok) throw new Error(data?.error || 'Failed to load admin overview.');
      setOverview(data);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to load control plane.');
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    if (token) {
      void fetchOverview(token);
    }
  }, [token, fetchOverview]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, operatorName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Setup failed.');
      setToken(data.token);
      setPassword('');
      setConfigured(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to claim admin password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, operatorName, role: selectedRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Authentication failed.');
      setToken(data.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    }
    setToken(null);
    setOverview(null);
  };

  const mutateAdmin = async (
    url: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    body?: Record<string, unknown>,
    successMsg?: string
  ) => {
    if (!token) return;
    setActionError(null);
    setActionSuccess(null);
    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Operation denied by server.');
      await fetchOverview(token);
      if (successMsg) setActionSuccess(successMsg);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Admin mutation failed.');
    }
  };

  const handleTestModel = async (modelId: string) => {
    if (!token) return;
    setTestingModelId(modelId);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/models/${modelId}/test`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Model test denied.');
      setTestResults((prev) => ({ ...prev, [modelId]: data }));
      await fetchOverview(token);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Connection test failed.');
    } finally {
      setTestingModelId(null);
    }
  };

  // --- Auth Gate View ---
  if (!token || !overview) {
    return (
      <div className="mx-auto max-w-[540px] px-4 py-12 sm:px-6">
        <div
          className="relative overflow-hidden rounded-3xl p-7 sm:p-9 backdrop-blur-xl"
          style={{
            background: theme.surfaceBackground,
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: theme.cardShadow,
          }}
        >
          <WatermarkLayer themeId={theme.id} />
          <ThemeMotif theme={theme} />

          <div className="relative z-10">
            <div
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-sm"
              style={{ background: theme.ctaStyle }}
            >
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </div>

            <p
              className="mt-4 font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
              style={{ color: theme.accentHex }}
            >
              {theme.name}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
              {configured ? 'Admin Control Center Sign-In' : 'Claim Initial Admin Credential'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.secondaryText }}>
              {configured
                ? envLocked
                  ? 'Protected by server-side NOVA_ADMIN_PASSCODE and role-based session tokens.'
                  : 'Enter your claimed admin password to access RBAC governance, model routing, and telemetry.'
                : 'No admin passcode is configured yet. Set the initial server-hashed password (minimum 8 characters) to claim Super Admin access.'}
            </p>

            {statusLoading ? (
              <div className="py-8 text-center text-xs" style={{ color: theme.secondaryText }}>
                Checking server status...
              </div>
            ) : (
              <form
                onSubmit={configured ? handleLogin : handleBootstrap}
                className="mt-6 space-y-4"
              >
                <div>
                  <label
                    htmlFor="adm-name"
                    className="block text-xs font-semibold"
                    style={{ color: theme.secondaryText }}
                  >
                    Operator Name
                  </label>
                  <input
                    id="adm-name"
                    type="text"
                    required
                    value={operatorName}
                    onChange={(e) => setOperatorName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  />
                </div>

                {configured && (
                  <div>
                    <label
                      htmlFor="adm-role"
                      className="block text-xs font-semibold"
                      style={{ color: theme.secondaryText }}
                    >
                      Session Role
                    </label>
                    <select
                      id="adm-role"
                      value={selectedRole}
                      onChange={(e) => setSelectedRole(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      {availableRoles.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="adm-pass"
                    className="block text-xs font-semibold"
                    style={{ color: theme.secondaryText }}
                  >
                    {configured ? 'Admin Passcode' : 'New Admin Password (min 8 chars)'}
                  </label>
                  <input
                    id="adm-pass"
                    type="password"
                    required
                    minLength={configured ? 1 : 8}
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

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3 text-xs text-rose-200"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>{authError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-55"
                  style={{ background: theme.ctaStyle }}
                >
                  {authSubmitting ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <span>{configured ? 'Authenticate Session' : 'Initialize & Enter Console'}</span>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const maxTraffic = Math.max(...overview.trafficSeries.map((t) => t.requests), 1);
  const filteredUsers = overview.users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    return !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });
  const filteredAudit = overview.auditLogs.filter(
    (log) => auditSeverityFilter === 'All' || log.severity === auditSeverityFilter
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Top Control Header — Quantum Titanium Grid Dark Theme */}
      <div
        className="relative overflow-hidden rounded-3xl p-5 sm:p-6 backdrop-blur-xl"
        style={{
          background: theme.surfaceBackground,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <WatermarkLayer themeId={theme.id} />
        <ThemeMotif theme={theme} />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold" style={{ color: theme.accentHex }}>
              {overview.currentSession.role} · Signed in as {overview.currentSession.actor}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
              NOVA AI Control Center
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchOverview(token)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold hover:brightness-110"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/75 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-900/75"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mt-4 flex items-center gap-2 rounded-2xl border border-rose-500/40 bg-rose-950/75 px-4 py-3 text-xs font-medium text-rose-200"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div className="mt-4 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-950/75 px-4 py-3 text-xs font-medium text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span>{actionSuccess}</span>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Navigation Rail (15 Administrative Modules) */}
        <aside
          className="rounded-3xl p-3 backdrop-blur-xl lg:col-span-3"
          style={{
            background: theme.surfaceBackground,
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: theme.cardShadow,
          }}
        >
          <nav aria-label="Admin sections" className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
            {ADMIN_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setActionError(null);
                    setActionSuccess(null);
                  }}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-all"
                  style={{
                    backgroundColor: active ? theme.chipBg : 'transparent',
                    border: active ? `1px solid ${theme.accentHex}` : '1px solid transparent',
                    color: active ? theme.primaryText : theme.secondaryText,
                  }}
                >
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: active ? theme.accentHex : theme.secondaryText }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Admin Stage */}
        <section
          className="relative overflow-hidden rounded-3xl p-5 sm:p-7 backdrop-blur-xl lg:col-span-9"
          style={{
            background: theme.surfaceBackground,
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: theme.cardShadow,
          }}
        >
          <WatermarkLayer themeId={theme.id} />

          <div className="relative z-10 space-y-6">
            {/* 1. OVERVIEW */}
            {activeTab === 'overview' && (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {[
                    { label: 'Active Users', val: overview.kpis.activeUsers.toLocaleString() },
                    { label: 'Total AI Requests', val: overview.kpis.totalRequests.toLocaleString() },
                    {
                      label: 'Tokens Processed',
                      val: `${Math.round(overview.kpis.tokensProcessed / 1000)}K`,
                    },
                    { label: 'Average Latency', val: `${overview.kpis.avgLatencyMs} ms` },
                    { label: 'Gateway Uptime', val: `${overview.kpis.uptimePercent}%` },
                    { label: 'Monthly Spend', val: `$${overview.kpis.monthlySpendUsd.toFixed(2)}` },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-2xl border p-4 backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                        {kpi.label}
                      </p>
                      <p
                        className="mt-1.5 font-mono text-2xl font-bold tabular-nums"
                        style={{ color: theme.primaryText }}
                      >
                        {kpi.val}
                      </p>
                    </div>
                  ))}
                </div>

                {/* 7-Day Traffic Bar Visualization */}
                <div
                  className="rounded-2xl border p-5 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <div className="flex items-center justify-between">
                    <h2
                      className="font-display text-base font-bold"
                      style={{ color: theme.primaryText }}
                    >
                      7-Day Request &amp; Token Velocity
                    </h2>
                    <span className="font-mono text-xs" style={{ color: theme.secondaryText }}>
                      Live Telemetry
                    </span>
                  </div>
                  <div
                    className="mt-5 flex h-44 items-end gap-3 border-b pb-2"
                    style={{ borderColor: theme.chipBorder }}
                  >
                    {overview.trafficSeries.map((slot) => {
                      const pct = Math.max(10, Math.round((slot.requests / maxTraffic) * 100));
                      return (
                        <div
                          key={slot.day}
                          className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                        >
                          <span
                            className="font-mono text-[10px] font-semibold tabular-nums"
                            style={{ color: theme.primaryText }}
                          >
                            {slot.requests}
                          </span>
                          <div
                            className="w-full max-w-[44px] rounded-t-lg"
                            style={{
                              height: `${pct}%`,
                              background: `linear-gradient(to top, ${theme.secondaryAccentHex}, ${theme.accentHex})`,
                            }}
                          />
                          <span className="font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                            {slot.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* 1B. AGENTS, WORKFLOWS & FAILED JOBS MONITOR */}
            {activeTab === 'ecosystem' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                    Agents, Workflows &amp; Job Queue
                  </h2>
                  <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                    Real-time oversight of autonomous NOVA Agent runs, automation pipelines, workspace
                    activity, and failed jobs.
                  </p>
                </div>

                {overview.workspaceActivity && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Accounts', val: overview.workspaceActivity.registeredAccounts },
                      { label: 'Workspace Projects', val: overview.workspaceActivity.totalProjects },
                      { label: 'Saved Workflows', val: overview.workspaceActivity.totalWorkflows },
                      { label: 'Quality Reviews', val: overview.workspaceActivity.recentEvaluations },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border p-4 backdrop-blur-md"
                        style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                      >
                        <p className="text-[11px] font-semibold" style={{ color: theme.secondaryText }}>
                          {stat.label}
                        </p>
                        <p className="mt-1 font-mono text-xl font-bold tabular-nums" style={{ color: theme.primaryText }}>
                          {stat.val}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    Autonomous Agent Executions
                  </h3>
                  {!overview.agentExecutions || overview.agentExecutions.length === 0 ? (
                    <div
                      className="rounded-2xl border p-5 text-xs backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder, color: theme.secondaryText }}
                    >
                      No agent executions recorded yet.
                    </div>
                  ) : (
                    <div
                      className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <table className="w-full text-left text-xs">
                        <thead className="border-b" style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}>
                          <tr>
                            <th className="px-4 py-3 font-semibold">Goal</th>
                            <th className="px-4 py-3 font-semibold">Owner</th>
                            <th className="px-4 py-3 font-semibold">Progress</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 text-right font-semibold">Control</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {overview.agentExecutions.map((run) => (
                            <tr key={run.id}>
                              <td className="max-w-xs truncate px-4 py-3 font-semibold" style={{ color: theme.primaryText }}>
                                {run.goal}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {run.ownerId}
                              </td>
                              <td className="px-4 py-3 font-mono tabular-nums" style={{ color: theme.primaryText }}>
                                {run.completedSteps}/{run.stepCount}
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                    run.status === 'completed'
                                      ? 'bg-emerald-950/75 text-emerald-300 border border-emerald-500/40'
                                      : run.status === 'failed' || run.status === 'cancelled'
                                        ? 'bg-rose-950/75 text-rose-300 border border-rose-500/40'
                                        : 'bg-amber-950/75 text-amber-200 border border-amber-500/40'
                                  }`}
                                >
                                  {run.status}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                {run.status !== 'completed' && run.status !== 'cancelled' ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void mutateAdmin(
                                        `/api/admin/agents/${run.id}/cancel`,
                                        'POST',
                                        undefined,
                                        `Cancelled agent run ${run.id}.`
                                      )
                                    }
                                    className="rounded-lg border border-rose-500/40 bg-rose-950/75 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-900/75"
                                  >
                                    Cancel Run
                                  </button>
                                ) : (
                                  <span className="text-[11px]" style={{ color: theme.secondaryText }}>
                                    —
                                  </span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    Automation Workflow Runs
                  </h3>
                  {!overview.workflowRuns || overview.workflowRuns.length === 0 ? (
                    <div
                      className="rounded-2xl border p-5 text-xs backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder, color: theme.secondaryText }}
                    >
                      No automation workflow runs logged yet.
                    </div>
                  ) : (
                    <div
                      className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <table className="w-full text-left text-xs">
                        <thead className="border-b" style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}>
                          <tr>
                            <th className="px-4 py-3 font-semibold">Workflow</th>
                            <th className="px-4 py-3 font-semibold">Owner</th>
                            <th className="px-4 py-3 font-semibold">Nodes Log</th>
                            <th className="px-4 py-3 font-semibold">Status</th>
                            <th className="px-4 py-3 font-semibold">Started</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {overview.workflowRuns.map((wfr) => (
                            <tr key={wfr.id}>
                              <td className="px-4 py-3 font-semibold" style={{ color: theme.primaryText }}>
                                {wfr.workflowName}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {wfr.ownerId}
                              </td>
                              <td className="px-4 py-3 font-mono tabular-nums" style={{ color: theme.primaryText }}>
                                {wfr.nodeCount}
                              </td>
                              <td className="px-4 py-3 font-semibold" style={{ color: theme.accentHex }}>
                                {wfr.status}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {new Date(wfr.startedAt).toLocaleTimeString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="space-y-2.5">
                  <h3 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    Failed Jobs Queue
                  </h3>
                  {!overview.failedJobs || overview.failedJobs.length === 0 ? (
                    <div
                      className="rounded-2xl border p-5 text-xs backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder, color: theme.secondaryText }}
                    >
                      Zero failed agent or workflow jobs recorded.
                    </div>
                  ) : (
                    <div
                      className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <table className="w-full text-left text-xs">
                        <thead className="border-b" style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}>
                          <tr>
                            <th className="px-4 py-3 font-semibold">Source</th>
                            <th className="px-4 py-3 font-semibold">Job ID</th>
                            <th className="px-4 py-3 font-semibold">Owner</th>
                            <th className="px-4 py-3 font-semibold">Error</th>
                            <th className="px-4 py-3 font-semibold">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {overview.failedJobs.map((job) => (
                            <tr key={job.id}>
                              <td className="px-4 py-3 font-semibold uppercase" style={{ color: theme.primaryText }}>
                                {job.source}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {job.targetId}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {job.ownerId}
                              </td>
                              <td className="px-4 py-3 text-rose-300">{job.error}</td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {new Date(job.timestamp).toLocaleTimeString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. USER MANAGEMENT */}
            {activeTab === 'users' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                    User Directory
                  </h2>
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Filter users..."
                    className="rounded-xl border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void mutateAdmin(
                      '/api/admin/users',
                      'POST',
                      { name: newUserName, email: newUserEmail, role: newUserRole },
                      'User added to directory.'
                    );
                    setNewUserName('');
                    setNewUserEmail('');
                  }}
                  className="grid grid-cols-1 gap-2.5 rounded-2xl border p-4 backdrop-blur-md sm:grid-cols-4"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email address"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  />
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    {overview.roles.map((r) => (
                      <option key={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold text-white"
                    style={{ background: theme.ctaStyle }}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add User</span>
                  </button>
                </form>

                <div
                  className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <table className="w-full text-left text-xs">
                    <thead className="border-b" style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}>
                      <tr>
                        <th className="px-4 py-3 font-semibold">User</th>
                        <th className="px-4 py-3 font-semibold">Role</th>
                        <th className="px-4 py-3 font-semibold">Status</th>
                        <th className="px-4 py-3 text-right font-semibold">Requests</th>
                        <th className="px-4 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-white/5">
                          <td className="px-4 py-3">
                            <p className="font-semibold" style={{ color: theme.primaryText }}>
                              {u.name}
                            </p>
                            <p className="text-[11px]" style={{ color: theme.secondaryText }}>
                              {u.email}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <select
                              aria-label={`Role for ${u.name}`}
                              value={u.role}
                              onChange={(e) =>
                                void mutateAdmin(`/api/admin/users/${u.id}`, 'PATCH', {
                                  role: e.target.value,
                                })
                              }
                              className="rounded-lg border px-2 py-1 text-xs font-medium focus:outline-none"
                              style={{
                                backgroundColor: theme.inputBg,
                                borderColor: theme.chipBorder,
                                color: theme.primaryText,
                              }}
                            >
                              {overview.roles.map((r) => (
                                <option key={r.id}>{r.name}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                void mutateAdmin(`/api/admin/users/${u.id}`, 'PATCH', {
                                  status: u.status === 'Active' ? 'Suspended' : 'Active',
                                })
                              }
                              className={`font-semibold ${
                                u.status === 'Active' ? 'text-emerald-400' : 'text-amber-300'
                              }`}
                            >
                              {u.status}
                            </button>
                          </td>
                          <td
                            className="px-4 py-3 text-right font-mono tabular-nums"
                            style={{ color: theme.primaryText }}
                          >
                            {u.requestsToday}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                void mutateAdmin(
                                  `/api/admin/users/${u.id}`,
                                  'DELETE',
                                  undefined,
                                  'User removed.'
                                )
                              }
                              aria-label={`Remove ${u.name}`}
                              className="text-slate-400 hover:text-rose-400"
                            >
                              <Trash2 className="inline h-4 w-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 3. ROLES & PERMISSIONS */}
            {activeTab === 'roles' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  Role &amp; Permission Matrix
                </h2>
                <div className="space-y-3">
                  {overview.roles.map((role) => (
                    <div
                      key={role.id}
                      className="rounded-2xl border p-5 backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3
                            className="font-display text-base font-bold"
                            style={{ color: theme.primaryText }}
                          >
                            {role.name}
                          </h3>
                          <p className="text-xs" style={{ color: theme.secondaryText }}>
                            {role.description}
                          </p>
                        </div>
                        <span
                          className="font-mono text-xs tabular-nums"
                          style={{ color: theme.secondaryText }}
                        >
                          {role.permissions.length} permissions
                        </span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {ALL_PERMISSIONS.map((perm) => {
                          const has = role.permissions.includes(perm);
                          return (
                            <button
                              key={perm}
                              type="button"
                              onClick={() =>
                                void mutateAdmin(`/api/admin/roles/${role.id}`, 'PATCH', {
                                  permission: perm,
                                })
                              }
                              className="rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors"
                              style={{
                                borderColor: has ? theme.accentHex : theme.chipBorder,
                                backgroundColor: has ? theme.chipBg : theme.inputBg,
                                color: has ? theme.primaryText : theme.secondaryText,
                              }}
                            >
                              {has ? '✓ ' : '+ '}
                              {perm}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. AI MODEL ENGINE & ROUTING CONTROL CENTER */}
            {activeTab === 'models' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                    AI Model Governance &amp; Connection Health
                  </h2>
                  <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                    Manage verified models, default selection, RPM limits, live API connection tests,
                    and per-tool fallback routing.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {overview.models.map((m) => {
                    const testResult = testResults[m.id];
                    return (
                      <div
                        key={m.id}
                        className="space-y-3 rounded-2xl border p-5 backdrop-blur-md"
                        style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <p
                                className="font-display text-base font-bold"
                                style={{ color: theme.primaryText }}
                              >
                                {m.displayName}
                              </p>
                              {m.isDefault && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold"
                                  style={{
                                    backgroundColor: theme.chipBg,
                                    borderColor: theme.chipBorder,
                                    color: theme.accentHex,
                                  }}
                                >
                                  <Star className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                                  Default
                                </span>
                              )}
                            </div>
                            <p className="font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                              {m.id} · {m.providerName}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              void mutateAdmin(`/api/admin/models/${m.id}`, 'PATCH', {
                                enabled: !m.enabled,
                              })
                            }
                            className={`rounded-lg border px-3 py-1 text-xs font-semibold ${
                              m.enabled
                                ? 'border-emerald-500/40 bg-emerald-950/75 text-emerald-300'
                                : 'border-white/15 bg-slate-900 text-slate-400'
                            }`}
                          >
                            {m.enabled ? 'Enabled' : 'Disabled'}
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                          <span
                            className={`rounded-md border px-2 py-0.5 font-semibold ${
                              m.availability === 'operational'
                                ? 'border-emerald-500/40 bg-emerald-950/70 text-emerald-300'
                                : 'border-amber-500/40 bg-amber-950/70 text-amber-200'
                            }`}
                          >
                            {m.availability}
                          </span>
                          <span
                            className="rounded-md px-2 py-0.5"
                            style={{ backgroundColor: theme.chipBg, color: theme.secondaryText }}
                          >
                            {m.capabilities.join(' · ')}
                          </span>
                        </div>

                        {m.unavailableReason && (
                          <p className="text-[11px] text-amber-300">{m.unavailableReason}</p>
                        )}

                        <div
                          className="flex items-center justify-between text-xs tabular-nums"
                          style={{ color: theme.secondaryText }}
                        >
                          <span>24h Calls: {m.requests24h}</span>
                          <span>Latency: {m.latencyMs ? `${m.latencyMs} ms` : 'Unchecked'}</span>
                        </div>

                        <div
                          className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
                          style={{ borderColor: theme.cardBorder }}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                              RPM
                            </span>
                            <input
                              type="number"
                              min={10}
                              max={1000}
                              value={m.rateLimitRpm}
                              onChange={(e) =>
                                void mutateAdmin(`/api/admin/models/${m.id}`, 'PATCH', {
                                  rateLimitRpm: Number(e.target.value),
                                })
                              }
                              className="w-20 rounded-lg border px-2 py-1 text-right font-mono text-xs focus:outline-none"
                              style={{
                                backgroundColor: theme.inputBg,
                                borderColor: theme.chipBorder,
                                color: theme.primaryText,
                              }}
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            {!m.isDefault && m.enabled && !m.requiresPaidKey && (
                              <button
                                type="button"
                                onClick={() =>
                                  void mutateAdmin(
                                    `/api/admin/models/${m.id}`,
                                    'PATCH',
                                    { isDefault: true },
                                    `${m.displayName} set as workspace default.`
                                  )
                                }
                                className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
                                style={{
                                  backgroundColor: theme.inputBg,
                                  borderColor: theme.chipBorder,
                                  color: theme.primaryText,
                                }}
                              >
                                Set Default
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={testingModelId === m.id}
                              onClick={() => void handleTestModel(m.id)}
                              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-55"
                              style={{ background: theme.ctaStyle }}
                            >
                              <Zap className="h-3 w-3" aria-hidden="true" />
                              <span>{testingModelId === m.id ? 'Testing...' : 'Test Connection'}</span>
                            </button>
                          </div>
                        </div>

                        {testResult && (
                          <p
                            className={`rounded-lg border px-2.5 py-1.5 text-[11px] ${
                              testResult.ok
                                ? 'border-emerald-500/40 bg-emerald-950/70 text-emerald-200'
                                : 'border-amber-500/40 bg-amber-950/70 text-amber-200'
                            }`}
                          >
                            {testResult.message} ({testResult.latencyMs} ms)
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Per-Tool Routing Matrix */}
                <div
                  className="rounded-2xl border p-5 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <h3 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    Per-Tool Model Routing &amp; Fallbacks
                  </h3>
                  <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                    Assign primary and fallback models per studio. Any automatic fallback is disclosed
                    in tool responses.
                  </p>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead
                        className="border-b"
                        style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}
                      >
                        <tr>
                          <th className="py-2.5 pr-4 font-semibold">Studio</th>
                          <th className="py-2.5 pr-4 font-semibold">Capability</th>
                          <th className="py-2.5 pr-4 font-semibold">Primary Model</th>
                          <th className="py-2.5 font-semibold">Fallback Model</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {overview.toolRoutes.map((route) => (
                          <tr key={route.toolId}>
                            <td className="py-2.5 pr-4 font-semibold" style={{ color: theme.primaryText }}>
                              {route.toolName}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                              {route.requiredCapability}
                            </td>
                            <td className="py-2.5 pr-4">
                              <select
                                aria-label={`Primary model for ${route.toolName}`}
                                value={route.primaryModelId}
                                onChange={(e) =>
                                  void mutateAdmin(
                                    `/api/admin/tool-routes/${route.toolId}`,
                                    'PATCH',
                                    { primaryModelId: e.target.value },
                                    `Updated primary route for ${route.toolName}.`
                                  )
                                }
                                className="rounded-lg border px-2.5 py-1 text-xs font-medium focus:outline-none"
                                style={{
                                  backgroundColor: theme.inputBg,
                                  borderColor: theme.chipBorder,
                                  color: theme.primaryText,
                                }}
                              >
                                {overview.models.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.displayName} ({m.id})
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="py-2.5">
                              <select
                                aria-label={`Fallback model for ${route.toolName}`}
                                value={route.fallbackModelId ?? ''}
                                onChange={(e) =>
                                  void mutateAdmin(
                                    `/api/admin/tool-routes/${route.toolId}`,
                                    'PATCH',
                                    { fallbackModelId: e.target.value || null },
                                    `Updated fallback route for ${route.toolName}.`
                                  )
                                }
                                className="rounded-lg border px-2.5 py-1 text-xs font-medium focus:outline-none"
                                style={{
                                  backgroundColor: theme.inputBg,
                                  borderColor: theme.chipBorder,
                                  color: theme.primaryText,
                                }}
                              >
                                <option value="">None (Fail Explicitly)</option>
                                {overview.models.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {m.displayName} ({m.id})
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 5. API PROVIDERS */}
            {activeTab === 'providers' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  API Providers
                </h2>
                <div className="space-y-3">
                  {overview.providers.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <div>
                        <p className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                          {p.name}
                        </p>
                        <p className="font-mono text-xs" style={{ color: theme.secondaryText }}>
                          {p.endpoint} · Key: {p.keyConfigured ? 'Configured in Secrets' : 'Not Set'} ·
                          Uptime {p.uptimePercent}%
                        </p>
                        {p.supportedCapabilities && p.supportedCapabilities.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {p.supportedCapabilities.map((cap) => (
                              <span
                                key={cap}
                                className="rounded-md px-2 py-0.5 font-mono text-[10px]"
                                style={{ backgroundColor: theme.chipBg, color: theme.secondaryText }}
                              >
                                {cap}
                              </span>
                            ))}
                          </div>
                        )}
                        {p.lastError && (
                          <p className="mt-1 text-xs text-amber-300">Last error: {p.lastError}</p>
                        )}
                      </div>
                      <select
                        aria-label={`Status for ${p.name}`}
                        value={p.status}
                        onChange={(e) =>
                          void mutateAdmin(`/api/admin/providers/${p.id}`, 'PATCH', {
                            status: e.target.value,
                          })
                        }
                        className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      >
                        <option>Connected</option>
                        <option>Standby</option>
                        <option>Degraded</option>
                        <option>Unconfigured</option>
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. ANALYTICS & 7. TOKENS */}
            {(activeTab === 'analytics' || activeTab === 'tokens') && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  {activeTab === 'analytics' ? 'Usage Analytics' : 'Token, Cost & Usage Monitoring'}
                </h2>

                {overview.costSummary && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      {
                        label: 'Est. 24h Spend',
                        val: `$${overview.costSummary.totalEstimatedUsd.toFixed(4)}`,
                      },
                      {
                        label: 'Input Tokens (24h)',
                        val: overview.costSummary.totalInputTokens.toLocaleString(),
                      },
                      {
                        label: 'Output Tokens (24h)',
                        val: overview.costSummary.totalOutputTokens.toLocaleString(),
                      },
                      {
                        label: 'Monthly Budget Cap',
                        val: `$${overview.costSummary.monthlyBudgetUsd}`,
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className="rounded-2xl border p-4 backdrop-blur-md"
                        style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                      >
                        <p className="text-[11px] font-semibold" style={{ color: theme.secondaryText }}>
                          {card.label}
                        </p>
                        <p
                          className="mt-1 font-mono text-xl font-bold tabular-nums"
                          style={{ color: theme.primaryText }}
                        >
                          {card.val}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className="rounded-2xl border p-5 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                    Daily Token Volume (Thousands)
                  </p>
                  <div
                    className="mt-4 flex h-44 items-end gap-3 border-b pb-2"
                    style={{ borderColor: theme.chipBorder }}
                  >
                    {overview.trafficSeries.map((s) => {
                      const maxTok = Math.max(...overview.trafficSeries.map((x) => x.tokensK), 1);
                      const h = Math.max(10, Math.round((s.tokensK / maxTok) * 100));
                      return (
                        <div
                          key={s.day}
                          className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                        >
                          <span
                            className="font-mono text-[10px] font-semibold tabular-nums"
                            style={{ color: theme.primaryText }}
                          >
                            {s.tokensK}K
                          </span>
                          <div
                            className="w-full max-w-[44px] rounded-t-lg"
                            style={{
                              height: `${h}%`,
                              background: `linear-gradient(to top, ${theme.secondaryAccentHex}, ${theme.accentHex})`,
                            }}
                          />
                          <span className="font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                            {s.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div
                  className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <table className="w-full text-left text-xs">
                    <thead
                      className="border-b"
                      style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}
                    >
                      <tr>
                        <th className="px-4 py-3 font-semibold">Model</th>
                        <th className="px-4 py-3 text-right font-semibold">24h Calls</th>
                        <th className="px-4 py-3 text-right font-semibold">Input Tok</th>
                        <th className="px-4 py-3 text-right font-semibold">Output Tok</th>
                        <th className="px-4 py-3 text-right font-semibold">Est. Cost</th>
                        <th className="px-4 py-3 text-right font-semibold">Latency</th>
                        <th className="px-4 py-3 text-right font-semibold">RPM Cap</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10" style={{ color: theme.primaryText }}>
                      {overview.models.map((m) => (
                        <tr key={m.id}>
                          <td className="px-4 py-3 font-semibold">{m.displayName}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{m.requests24h}</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {(m.inputTokens24h ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            {(m.outputTokens24h ?? 0).toLocaleString()}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">
                            ${(m.estimatedCost24hUsd ?? 0).toFixed(4)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{m.latencyMs} ms</td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums">{m.rateLimitRpm}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 8. SYSTEM HEALTH */}
            {activeTab === 'health' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  System Health &amp; Performance
                </h2>
                {overview.systemPerformance && (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: 'Server Uptime', val: `${overview.systemPerformance.uptimeSec}s` },
                      { label: 'RSS Memory', val: `${overview.systemPerformance.memoryRssMb} MB` },
                      { label: 'Avg Latency', val: `${overview.systemPerformance.avgLatencyMs} ms` },
                      { label: '24h Error Count', val: overview.systemPerformance.errorCount24h },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl border p-4 backdrop-blur-md"
                        style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                      >
                        <p className="text-[11px] font-semibold" style={{ color: theme.secondaryText }}>
                          {stat.label}
                        </p>
                        <p className="mt-1 font-mono text-xl font-bold tabular-nums" style={{ color: theme.primaryText }}>
                          {stat.val}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {[
                    {
                      name: 'Express Gateway & Vite Runtime',
                      status: 'Healthy · 99.99% SLA',
                      detail: 'Serving API and multi-theme dark client bundle on port 3000',
                    },
                    {
                      name: 'Gemini Intelligence Pipeline',
                      status: overview.providers[0]?.keyConfigured ? 'Nominal' : 'Key Required',
                      detail: `Average response ${overview.kpis.avgLatencyMs} ms`,
                    },
                    {
                      name: 'HMAC Session Verifier',
                      status: 'Active',
                      detail: 'In-memory Bearer token verification & revocation enabled',
                    },
                    {
                      name: 'RBAC Permission Middleware',
                      status: 'Enforced',
                      detail: `${overview.roles.length} roles validated per request`,
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="rounded-2xl border p-5 backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-sm font-bold" style={{ color: theme.primaryText }}>
                          {item.name}
                        </p>
                        <span className="text-xs font-semibold text-emerald-400">{item.status}</span>
                      </div>
                      <p className="mt-1.5 text-xs" style={{ color: theme.secondaryText }}>
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 9. SECURITY CENTER */}
            {activeTab === 'security' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  Security Center
                </h2>
                <div
                  className="space-y-3 rounded-2xl border p-5 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                    Active Operator Permissions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {overview.currentSession.permissions.map((perm) => (
                      <span
                        key={perm}
                        className="rounded-lg border px-2.5 py-1 font-mono text-xs"
                        style={{
                          backgroundColor: theme.chipBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      >
                        {perm}
                      </span>
                    ))}
                  </div>
                  <p className="pt-2 text-xs leading-relaxed" style={{ color: theme.secondaryText }}>
                    All AI SDK keys stay isolated on the server. Session tokens are HMAC-SHA256 signed
                    and held strictly in browser memory with server-side revocation on sign-out.
                  </p>
                </div>

                {overview.securityEvents && overview.securityEvents.length > 0 && (
                  <div
                    className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                    style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                  >
                    <table className="w-full text-left text-xs">
                      <thead
                        className="border-b"
                        style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}
                      >
                        <tr>
                          <th className="px-4 py-3 font-semibold">Time</th>
                          <th className="px-4 py-3 font-semibold">Actor</th>
                          <th className="px-4 py-3 font-semibold">Event</th>
                          <th className="px-4 py-3 font-semibold">Detail</th>
                          <th className="px-4 py-3 font-semibold">Severity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10" style={{ color: theme.primaryText }}>
                        {overview.securityEvents.map((ev) => (
                          <tr key={ev.id}>
                            <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                              {new Date(ev.timestamp).toLocaleTimeString()}
                            </td>
                            <td className="px-4 py-3 font-semibold">{ev.actor}</td>
                            <td className="px-4 py-3">{ev.category}</td>
                            <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                              {ev.detail}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${
                                  ev.severity === 'Warning'
                                    ? 'text-amber-300'
                                    : ev.severity === 'Critical'
                                      ? 'text-rose-400'
                                      : 'text-emerald-400'
                                }`}
                              >
                                {ev.severity}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* 10. AUDIT & AI ERROR LOGS */}
            {activeTab === 'audit' && (
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                      Audit Logs
                    </h2>
                    <select
                      aria-label="Filter severity"
                      value={auditSeverityFilter}
                      onChange={(e) =>
                        setAuditSeverityFilter(
                          e.target.value as 'All' | 'Info' | 'Warning' | 'Critical'
                        )
                      }
                      className="rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <option>All</option>
                      <option>Info</option>
                      <option>Warning</option>
                      <option>Critical</option>
                    </select>
                  </div>
                  <div
                    className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                    style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                  >
                    <table className="w-full text-left text-xs">
                      <thead
                        className="border-b"
                        style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}
                      >
                        <tr>
                          <th className="px-4 py-3 font-semibold">Timestamp</th>
                          <th className="px-4 py-3 font-semibold">Actor</th>
                          <th className="px-4 py-3 font-semibold">Action</th>
                          <th className="px-4 py-3 font-semibold">Target</th>
                          <th className="px-4 py-3 font-semibold">Severity</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/10">
                        {filteredAudit.map((log) => (
                          <tr key={log.id}>
                            <td
                              className="px-4 py-3 font-mono text-[11px] tabular-nums"
                              style={{ color: theme.secondaryText }}
                            >
                              {new Date(log.timestamp).toLocaleTimeString()}
                            </td>
                            <td className="px-4 py-3 font-semibold" style={{ color: theme.primaryText }}>
                              {log.actor}
                            </td>
                            <td className="px-4 py-3" style={{ color: theme.primaryText }}>
                              {log.action}
                            </td>
                            <td
                              className="px-4 py-3 font-mono text-[11px]"
                              style={{ color: theme.secondaryText }}
                            >
                              {log.target}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`font-semibold ${
                                  log.severity === 'Warning'
                                    ? 'text-amber-300'
                                    : log.severity === 'Critical'
                                      ? 'text-rose-400'
                                      : 'text-emerald-400'
                                }`}
                              >
                                {log.severity}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* AI Gateway Error & Fallback Logs */}
                <div className="space-y-3">
                  <h3 className="font-display text-lg font-bold" style={{ color: theme.primaryText }}>
                    AI Gateway Error &amp; Fallback Trail
                  </h3>
                  {overview.errorLogs.length === 0 ? (
                    <div
                      className="rounded-2xl border p-5 text-xs backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder, color: theme.secondaryText }}
                    >
                      No AI gateway execution errors recorded in this session.
                    </div>
                  ) : (
                    <div
                      className="overflow-x-auto rounded-2xl border backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <table className="w-full text-left text-xs">
                        <thead
                          className="border-b"
                          style={{ borderColor: theme.cardBorder, color: theme.secondaryText }}
                        >
                          <tr>
                            <th className="px-4 py-3 font-semibold">Time</th>
                            <th className="px-4 py-3 font-semibold">Tool</th>
                            <th className="px-4 py-3 font-semibold">Model</th>
                            <th className="px-4 py-3 font-semibold">Error</th>
                            <th className="px-4 py-3 font-semibold">Fallback</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {overview.errorLogs.map((errLog) => (
                            <tr key={errLog.id}>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {new Date(errLog.timestamp).toLocaleTimeString()}
                              </td>
                              <td className="px-4 py-3 font-semibold" style={{ color: theme.primaryText }}>
                                {errLog.toolId}
                              </td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                                {errLog.modelId}
                              </td>
                              <td className="px-4 py-3 text-rose-300">{errLog.error}</td>
                              <td className="px-4 py-3 font-mono text-[11px]" style={{ color: theme.accentHex }}>
                                {errLog.fallbackModelId ?? 'None'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 11. FEATURE CONTROLS */}
            {activeTab === 'features' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  Feature Controls
                </h2>
                <div className="space-y-3">
                  {overview.featureControls.map((f) => (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-4 rounded-2xl border p-5 backdrop-blur-md"
                      style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                    >
                      <div>
                        <p className="font-display text-sm font-bold" style={{ color: theme.primaryText }}>
                          {f.name}
                        </p>
                        <p className="mt-0.5 text-xs" style={{ color: theme.secondaryText }}>
                          {f.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void mutateAdmin(`/api/admin/features/${f.id}`, 'PATCH', {
                            enabled: !f.enabled,
                          })
                        }
                        className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                          f.enabled
                            ? 'border-emerald-500/40 bg-emerald-950/75 text-emerald-300'
                            : 'border-white/15 bg-slate-900 text-slate-400'
                        }`}
                      >
                        {f.enabled ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 12. NOTIFICATIONS */}
            {activeTab === 'notifications' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                    Notifications
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      void mutateAdmin(
                        '/api/admin/notifications/read-all',
                        'POST',
                        undefined,
                        'All notifications marked read.'
                      )
                    }
                    className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    Mark all read
                  </button>
                </div>
                <div className="space-y-2.5">
                  {overview.notifications.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-2xl border p-4 backdrop-blur-md"
                      style={{
                        backgroundColor: n.read ? theme.inputBg : theme.panelBg,
                        borderColor: n.read ? 'rgba(255,255,255,0.08)' : theme.accentHex,
                      }}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold" style={{ color: theme.accentHex }}>
                          {n.channel}
                        </span>
                        <span className="font-mono" style={{ color: theme.secondaryText }}>
                          {n.time}
                        </span>
                      </div>
                      <p className="mt-1 font-display text-sm font-bold" style={{ color: theme.primaryText }}>
                        {n.title}
                      </p>
                      <p className="mt-0.5 text-xs" style={{ color: theme.secondaryText }}>
                        {n.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 13. BILLING */}
            {activeTab === 'billing' && (
              <div className="space-y-5">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  Billing &amp; Subscriptions
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div
                    className="rounded-2xl border p-4 backdrop-blur-md"
                    style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                  >
                    <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                      Active Plan
                    </p>
                    <p className="mt-1 font-display text-lg font-bold" style={{ color: theme.primaryText }}>
                      {overview.billing.plan}
                    </p>
                  </div>
                  <div
                    className="rounded-2xl border p-4 backdrop-blur-md"
                    style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                  >
                    <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                      Current Cycle Spend
                    </p>
                    <p
                      className="mt-1 font-mono text-lg font-bold tabular-nums"
                      style={{ color: theme.primaryText }}
                    >
                      ${overview.billing.currentSpendUsd.toFixed(2)} / $
                      {overview.billing.monthlyBudgetUsd}
                    </p>
                  </div>
                  <div
                    className="rounded-2xl border p-4 backdrop-blur-md"
                    style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                  >
                    <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                      Seats Allocated
                    </p>
                    <p
                      className="mt-1 font-mono text-lg font-bold tabular-nums"
                      style={{ color: theme.primaryText }}
                    >
                      {overview.billing.seatsUsed} / {overview.billing.seatsTotal}
                    </p>
                  </div>
                </div>

                <div
                  className="rounded-2xl border p-5 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <label
                    htmlFor="billing-budget"
                    className="block text-xs font-semibold"
                    style={{ color: theme.secondaryText }}
                  >
                    Monthly Spend Cap (USD)
                  </label>
                  <div className="mt-2 flex items-center gap-3">
                    <input
                      id="billing-budget"
                      type="number"
                      min={50}
                      step={50}
                      defaultValue={overview.billing.monthlyBudgetUsd}
                      onBlur={(e) =>
                        void mutateAdmin(
                          '/api/admin/billing',
                          'PATCH',
                          { monthlyBudgetUsd: Number(e.target.value) },
                          'Monthly budget updated.'
                        )
                      }
                      className="w-36 rounded-xl border px-3 py-2 font-mono text-sm focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    />
                    <span className="text-xs" style={{ color: theme.secondaryText }}>
                      Updates automatically on blur
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 14. ADMIN SETTINGS */}
            {activeTab === 'settings' && (
              <div className="space-y-4">
                <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                  Admin Settings
                </h2>
                <div
                  className="space-y-4 rounded-2xl border p-5 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <div>
                    <label
                      htmlFor="ws-name"
                      className="block text-xs font-semibold"
                      style={{ color: theme.secondaryText }}
                    >
                      Workspace Name
                    </label>
                    <input
                      id="ws-name"
                      type="text"
                      defaultValue={overview.settings.workspaceName}
                      onBlur={(e) =>
                        void mutateAdmin(
                          '/api/admin/settings',
                          'PATCH',
                          { workspaceName: e.target.value },
                          'Workspace settings saved.'
                        )
                      }
                      className="mt-1.5 w-full rounded-xl border px-3.5 py-2 text-sm focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    />
                  </div>

                  <div
                    className="flex items-center justify-between border-t pt-4"
                    style={{ borderColor: theme.cardBorder }}
                  >
                    <div>
                      <p className="text-sm font-semibold" style={{ color: theme.primaryText }}>
                        Enforce Immutable Audit Logging
                      </p>
                      <p className="text-xs" style={{ color: theme.secondaryText }}>
                        Record all governance and model configuration edits.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void mutateAdmin(
                          '/api/admin/settings',
                          'PATCH',
                          { enforceAuditLog: !overview.settings.enforceAuditLog },
                          'Audit preference updated.'
                        )
                      }
                      className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                      style={{
                        background: overview.settings.enforceAuditLog ? theme.ctaStyle : '#334155',
                      }}
                    >
                      {overview.settings.enforceAuditLog ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <div
                    className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2"
                    style={{ borderColor: theme.cardBorder }}
                  >
                    <div>
                      <label
                        htmlFor="max-tok"
                        className="block text-xs font-semibold"
                        style={{ color: theme.secondaryText }}
                      >
                        Max Tokens Per Request
                      </label>
                      <input
                        id="max-tok"
                        type="number"
                        min={512}
                        step={512}
                        defaultValue={overview.settings.maxTokensPerRequest}
                        onBlur={(e) =>
                          void mutateAdmin(
                            '/api/admin/settings',
                            'PATCH',
                            { maxTokensPerRequest: Number(e.target.value) },
                            'Token limit saved.'
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ret-days"
                        className="block text-xs font-semibold"
                        style={{ color: theme.secondaryText }}
                      >
                        Log Retention (Days)
                      </label>
                      <input
                        id="ret-days"
                        type="number"
                        min={7}
                        defaultValue={overview.settings.retentionDays}
                        onBlur={(e) =>
                          void mutateAdmin(
                            '/api/admin/settings',
                            'PATCH',
                            { retentionDays: Number(e.target.value) },
                            'Retention window saved.'
                          )
                        }
                        className="mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-sm focus:outline-none"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 15. THEMES & 5-SECOND AUTO-CYCLE STUDIO */}
            {activeTab === 'themes' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-xl font-bold" style={{ color: theme.primaryText }}>
                      Dark Futuristic Theme Studio &amp; Auto-Cycle
                    </h2>
                    <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                      Manage all 18 dark visual identities, configure automatic 5-second rotation across the OS, or pin a signature studio theme.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={stepNextTheme}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold hover:brightness-110"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <SkipForward className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                      <span>Next Theme</span>
                    </button>
                    <button
                      type="button"
                      onClick={resetThemeDefaults}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold hover:brightness-110"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                      <span>Per-Tool Defaults</span>
                    </button>
                  </div>
                </div>

                {/* Rotation Engine Controls */}
                <div
                  className="grid grid-cols-1 gap-4 rounded-2xl border p-5 backdrop-blur-md md:grid-cols-3"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <div className="flex items-center justify-between gap-3 md:border-r md:pr-4" style={{ borderColor: theme.cardBorder }}>
                    <div>
                      <p className="text-xs font-semibold" style={{ color: theme.primaryText }}>
                        Automatic Theme Rotation
                      </p>
                      <p className="mt-0.5 text-[11px]" style={{ color: theme.secondaryText }}>
                        Active: {TOOL_THEMES[themeSettings.autoRotate ? currentAutoThemeId : (themeSettings.pinnedThemeId ?? 'milky-way')].name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateThemeSettings({
                          autoRotate: !themeSettings.autoRotate,
                          pinnedThemeId: !themeSettings.autoRotate ? null : themeSettings.pinnedThemeId,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-110"
                      style={{
                        background: themeSettings.autoRotate
                          ? theme.ctaStyle
                          : 'rgba(51, 65, 85, 0.85)',
                      }}
                    >
                      {themeSettings.autoRotate ? (
                        <>
                          <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Auto On</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Paused</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-theme-interval"
                      className="block text-xs font-semibold"
                      style={{ color: theme.secondaryText }}
                    >
                      Cycle Interval
                    </label>
                    <select
                      id="admin-theme-interval"
                      value={themeSettings.intervalMs}
                      onChange={(e) => updateThemeSettings({ intervalMs: Number(e.target.value) })}
                      className="mt-1.5 w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <option value={3000}>3 seconds (Fast)</option>
                      <option value={5000}>5 seconds (Default)</option>
                      <option value={8000}>8 seconds (Balanced)</option>
                      <option value={12000}>12 seconds (Calm)</option>
                      <option value={15000}>15 seconds (Ambient)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-theme-scope"
                      className="block text-xs font-semibold"
                      style={{ color: theme.secondaryText }}
                    >
                      Rotation Scope
                    </label>
                    <select
                      id="admin-theme-scope"
                      value={themeSettings.scope}
                      onChange={(e) =>
                        updateThemeSettings({ scope: e.target.value === 'home' ? 'home' : 'global' })
                      }
                      className="mt-1.5 w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <option value="global">Entire Application (All Studios)</option>
                      <option value="home">Command Center Hero Only</option>
                    </select>
                  </div>
                </div>

                {/* Quick Pool Presets */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                    {themeSettings.enabledThemeIds.length} of {ALL_THEME_IDS.length} themes active in rotation pool
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => updateThemeSettings({ enabledThemeIds: ALL_THEME_IDS })}
                      className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:brightness-110"
                      style={{
                        backgroundColor: theme.chipBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      Enable All 18 Themes
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateThemeSettings({
                          enabledThemeIds: ['nyegere', 'saturn', 'milky-way', 'tanzanite'],
                        })
                      }
                      className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:brightness-110"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.secondaryText,
                      }}
                    >
                      4 Photographic Only
                    </button>
                  </div>
                </div>

                {/* 18-Theme Gallery Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {ALL_THEME_IDS.map((id: ThemeId) => {
                    const t = TOOL_THEMES[id];
                    const inCycle = themeSettings.enabledThemeIds.includes(id);
                    const isPinned = !themeSettings.autoRotate && themeSettings.pinnedThemeId === id;
                    const isCurrentAuto = themeSettings.autoRotate && currentAutoThemeId === id;
                    const isActive = isPinned || isCurrentAuto;

                    return (
                      <div
                        key={t.id}
                        className="flex flex-col overflow-hidden rounded-2xl border transition-all duration-300"
                        style={{
                          background: t.panelBg,
                          borderColor: isActive ? t.accentHex : t.cardBorder,
                          boxShadow: isActive ? `0 0 0 1px ${t.accentHex}, ${t.cardShadow}` : t.cardShadow,
                        }}
                      >
                        <div className="relative h-32 w-full overflow-hidden bg-[#050812]">
                          {t.watermarkSrc ? (
                            <img
                              src={t.watermarkSrc}
                              alt={t.watermarkAlt}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover opacity-100"
                            />
                          ) : (
                            <WatermarkLayer themeId={t.id} gradientOverlay="none" />
                          )}
                        </div>

                        <div className="flex flex-1 flex-col justify-between gap-3 border-t border-white/10 p-3.5">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-display text-sm font-bold" style={{ color: t.primaryText }}>
                                {t.name}
                              </p>
                              {isActive && (
                                <span
                                  className="font-mono text-[10px] font-bold uppercase"
                                  style={{ color: t.accentHex }}
                                >
                                  {isPinned ? 'Pinned' : 'Live'}
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs" style={{ color: t.secondaryText }}>
                              {t.subtitle}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateThemeSettings({
                                  autoRotate: false,
                                  pinnedThemeId: id,
                                })
                              }
                              className="rounded-lg px-3 py-1.5 text-[11px] font-semibold text-white transition-all hover:brightness-110"
                              style={{ background: t.ctaStyle }}
                            >
                              {isPinned ? 'Active Theme' : 'Pin Theme'}
                            </button>

                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium" style={{ color: t.secondaryText }}>
                              <input
                                type="checkbox"
                                checked={inCycle}
                                onChange={() => toggleThemeInCycle(id)}
                                className="h-3.5 w-3.5 accent-cyan-400"
                              />
                              <span>In Cycle</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
