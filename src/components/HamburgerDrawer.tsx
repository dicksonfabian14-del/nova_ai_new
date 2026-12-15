import { useEffect } from 'react';
import {
  X,
  Home,
  MessageSquare,
  Image as ImageIcon,
  FileText,
  Code2,
  Globe,
  Mic,
  Languages,
  PenTool,
  ListChecks,
  BarChart3,
  FolderSearch,
  Brain,
  ShieldCheck,
  ChevronRight,
  Bot,
  FolderKanban,
  Workflow,
  Search,
} from 'lucide-react';
import { AI_TOOLS } from '../data/tools';
import { ROUTE_TO_THEME, TOOL_THEMES } from '../styles/toolThemes';
import { isAdminEmail } from '../types/nova';
import type { ActiveRoute, EcosystemRoute, ThemeId, ToolId, WorkspaceUser } from '../types/nova';

interface HamburgerDrawerProps {
  open: boolean;
  activeRoute: ActiveRoute;
  onClose: () => void;
  onSelectRoute: (route: ActiveRoute) => void;
  workspaceUser: WorkspaceUser | null;
}

export const TOOL_ICONS: Record<ToolId, typeof MessageSquare> = {
  chat: MessageSquare,
  image: ImageIcon,
  document: FileText,
  code: Code2,
  research: Globe,
  voice: Mic,
  translation: Languages,
  writing: PenTool,
  summarizer: ListChecks,
  data: BarChart3,
  file: FolderSearch,
  memory: Brain,
};

export function HamburgerDrawer({
  open,
  activeRoute,
  onClose,
  onSelectRoute,
  workspaceUser,
}: HamburgerDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const choose = (route: ActiveRoute) => {
    onSelectRoute(route);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="NOVA AI System Menu"
    >
      <button
        type="button"
        aria-label="Close navigation menu"
        onClick={onClose}
        className="fixed inset-0 bg-black/65 backdrop-blur-xs transition-opacity"
      />

      <aside className="relative z-10 flex h-full w-full max-w-[340px] flex-col border-r border-white/12 bg-gradient-to-b from-[#070B16]/98 via-[#0A1022]/98 to-[#0D152C]/98 backdrop-blur-2xl shadow-[16px_0_48px_-12px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="font-display text-base font-bold text-[#F3F7FF]">NOVA AI OS</p>
            <p className="text-xs text-[#9CB0D4]">Studios &amp; Model Control</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#10182E] text-[#F3F7FF] hover:border-[#22D3EE]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          <div>
            <button
              type="button"
              onClick={() => choose('home')}
              className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all ${
                activeRoute === 'home'
                  ? 'bg-[#22D3EE]/15 text-[#F3F7FF] border border-[#22D3EE]/45'
                  : 'text-[#E2ECFF] hover:bg-white/6 border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Home className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                <span>Command Center</span>
              </span>
              <ChevronRight className="h-4 w-4 text-[#9CB0D4]" aria-hidden="true" />
            </button>
          </div>

          <div>
            <p className="px-2 text-xs font-semibold text-[#9CB0D4]">Intelligence Ecosystem</p>
            <div className="mt-2 grid grid-cols-1 gap-1">
              {(
                [
                  {
                    id: 'agent',
                    name: 'NOVA Agent Mode',
                    desc: 'Autonomous multi-step task planner',
                    themeId: ROUTE_TO_THEME.agent,
                    icon: Bot,
                  },
                  {
                    id: 'workspace',
                    name: 'NOVA Workspace',
                    desc: 'Projects, files, notes & tasks',
                    themeId: ROUTE_TO_THEME.workspace,
                    icon: FolderKanban,
                  },
                  {
                    id: 'automation',
                    name: 'Automation Studio',
                    desc: 'Visual node workflow builder',
                    themeId: ROUTE_TO_THEME.automation,
                    icon: Workflow,
                  },
                  {
                    id: 'search',
                    name: 'Universal Search',
                    desc: 'Cross-workspace instant index',
                    themeId: ROUTE_TO_THEME.search,
                    icon: Search,
                  },
                ] as {
                  id: EcosystemRoute;
                  name: string;
                  desc: string;
                  themeId: ThemeId;
                  icon: typeof Bot;
                }[]
              ).map((eco) => {
                const EcoIcon = eco.icon;
                const ecoTheme = TOOL_THEMES[eco.themeId];
                const active = activeRoute === eco.id;
                return (
                  <button
                    key={eco.id}
                    type="button"
                    onClick={() => choose(eco.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                      active
                        ? 'bg-[#121A32] text-[#F3F7FF]'
                        : 'text-[#E2ECFF]/85 hover:bg-white/6 border border-transparent'
                    }`}
                    style={active ? { border: `1px solid ${ecoTheme.cardBorder}` } : undefined}
                  >
                    <span
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: ecoTheme.chipBg,
                        color: ecoTheme.accentHex,
                      }}
                    >
                      <EcoIcon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-tight truncate">{eco.name}</p>
                      <p className="text-[11px] text-[#9CB0D4] truncate">{eco.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="px-2 text-xs font-semibold text-[#9CB0D4]">AI Studios (12)</p>
            <div className="mt-2 grid grid-cols-1 gap-1">
              {AI_TOOLS.map((tool) => {
                const Icon = TOOL_ICONS[tool.id];
                const toolTheme = TOOL_THEMES[tool.themeId];
                const active = activeRoute === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => choose(tool.id)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                      active
                        ? 'bg-[#121A32] text-[#F3F7FF]'
                        : 'text-[#E2ECFF]/85 hover:bg-white/6 border border-transparent'
                    }`}
                    style={active ? { border: `1px solid ${toolTheme.cardBorder}` } : undefined}
                  >
                    <span
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: toolTheme.chipBg,
                        color: toolTheme.accentHex,
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-tight truncate">{tool.name}</p>
                      <p className="text-[11px] text-[#9CB0D4] truncate">{tool.shortDesc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {isAdminEmail(workspaceUser?.email) && (
            <div className="border-t border-white/10 pt-4">
              <p className="px-2 text-xs font-semibold text-[#9CB0D4]">Administration</p>
              <button
                type="button"
                onClick={() => choose('admin')}
                className={`mt-2 flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all ${
                  activeRoute === 'admin'
                    ? 'border-[#FB923C]/55 bg-[#1B140C] text-[#FFF8EB]'
                    : 'border-white/12 bg-[#0F162B] text-[#E2ECFF] hover:border-[#FB923C]/45'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FB923C]/15 text-[#FB923C]">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">Admin Dashboard</span>
                    <span className="block text-[11px] text-[#9CB0D4]">
                      AI Model Control &amp; RBAC
                    </span>
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-[#9CB0D4]" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
