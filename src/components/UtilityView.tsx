import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CreditCard,
  HelpCircle,
  Keyboard,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  SkipForward,
} from 'lucide-react';
import { ALL_THEME_IDS, TOOL_THEMES } from '../styles/toolThemes';
import { useNovaTheme, useThemeControl } from '../context/ThemeContext';
import { NOVA_CATEGORIES } from '../data/categories';
import { isAdminEmail, type ActiveRoute, type ModelRegistryEntry, type RoleModelPreferences, type ThemeId, type UtilityRoute, type WorkspaceUser } from '../types/nova';
import { WatermarkLayer } from './WatermarkLayer';
import { ThemeMotif } from './ThemeMotif';
import { ModelSelector } from './ModelSelector';
import type { AdminTab } from './admin/AdminDashboard';

interface UtilityViewProps {
  route: UtilityRoute;
  workspaceUser: WorkspaceUser | null;
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  preferences: RoleModelPreferences;
  onUpdatePreferences: (prefs: RoleModelPreferences) => void;
  useMemory: boolean;
  onToggleMemory: () => void;
  memoryCount: number;
  onNavigate: (route: ActiveRoute, adminTab?: AdminTab) => void;
}

export function UtilityView({
  route,
  workspaceUser,
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  useMemory,
  onToggleMemory,
  memoryCount,
  onNavigate,
}: UtilityViewProps) {
  const theme = useNovaTheme(route === 'billing' ? 'solar-corona' : route === 'help' ? 'saturn' : 'milky-way');
  const {
    settings: themeSettings,
    currentAutoThemeId,
    updateSettings: updateThemeSettings,
    resetDefaults: resetThemeDefaults,
    stepNextTheme,
  } = useThemeControl();
  const isAdmin = isAdminEmail(workspaceUser?.email);

  const meta: Record<UtilityRoute, { title: string; subtitle: string; icon: typeof Settings }> = {
    settings: {
      title: 'Settings',
      subtitle: 'Configure visual themes, automatic rotation, AI memory injection, and model routing preferences.',
      icon: Settings,
    },
    billing: {
      title: 'Subscription & Billing',
      subtitle: 'View workspace account tier, registered AI model capacity, and billing governance.',
      icon: CreditCard,
    },
    help: {
      title: 'Help & Support',
      subtitle: 'Quick guide to the 8 NOVA AI OS categories, keyboard shortcuts, and studio capabilities.',
      icon: HelpCircle,
    },
  };

  const current = meta[route];
  const HeaderIcon = current.icon;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <section
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 backdrop-blur-xl"
        style={{
          background: theme.surfaceBackground,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <WatermarkLayer themeId={theme.id} />
        <ThemeMotif theme={theme} />

        <div className="relative z-10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0C1326]/90 px-3.5 py-2 text-xs font-semibold text-[#F1F5FF] transition-colors hover:border-white/30"
            >
              <ArrowLeft className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>Command Center</span>
            </button>

            <div className="flex flex-wrap gap-2">
              {(['settings', 'billing', 'help'] as UtilityRoute[]).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => onNavigate(u)}
                  className="rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all"
                  style={{
                    borderColor: route === u ? theme.accentHex : 'rgba(255,255,255,0.12)',
                    backgroundColor: route === u ? theme.chipBg : 'rgba(8,12,24,0.7)',
                    color: route === u ? theme.primaryText : theme.secondaryText,
                  }}
                >
                  {meta[u].title}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-4 border-t border-white/10 pt-5">
            <span
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
              style={{
                backgroundColor: theme.chipBg,
                borderColor: theme.chipBorder,
                color: theme.accentHex,
              }}
            >
              <HeaderIcon className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p
                className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold" style={{ color: theme.primaryText }}>
                {current.title}
              </h1>
              <p className="mt-1 text-sm" style={{ color: theme.secondaryText }}>
                {current.subtitle}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SETTINGS */}
      {route === 'settings' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div
              className="rounded-2xl border p-5 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <div className="flex items-center gap-2.5">
                <Brain className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
                <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                  AI Memory &amp; Context
                </h2>
              </div>
              <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                Include {memoryCount} saved preference and project rules automatically in Chat sessions.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onToggleMemory}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ background: useMemory ? theme.ctaStyle : '#334155' }}
                >
                  {useMemory ? 'AI Memory Enabled' : 'AI Memory Disabled'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('memory')}
                  className="rounded-xl border border-white/15 bg-[#080D1B] px-4 py-2 text-xs font-semibold text-[#F1F5FF]"
                >
                  Manage AI Memory
                </button>
              </div>
            </div>

            <div
              className="rounded-2xl border p-5 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                Default Model Routing
              </h2>
              <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                Select Auto Intelligence Router or lock a preferred registered model.
              </p>
              <div className="mt-4">
                <ModelSelector
                  models={models}
                  selectedModelId={selectedModelId}
                  onSelectModel={onSelectModel}
                  preferences={preferences}
                  onUpdatePreferences={onUpdatePreferences}
                  accentHex={theme.accentHex}
                />
              </div>
            </div>
          </div>

          {/* Theme Studio Controls */}
          <div
            className="rounded-2xl border p-5 backdrop-blur-md space-y-4"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Palette className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    Theme &amp; Auto-Cycle Preferences
                  </h2>
                  <p className="text-xs" style={{ color: theme.secondaryText }}>
                    Active: {TOOL_THEMES[themeSettings.autoRotate ? currentAutoThemeId : (themeSettings.pinnedThemeId ?? 'milky-way')].name}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateThemeSettings({
                      autoRotate: !themeSettings.autoRotate,
                      pinnedThemeId: !themeSettings.autoRotate ? null : themeSettings.pinnedThemeId,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                  style={{ background: themeSettings.autoRotate ? theme.ctaStyle : '#334155' }}
                >
                  {themeSettings.autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{themeSettings.autoRotate ? 'Auto-Cycle On' : 'Paused'}</span>
                </button>
                <button
                  type="button"
                  onClick={stepNextTheme}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs font-semibold text-[#F1F5FF]"
                >
                  <SkipForward className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />
                  <span>Next</span>
                </button>
                <button
                  type="button"
                  onClick={resetThemeDefaults}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#080D1B] px-3 py-2 text-xs font-semibold text-[#F1F5FF]"
                >
                  <RotateCcw className="h-3.5 w-3.5" style={{ color: theme.accentHex }} />
                  <span>Per-Tool Defaults</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {ALL_THEME_IDS.map((id: ThemeId) => {
                const t = TOOL_THEMES[id];
                const isPinned = !themeSettings.autoRotate && themeSettings.pinnedThemeId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateThemeSettings({ autoRotate: false, pinnedThemeId: id })}
                    className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all"
                    style={{
                      borderColor: isPinned ? t.accentHex : 'rgba(255,255,255,0.12)',
                      backgroundColor: isPinned ? t.chipBg : '#080D1B',
                      color: isPinned ? t.primaryText : theme.secondaryText,
                    }}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>

          {isAdmin && (
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 text-amber-400" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    Workspace Governance Settings
                  </h2>
                  <p className="text-xs" style={{ color: theme.secondaryText }}>
                    Configure workspace name, token caps, audit logging, and log retention in Admin Settings.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('admin', 'settings')}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                style={{ background: theme.ctaStyle }}
              >
                <span>Open Admin Settings</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUBSCRIPTION & BILLING */}
      {route === 'billing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div
              className="rounded-2xl border p-5 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                Workspace Account
              </p>
              <p className="mt-1 font-display text-lg font-bold" style={{ color: theme.primaryText }}>
                {workspaceUser?.name ?? 'Authenticated User'}
              </p>
              <p className="mt-0.5 text-xs" style={{ color: theme.secondaryText }}>
                {workspaceUser?.email}
              </p>
            </div>

            <div
              className="rounded-2xl border p-5 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                Active AI Models Enabled
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums" style={{ color: theme.primaryText }}>
                {models.filter((m) => m.enabled).length} / {models.length}
              </p>
            </div>

            <div
              className="rounded-2xl border p-5 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                Default Intelligence Route
              </p>
              <p className="mt-1 font-display text-lg font-bold" style={{ color: theme.accentHex }}>
                {preferences.routingMode === 'auto' ? 'Auto Intelligence Router' : selectedModelId}
              </p>
            </div>
          </div>

          <div
            className="rounded-2xl border p-5 backdrop-blur-md"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
              Model Quotas &amp; Availability
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {models.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-white/10 bg-[#070B16]/85 p-3.5"
                >
                  <p className="font-display text-sm font-bold" style={{ color: theme.primaryText }}>
                    {m.displayName}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                    {m.rateLimitRpm} RPM · {(m.contextLimitTokens / 1000).toLocaleString()}K context
                  </p>
                  <p
                    className={`mt-1.5 text-xs font-semibold ${
                      m.enabled && m.availability === 'operational' ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {m.unavailableReason || (m.enabled ? 'Included & Operational' : 'Disabled by Admin')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {isAdmin && (
            <div
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <div>
                <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                  Admin Billing &amp; Monthly Spend Cap
                </h2>
                <p className="text-xs" style={{ color: theme.secondaryText }}>
                  Adjust monthly budget caps, inspect token costs, and review seat allocations.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('admin', 'tokens')}
                  className="rounded-xl border border-white/15 bg-[#080D1B] px-4 py-2 text-xs font-semibold text-[#F1F5FF]"
                >
                  Token &amp; Cost Monitor
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin', 'billing')}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ background: theme.ctaStyle }}
                >
                  <span>Open Admin Billing</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* HELP & SUPPORT */}
      {route === 'help' && (
        <div className="space-y-6">
          <div
            className="rounded-2xl border p-5 backdrop-blur-md"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <div className="flex items-center gap-2.5">
              <Keyboard className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
              <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                Quick Shortcuts &amp; Navigation Tips
              </h2>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
              <div className="rounded-xl border border-white/10 bg-[#070B16]/85 p-3.5">
                <p className="font-mono font-bold" style={{ color: theme.accentHex }}>
                  Ctrl / Cmd + Enter
                </p>
                <p className="mt-1" style={{ color: theme.secondaryText }}>
                  Launch prompts directly from the Command Center composer or AI Chat.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070B16]/85 p-3.5">
                <p className="font-mono font-bold" style={{ color: theme.accentHex }}>
                  Esc
                </p>
                <p className="mt-1" style={{ color: theme.secondaryText }}>
                  Close the navigation drawer at any time.
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#070B16]/85 p-3.5">
                <p className="font-mono font-bold" style={{ color: theme.accentHex }}>
                  Quality Evaluator
                </p>
                <p className="mt-1" style={{ color: theme.secondaryText }}>
                  Available inside AI Chat, Deep Research, Code Studio, Document Studio, and Agent Mode.
                </p>
              </div>
            </div>
          </div>

          <div
            className="rounded-2xl border p-5 backdrop-blur-md"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
              NOVA AI OS — 8 Category Architecture
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {NOVA_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate(cat.route)}
                  className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#070B16]/85 p-4 text-left transition-all hover:border-white/30"
                >
                  <div>
                    <p className="font-mono text-[10px] font-bold" style={{ color: theme.accentHex }}>
                      {cat.number}
                    </p>
                    <p className="mt-0.5 font-display text-sm font-bold" style={{ color: theme.primaryText }}>
                      {cat.name}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                      {cat.tools
                        .filter((t) => !t.requiresAdmin || isAdmin)
                        .map((t) => t.name)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: theme.accentHex }}>
                    <span>Open category</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
