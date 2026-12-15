import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Search,
  ShieldCheck,
  LogOut,
  KeyRound,
  Brain,
  CheckCircle2,
  Plug,
} from 'lucide-react';
import { NOVA_CATEGORIES, type CategoryToolItem, type NovaCategoryDefinition } from '../data/categories';
import { TOOL_THEMES } from '../styles/toolThemes';
import { useNovaTheme } from '../context/ThemeContext';
import { isAdminEmail, type ActiveRoute, type ModelRegistryEntry, type RoleModelPreferences, type WorkspaceUser } from '../types/nova';
import { WatermarkLayer } from './WatermarkLayer';
import { ThemeMotif } from './ThemeMotif';
import { ModelSelector } from './ModelSelector';
import { CATEGORY_ICONS, CATEGORY_TOOL_ICONS } from './CategoryIcon';
import type { AdminTab } from './admin/AdminDashboard';

interface CategoryViewProps {
  category: NovaCategoryDefinition;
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
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export function CategoryView({
  category,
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
  onOpenAuth,
  onSignOut,
}: CategoryViewProps) {
  const theme = useNovaTheme(category.themeId);
  const [filterQuery, setFilterQuery] = useState('');
  const isAdmin = isAdminEmail(workspaceUser?.email);
  const CatIcon = CATEGORY_ICONS[category.id];

  const visibleTools = category.tools.filter((t) => {
    if (t.requiresAdmin && !isAdmin) return false;
    const q = filterQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.shortDesc.toLowerCase().includes(q) ||
      t.keywords.some((kw) => kw.includes(q))
    );
  });

  const handleLaunchTool = (tool: CategoryToolItem) => {
    if (tool.actionKind === 'auth-modal') {
      onOpenAuth();
      return;
    }
    if (tool.actionKind === 'toggle-memory' && tool.route) {
      onNavigate(tool.route);
      return;
    }
    if (tool.route) {
      onNavigate(tool.route, tool.adminTab as AdminTab | undefined);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Category Header Stage */}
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

        <div className="relative z-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0C1326]/90 px-3.5 py-2 text-xs font-semibold text-[#F1F5FF] transition-colors hover:border-white/30"
            >
              <ArrowLeft className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>Command Center</span>
            </button>

            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: theme.secondaryText }}
                aria-hidden="true"
              />
              <input
                type="search"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder={`Filter ${category.shortName} tools...`}
                className="w-full rounded-xl border py-2 pl-9 pr-3 text-xs focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4 border-t border-white/10 pt-5">
            <div className="flex items-start gap-4">
              <span
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
                style={{
                  backgroundColor: theme.chipBg,
                  borderColor: theme.chipBorder,
                  color: theme.accentHex,
                }}
              >
                <CatIcon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p
                  className="font-mono text-[11px] font-bold uppercase tracking-[0.2em]"
                  style={{ color: theme.accentHex }}
                >
                  {category.number} · {theme.name}
                </p>
                <h1
                  className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight"
                  style={{ color: theme.primaryText }}
                >
                  {category.name}
                </h1>
                <p
                  className="mt-1.5 max-w-[65ch] text-sm leading-relaxed"
                  style={{ color: theme.secondaryText }}
                >
                  {category.shortDesc}
                </p>
              </div>
            </div>

            <span
              className="rounded-xl border px-3 py-1.5 font-mono text-xs tabular-nums"
              style={{
                backgroundColor: theme.chipBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              {visibleTools.length} Available {visibleTools.length === 1 ? 'Module' : 'Modules'}
            </span>
          </div>

          {/* Horizontal Category Switcher across the 8 Main Categories */}
          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-4">
            {NOVA_CATEGORIES.map((cat) => {
              const active = cat.id === category.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setFilterQuery('');
                    onNavigate(cat.route);
                  }}
                  className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all"
                  style={{
                    borderColor: active ? theme.accentHex : 'rgba(255,255,255,0.12)',
                    backgroundColor: active ? theme.chipBg : 'rgba(8,12,24,0.65)',
                    color: active ? theme.primaryText : theme.secondaryText,
                  }}
                >
                  <span className="font-mono mr-1.5 opacity-75">{cat.number}</span>
                  <span>{cat.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Real Category-Specific Controls for Security & Connect */}
      {category.id === 'security' && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div
            className="rounded-2xl border p-5 backdrop-blur-md"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border"
                  style={{ backgroundColor: theme.chipBg, borderColor: theme.chipBorder, color: theme.accentHex }}
                >
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    Active Workspace Session
                  </h2>
                  <p className="text-xs" style={{ color: theme.secondaryText }}>
                    {workspaceUser
                      ? `Signed in as ${workspaceUser.name} (${workspaceUser.email})`
                      : 'Not authenticated'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Protected</span>
              </span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
                style={{ background: theme.ctaStyle }}
              >
                Manage / Switch Account
              </button>
              {workspaceUser && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#080D1B] px-4 py-2 text-xs font-semibold text-[#F1F5FF] hover:bg-rose-950/60"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>

          <div
            className="rounded-2xl border p-5 backdrop-blur-md"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border"
                  style={{ backgroundColor: theme.chipBg, borderColor: theme.chipBorder, color: theme.accentHex }}
                >
                  <Brain className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    AI Memory Context Privacy
                  </h2>
                  <p className="text-xs" style={{ color: theme.secondaryText }}>
                    Control whether {memoryCount} stored memory rules are injected into AI Chat sessions.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleMemory}
                className="rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  borderColor: useMemory ? theme.accentHex : 'rgba(255,255,255,0.18)',
                  backgroundColor: useMemory ? theme.chipBg : 'rgba(255,255,255,0.05)',
                  color: useMemory ? theme.primaryText : theme.secondaryText,
                }}
              >
                {useMemory ? 'Memory On' : 'Memory Off'}
              </button>
            </div>
            <div className="mt-4">
              <button
                type="button"
                onClick={() => onNavigate('memory')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline"
                style={{ color: theme.accentHex }}
              >
                <span>Inspect &amp; edit stored memory entries</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {category.id === 'connect' && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div
            className="rounded-2xl border p-5 backdrop-blur-md lg:col-span-5"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <div className="flex items-center gap-3">
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border"
                style={{ backgroundColor: theme.chipBg, borderColor: theme.chipBorder, color: theme.accentHex }}
              >
                <Plug className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                  Model Routing &amp; API Registry
                </h2>
                <p className="text-xs" style={{ color: theme.secondaryText }}>
                  Configure automatic role-based or manual model routing across all studios.
                </p>
              </div>
            </div>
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

          <div
            className="rounded-2xl border p-5 backdrop-blur-md lg:col-span-7"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
              Connected AI Models ({models.length})
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {models.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070B16]/85 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold" style={{ color: theme.primaryText }}>
                      {m.displayName}
                    </p>
                    <p className="truncate font-mono text-[10px]" style={{ color: theme.secondaryText }}>
                      {m.providerName} · {m.rateLimitRpm} RPM
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-semibold ${
                      m.enabled && m.availability === 'operational' ? 'text-emerald-400' : 'text-amber-300'
                    }`}
                  >
                    {m.enabled && m.availability === 'operational' ? 'Operational' : m.availability}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tools Grid inside this Category */}
      <section>
        {visibleTools.length === 0 ? (
          <div
            className="rounded-2xl border p-8 text-center backdrop-blur-md"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <p className="text-sm font-semibold" style={{ color: theme.primaryText }}>
              No tools match "{filterQuery}" in {category.name}
            </p>
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="mt-3 rounded-xl px-4 py-2 text-xs font-semibold text-white"
              style={{ background: theme.ctaStyle }}
            >
              Clear Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleTools.map((tool) => {
              const ToolIcon = CATEGORY_TOOL_ICONS[tool.icon];
              const tTheme = TOOL_THEMES[tool.themeId];
              const canLaunch =
                Boolean(tool.route) || tool.actionKind === 'auth-modal' || tool.actionKind === 'toggle-memory';

              return (
                <div
                  key={tool.id}
                  className="group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5"
                  style={{
                    background: tTheme.surfaceBackground,
                    border: `1px solid ${tTheme.cardBorder}`,
                    boxShadow: tTheme.cardShadow,
                  }}
                >
                  <WatermarkLayer themeId={tool.themeId} />

                  <div className="relative z-10 flex items-start justify-between gap-3">
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#080D1B]"
                      style={{ color: tTheme.accentHex }}
                    >
                      <ToolIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {tool.requiresAdmin && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        <span>Admin</span>
                      </span>
                    )}
                  </div>

                  <div className="relative z-10 mt-4 flex-1">
                    <h2 className="font-display text-base font-bold" style={{ color: tTheme.primaryText }}>
                      {tool.name}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: tTheme.secondaryText }}>
                      {tool.shortDesc}
                    </p>
                  </div>

                  <div className="relative z-10 mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    {canLaunch ? (
                      <button
                        type="button"
                        onClick={() => handleLaunchTool(tool)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:brightness-110"
                        style={{ background: tTheme.ctaStyle }}
                      >
                        <span>Open {tool.name}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="text-xs font-semibold" style={{ color: tTheme.accentHex }}>
                        Configured above
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
