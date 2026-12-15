import { useEffect, useState } from 'react';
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
  ChevronDown,
  Search,
  Settings,
  CreditCard,
  HelpCircle,
  ArrowUpRight,
} from 'lucide-react';
import { NOVA_CATEGORIES, UTILITY_ITEMS, type CategoryToolItem } from '../data/categories';
import { TOOL_THEMES } from '../styles/toolThemes';
import { isAdminEmail, type ActiveRoute, type CategoryId, type ToolId, type UtilityRoute, type WorkspaceUser } from '../types/nova';
import { CATEGORY_ICONS, CATEGORY_TOOL_ICONS } from './CategoryIcon';
import type { AdminTab } from './admin/AdminDashboard';

interface HamburgerDrawerProps {
  open: boolean;
  activeRoute: ActiveRoute;
  onClose: () => void;
  onSelectRoute: (route: ActiveRoute, adminTab?: AdminTab) => void;
  onOpenAuth: () => void;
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

const UTILITY_ICONS: Record<UtilityRoute, typeof Settings> = {
  settings: Settings,
  billing: CreditCard,
  help: HelpCircle,
};

export function HamburgerDrawer({
  open,
  activeRoute,
  onClose,
  onSelectRoute,
  onOpenAuth,
  workspaceUser,
}: HamburgerDrawerProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<CategoryId, boolean>>({
    intelligence: true,
    agents: false,
    'workspace-hub': false,
    creative: false,
    developer: false,
    'automation-hub': false,
    security: false,
    connect: false,
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const activeCat = NOVA_CATEGORIES.find(
      (cat) => cat.route === activeRoute || cat.tools.some((t) => t.route === activeRoute)
    );
    if (activeCat) {
      setExpandedCategories((prev) => ({ ...prev, [activeCat.id]: true }));
    }
  }, [activeRoute]);

  if (!open) return null;

  const isAdmin = isAdminEmail(workspaceUser?.email);
  const query = searchQuery.trim().toLowerCase();

  const chooseRoute = (route: ActiveRoute, adminTab?: AdminTab) => {
    onSelectRoute(route, adminTab);
    onClose();
  };

  const handleToolClick = (tool: CategoryToolItem, fallbackCategoryRoute: ActiveRoute) => {
    if (tool.actionKind === 'auth-modal') {
      onClose();
      onOpenAuth();
      return;
    }
    if (tool.actionKind === 'model-router') {
      chooseRoute(fallbackCategoryRoute);
      return;
    }
    if (tool.route) {
      chooseRoute(tool.route, tool.adminTab as AdminTab | undefined);
    }
  };

  const toggleCategory = (id: CategoryId) => {
    setExpandedCategories((prev) => ({ ...prev, [id]: !prev[id] }));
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

      <aside className="relative z-10 flex h-full w-full max-w-[356px] flex-col border-r border-white/12 bg-gradient-to-b from-[#070B16]/98 via-[#0A1022]/98 to-[#0D152C]/98 backdrop-blur-2xl shadow-[16px_0_48px_-12px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div>
            <p className="font-display text-base font-bold text-[#F3F7FF]">NOVA AI OS</p>
            <p className="text-xs text-[#9CB0D4]">8 Core Intelligence Categories</p>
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

        {/* Search tools input */}
        <div className="border-b border-white/10 px-4 py-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CB0D4]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tools across all 8 categories..."
              aria-label="Search NOVA AI tools"
              className="w-full rounded-xl border border-white/15 bg-[#080D1B] py-2 pl-9 pr-3 text-xs text-[#F3F7FF] placeholder:text-[#9CB0D4]/65 focus:border-[#22D3EE] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Command Center */}
          <div>
            <button
              type="button"
              onClick={() => chooseRoute('home')}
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

          {/* 8 Main Categories with Collapsible Submenus */}
          <div>
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#9CB0D4]">
              Categories (8)
            </p>
            <div className="mt-2 space-y-1.5">
              {NOVA_CATEGORIES.map((category) => {
                const CatIcon = CATEGORY_ICONS[category.id];
                const catTheme = TOOL_THEMES[category.themeId];
                const visibleTools = category.tools.filter((t) => {
                  if (t.requiresAdmin && !isAdmin) return false;
                  if (!query) return true;
                  return (
                    t.name.toLowerCase().includes(query) ||
                    t.shortDesc.toLowerCase().includes(query) ||
                    t.keywords.some((kw) => kw.includes(query)) ||
                    category.name.toLowerCase().includes(query)
                  );
                });

                if (query && visibleTools.length === 0) return null;

                const isExpanded = query ? true : expandedCategories[category.id];
                const isCategoryActive =
                  activeRoute === category.route ||
                  visibleTools.some((t) => t.route && t.route === activeRoute);

                return (
                  <div
                    key={category.id}
                    className="overflow-hidden rounded-xl border transition-colors"
                    style={{
                      borderColor: isCategoryActive ? catTheme.cardBorder : 'rgba(255,255,255,0.08)',
                      backgroundColor: isCategoryActive ? 'rgba(14, 21, 42, 0.72)' : 'rgba(10, 15, 30, 0.45)',
                    }}
                  >
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => toggleCategory(category.id)}
                        aria-expanded={isExpanded}
                        className="flex flex-1 items-center gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-white/5 min-w-0"
                      >
                        <span
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: catTheme.chipBg,
                            color: catTheme.accentHex,
                          }}
                        >
                          <CatIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold tracking-wide text-[#F3F7FF]">
                            <span className="font-mono mr-1.5 opacity-75" style={{ color: catTheme.accentHex }}>
                              {category.number}
                            </span>
                            {category.shortName}
                          </p>
                        </div>
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9CB0D4]" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#9CB0D4]" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => chooseRoute(category.route)}
                        title={`Open ${category.name} page`}
                        aria-label={`Open ${category.name} page`}
                        className="mr-1.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#9CB0D4] transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-white/8 bg-[#070B16]/60 px-2 py-2 space-y-1">
                        {visibleTools.map((tool) => {
                          const ToolIcon = CATEGORY_TOOL_ICONS[tool.icon];
                          const toolTheme = TOOL_THEMES[tool.themeId];
                          const toolActive = Boolean(tool.route && activeRoute === tool.route && tool.route !== 'admin');
                          return (
                            <button
                              key={tool.id}
                              type="button"
                              onClick={() => handleToolClick(tool, category.route)}
                              className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-all ${
                                toolActive
                                  ? 'bg-[#121A32] text-[#F3F7FF]'
                                  : 'text-[#E2ECFF]/85 hover:bg-white/6 border border-transparent'
                              }`}
                              style={toolActive ? { border: `1px solid ${toolTheme.cardBorder}` } : undefined}
                            >
                              <span
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
                                style={{
                                  backgroundColor: toolTheme.chipBg,
                                  color: toolTheme.accentHex,
                                }}
                              >
                                <ToolIcon className="h-3.5 w-3.5" aria-hidden="true" />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold leading-tight truncate">{tool.name}</p>
                                <p className="text-[10px] text-[#9CB0D4] truncate">{tool.shortDesc}</p>
                              </div>
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => chooseRoute(category.route)}
                          className="mt-1 flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors hover:bg-white/5"
                          style={{ color: catTheme.accentHex }}
                        >
                          <span>Open {category.name} Hub</span>
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Separate Utility Access: Settings, Subscription & Billing, Help & Support */}
          <div className="border-t border-white/10 pt-4">
            <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#9CB0D4]">
              Workspace &amp; Support
            </p>
            <div className="mt-2 space-y-1">
              {UTILITY_ITEMS.map((item) => {
                const UIcon = UTILITY_ICONS[item.route];
                const active = activeRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    onClick={() => chooseRoute(item.route)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-all ${
                      active
                        ? 'bg-[#22D3EE]/15 text-[#F3F7FF] border border-[#22D3EE]/40'
                        : 'text-[#E2ECFF]/85 hover:bg-white/6 border border-transparent'
                    }`}
                  >
                    <UIcon className="h-4 w-4 shrink-0 text-[#22D3EE]" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold leading-tight truncate">{item.name}</p>
                      <p className="text-[10px] text-[#9CB0D4] truncate">{item.shortDesc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {isAdmin && (
            <div className="border-t border-white/10 pt-4">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#9CB0D4]">
                Administration
              </p>
              <button
                type="button"
                onClick={() => chooseRoute('admin', 'overview')}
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
