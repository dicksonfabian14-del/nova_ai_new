import { Menu, Plus, Home } from 'lucide-react';
import type { ActiveRoute } from '../types/nova';
import { getToolById } from '../data/tools';
import { ROUTE_TO_THEME } from '../styles/toolThemes';
import { useNovaTheme } from '../context/ThemeContext';

interface TopNavProps {
  activeRoute: ActiveRoute;
  onOpenMenu: () => void;
  onNavigateHome: () => void;
  onNewSession: () => void;
}

export function TopNav({
  activeRoute,
  onOpenMenu,
  onNavigateHome,
  onNewSession,
}: TopNavProps) {
  const theme = useNovaTheme(ROUTE_TO_THEME[activeRoute] ?? 'milky-way');
  const ECOSYSTEM_LABELS: Record<string, string> = {
    home: 'Command Center',
    admin: 'Admin Control Center',
    agent: 'NOVA Agent Mode',
    workspace: 'NOVA Workspace',
    automation: 'Automation Studio',
    search: 'Universal Search',
  };
  const currentLabel =
    ECOSYSTEM_LABELS[activeRoute] ?? getToolById(activeRoute as Parameters<typeof getToolById>[0]).name;

  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-xl transition-colors duration-700"
      style={{
        background: 'rgba(6, 9, 19, 0.86)',
        borderColor: theme.cardBorder,
        boxShadow: '0 10px 32px -14px rgba(0, 0, 0, 0.75)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Menu + Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open NOVA AI navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border bg-[#0E1528] transition-all duration-150 hover:bg-[#16203B]"
            style={{
              borderColor: theme.cardBorder,
              color: theme.primaryText,
            }}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onNavigateHome}
            className="group flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl p-[1.5px] shadow-sm"
              style={{ background: theme.ctaStyle }}
            >
              <span className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#080C1A]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <polygon
                    points="12,2.5 20.5,7.5 20.5,16.5 12,21.5 3.5,16.5 3.5,7.5"
                    stroke={theme.accentHex}
                    strokeWidth="1.8"
                    fill={`${theme.accentHex}2A`}
                  />
                  <circle cx="12" cy="12" r="3" stroke={theme.secondaryAccentHex} strokeWidth="1.8" />
                </svg>
              </span>
            </span>
            <span
              className="font-display text-lg font-bold tracking-tight"
              style={{ color: theme.primaryText }}
            >
              NOVA AI
            </span>
          </button>
        </div>

        {/* Zone 2: Active Studio Breadcrumb & Theme Identity */}
        <div
          className="hidden md:flex items-center gap-2.5 text-sm font-medium"
          style={{ color: theme.secondaryText }}
        >
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 transition-opacity hover:opacity-100 opacity-85 whitespace-nowrap"
          >
            <Home className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
            <span>OS Home</span>
          </button>
          <span aria-hidden="true" className="opacity-35">
            /
          </span>
          <span className="font-semibold whitespace-nowrap" style={{ color: theme.primaryText }}>
            {currentLabel}
          </span>
          <span aria-hidden="true" className="opacity-35">
            ·
          </span>
          <span className="text-xs whitespace-nowrap" style={{ color: theme.accentHex }}>
            {theme.name}
          </span>
        </div>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onNewSession}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:brightness-110 whitespace-nowrap shrink-0"
            style={{ background: theme.ctaStyle }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Session</span>
          </button>
        </div>
      </div>
    </header>
  );
}
