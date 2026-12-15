import { useState, useRef, type FormEvent, type KeyboardEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Paperclip,
  X,
  Brain,
  Clock,
  Sparkles,
  File as FileIcon,
  Search,
} from 'lucide-react';
import { AI_TOOLS, RECOMMENDED_CAPABILITIES, getToolById } from '../data/tools';
import { NOVA_CATEGORIES, type CategoryToolItem } from '../data/categories';
import { TOOL_THEMES } from '../styles/toolThemes';
import { useNovaTheme } from '../context/ThemeContext';
import {
  isAdminEmail,
  type ActiveRoute,
  type AttachmentItem,
  type CategoryRoute,
  type ConversationThread,
  type ModelRegistryEntry,
  type RoleModelPreferences,
  type ToolId,
  type WorkspaceUser,
} from '../types/nova';
import { readFileAsAttachment, formatBytes } from '../utils/fileReader';
import { WatermarkLayer } from './WatermarkLayer';
import { ThemeMotif } from './ThemeMotif';
import { ModelSelector } from './ModelSelector';
import { CATEGORY_ICONS, CATEGORY_TOOL_ICONS } from './CategoryIcon';
import type { AdminTab } from './admin/AdminDashboard';

interface HomeCommandCenterProps {
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  preferences: RoleModelPreferences;
  onUpdatePreferences: (prefs: RoleModelPreferences) => void;
  useMemory: boolean;
  onToggleMemory: () => void;
  memoryCount: number;
  recentThreads: ConversationThread[];
  workspaceUser: WorkspaceUser | null;
  onSubmitPrompt: (payload: {
    prompt: string;
    toolId: ToolId;
    attachments: AttachmentItem[];
  }) => void;
  onSelectTool: (toolId: ToolId) => void;
  onSelectCategory: (route: CategoryRoute) => void;
  onNavigate: (route: ActiveRoute, adminTab?: AdminTab) => void;
  onOpenAuth: () => void;
  onOpenThread: (threadId: string) => void;
}

export function HomeCommandCenter({
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  useMemory,
  onToggleMemory,
  memoryCount,
  recentThreads,
  workspaceUser,
  onSubmitPrompt,
  onSelectTool,
  onSelectCategory,
  onNavigate,
  onOpenAuth,
  onOpenThread,
}: HomeCommandCenterProps) {
  const [prompt, setPrompt] = useState('');
  const [targetTool, setTargetTool] = useState<ToolId>('chat');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [toolSearch, setToolSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const heroTheme = useNovaTheme('milky-way');
  const saturnTheme = useNovaTheme('saturn');
  const tanzaniteTheme = useNovaTheme('tanzanite');
  const isAdmin = isAdminEmail(workspaceUser?.email);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const loaded = await Promise.all(Array.from(files).slice(0, 5).map(readFileAsAttachment));
    setAttachments((prev) => [...prev, ...loaded].slice(0, 5));
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const dispatchPrompt = () => {
    if (!prompt.trim() && attachments.length === 0) return;
    onSubmitPrompt({
      prompt: prompt.trim() || 'Inspect the attached file and provide clear insights.',
      toolId: targetTool,
      attachments,
    });
    setPrompt('');
    setAttachments([]);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    dispatchPrompt();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      dispatchPrompt();
    }
  };

  const handleSearchResultClick = (tool: CategoryToolItem, categoryRoute: CategoryRoute) => {
    if (tool.actionKind === 'auth-modal') {
      onOpenAuth();
      return;
    }
    if (tool.actionKind === 'model-router') {
      onSelectCategory(categoryRoute);
      return;
    }
    if (tool.route) {
      onNavigate(tool.route, tool.adminTab as AdminTab | undefined);
    }
  };

  const trimmedSearch = toolSearch.trim().toLowerCase();
  const matchingTools = trimmedSearch
    ? NOVA_CATEGORIES.flatMap((cat) =>
        cat.tools
          .filter((t) => {
            if (t.requiresAdmin && !isAdmin) return false;
            return (
              t.name.toLowerCase().includes(trimmedSearch) ||
              t.shortDesc.toLowerCase().includes(trimmedSearch) ||
              t.keywords.some((kw) => kw.includes(trimmedSearch)) ||
              cat.name.toLowerCase().includes(trimmedSearch)
            );
          })
          .map((t) => ({ tool: t, category: cat }))
      )
    : [];

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Hero Command Center with full-visibility dark futuristic photographic showcase */}
      <section
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10 backdrop-blur-xl"
        style={{
          background: heroTheme.surfaceBackground,
          border: `1px solid ${heroTheme.cardBorder}`,
          boxShadow: heroTheme.cardShadow,
        }}
      >
        <WatermarkLayer themeId={heroTheme.id} />
        <ThemeMotif theme={heroTheme} />

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="text-xs sm:text-sm font-semibold" style={{ color: heroTheme.accentHex }}>
                {greeting} · {heroTheme.name}
              </p>
              <h1
                className="mt-2 font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight"
                style={{ color: heroTheme.primaryText, textWrap: 'balance', lineHeight: 1.12 }}
              >
                What would you like to create, research, or analyze today?
              </h1>
              <p
                className="mt-3 max-w-[62ch] text-sm sm:text-base leading-relaxed"
                style={{ color: heroTheme.secondaryText }}
              >
                Command a multi-model intelligence ecosystem with distinct dark futuristic tool
                themes, autonomous agents, cited web research, and voice synthesis.
              </p>
            </motion.div>

            {/* Dark Obsidian Prompt Composer */}
            <form
              onSubmit={handleSubmit}
              className="mt-7 rounded-2xl border p-4 backdrop-blur-xl transition-all"
              style={{
                backgroundColor: 'rgba(8, 12, 24, 0.88)',
                borderColor: heroTheme.cardBorder,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <ModelSelector
                    models={models}
                    selectedModelId={selectedModelId}
                    onSelectModel={onSelectModel}
                    preferences={preferences}
                    onUpdatePreferences={onUpdatePreferences}
                    accentHex={heroTheme.accentHex}
                    compact
                  />

                  <label htmlFor="home-studio-select" className="sr-only">
                    Target Studio
                  </label>
                  <select
                    id="home-studio-select"
                    value={targetTool}
                    onChange={(e) => setTargetTool(e.target.value as ToolId)}
                    className="rounded-xl border border-white/15 bg-[#0C1326] px-3 py-1.5 text-xs font-semibold text-[#F1F5FF] focus:outline-none"
                  >
                    {AI_TOOLS.filter((t) => t.id !== 'memory').map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={onToggleMemory}
                  className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
                  style={{
                    borderColor: useMemory ? heroTheme.chipBorder : 'rgba(255,255,255,0.14)',
                    backgroundColor: useMemory ? heroTheme.chipBg : 'rgba(255,255,255,0.04)',
                    color: useMemory ? heroTheme.accentHex : heroTheme.secondaryText,
                  }}
                >
                  <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>AI Memory {useMemory ? `On (${memoryCount})` : 'Off'}</span>
                </button>
              </div>

              <label htmlFor="home-composer-textarea" className="sr-only">
                Enter your prompt for NOVA AI
              </label>
              <textarea
                id="home-composer-textarea"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything, attach an image or CSV dataset, paste code to audit, or launch deep web research..."
                className="mt-3 w-full resize-none bg-transparent text-sm sm:text-base leading-relaxed text-[#F3F7FF] placeholder:text-[#9CB0D4]/60 focus:outline-none"
              />

              {attachments.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2 border-t border-white/10 pt-3">
                  {attachments.map((att) => (
                    <div
                      key={att.id}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0E162B] px-2.5 py-1.5 text-xs text-[#F3F7FF]"
                    >
                      <FileIcon className="h-3.5 w-3.5" style={{ color: heroTheme.accentHex }} aria-hidden="true" />
                      <span className="max-w-[160px] truncate font-medium">{att.name}</span>
                      <span className="font-mono text-[10px] text-[#9CB0D4] tabular-nums">
                        {formatBytes(att.size)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeAttachment(att.id)}
                        aria-label={`Remove ${att.name}`}
                        className="text-[#9CB0D4] hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,audio/*,.txt,.md,.csv,.json,.ts,.tsx,.js,.py,.sql,.log"
                    onChange={(e) => void handleFiles(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0E162B] px-3.5 py-2 text-xs font-semibold text-[#F1F5FF] transition-colors hover:border-white/30"
                  >
                    <Paperclip className="h-3.5 w-3.5" style={{ color: heroTheme.accentHex }} aria-hidden="true" />
                    <span>Attach File</span>
                  </button>
                  <span className="hidden sm:inline font-mono text-[11px] text-[#9CB0D4] tabular-nums">
                    Ctrl/Cmd + Enter to launch
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={!prompt.trim() && attachments.length === 0}
                  className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                  style={{ background: heroTheme.ctaStyle }}
                >
                  <span>Execute in {getToolById(targetTool).name}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </div>

          {/* Crisp Visual Feature Stage on desktop showing clean active theme asset */}
          <div className="hidden lg:flex lg:col-span-4 lg:flex-col lg:items-end">
            <div
              className="w-full overflow-hidden rounded-2xl border bg-[#060913]/90 shadow-2xl"
              style={{ borderColor: heroTheme.cardBorder }}
            >
              <div className="relative h-52 w-full overflow-hidden">
                {heroTheme.watermarkSrc ? (
                  <img
                    src={heroTheme.watermarkSrc}
                    alt={heroTheme.watermarkAlt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover opacity-100"
                  />
                ) : (
                  <WatermarkLayer themeId={heroTheme.id} gradientOverlay="none" />
                )}
              </div>
              <div className="border-t border-white/10 p-3.5">
                <p className="font-display text-sm font-bold" style={{ color: heroTheme.primaryText }}>
                  {heroTheme.name}
                </p>
                <p className="mt-0.5 text-xs" style={{ color: heroTheme.secondaryText }}>
                  {heroTheme.subtitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Consolidated 8 Main Categories + Quick Tool Search */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F3F7FF]">
              NOVA AI OS Categories
            </h2>
            <p className="mt-1 text-sm text-[#9CB0D4]">
              All intelligence studios, autonomous agents, workspaces, security controls, and integrations organized into eight core hubs.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CB0D4]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={toolSearch}
              onChange={(e) => setToolSearch(e.target.value)}
              placeholder="Find any tool (e.g. Code, Notes, Voice, RBAC)..."
              aria-label="Search tools on Command Center"
              className="w-full rounded-xl border border-white/15 bg-[#0A1022]/90 py-2.5 pl-9 pr-3 text-xs text-[#F3F7FF] placeholder:text-[#9CB0D4]/65 focus:border-[#22D3EE] focus:outline-none"
            />
          </div>
        </div>

        {/* Instant Search Results Panel when user searches */}
        {trimmedSearch && (
          <div className="mt-5 rounded-2xl border border-white/12 bg-[#080D1B]/90 p-5 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
              <p className="text-xs font-semibold text-[#9CB0D4]">
                Matching Tools for "{toolSearch}" ({matchingTools.length})
              </p>
              <button
                type="button"
                onClick={() => setToolSearch('')}
                className="text-xs font-semibold text-[#22D3EE] hover:underline"
              >
                Clear search
              </button>
            </div>

            {matchingTools.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#9CB0D4]">
                No matching tools found. Try searching for Chat, Research, Workspace, Image, Voice, Code, Data, or Automation.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {matchingTools.map(({ tool, category }) => {
                  const ToolIcon = CATEGORY_TOOL_ICONS[tool.icon];
                  const tTheme = TOOL_THEMES[tool.themeId];
                  return (
                    <button
                      key={`${category.id}-${tool.id}`}
                      type="button"
                      onClick={() => handleSearchResultClick(tool, category.route)}
                      className="flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all hover:-translate-y-0.5"
                      style={{
                        background: tTheme.surfaceBackground,
                        borderColor: tTheme.cardBorder,
                      }}
                    >
                      <span
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#080D1B]"
                        style={{ color: tTheme.accentHex }}
                      >
                        <ToolIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-[10px] font-bold uppercase" style={{ color: tTheme.accentHex }}>
                          {category.number} · {category.shortName}
                        </p>
                        <p className="text-sm font-bold truncate" style={{ color: tTheme.primaryText }}>
                          {tool.name}
                        </p>
                        <p className="mt-0.5 text-xs line-clamp-2" style={{ color: tTheme.secondaryText }}>
                          {tool.shortDesc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 8 Category Cards */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {NOVA_CATEGORIES.map((category) => {
            const CatIcon = CATEGORY_ICONS[category.id];
            const cTheme = TOOL_THEMES[category.themeId];
            const availableTools = category.tools.filter((t) => !t.requiresAdmin || isAdmin);

            return (
              <div
                key={category.id}
                className="group relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-left transition-all duration-200 hover:-translate-y-0.5"
                style={{
                  background: cTheme.surfaceBackground,
                  border: `1px solid ${cTheme.cardBorder}`,
                  boxShadow: cTheme.cardShadow,
                }}
              >
                <WatermarkLayer themeId={category.themeId} />

                <div className="relative z-10">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#080D1B]"
                      style={{ color: cTheme.accentHex }}
                    >
                      <CatIcon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span
                      className="font-mono text-xs font-bold tabular-nums"
                      style={{ color: cTheme.accentHex }}
                    >
                      {category.number}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.route)}
                    className="mt-4 block w-full text-left"
                  >
                    <h3 className="font-display text-base font-bold" style={{ color: cTheme.primaryText }}>
                      {category.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: cTheme.secondaryText }}>
                      {category.shortDesc}
                    </p>
                  </button>

                  {/* Quick tool links inside each category card */}
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {availableTools.slice(0, 4).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleSearchResultClick(t, category.route)}
                        className="rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors hover:brightness-125"
                        style={{
                          backgroundColor: 'rgba(8, 12, 24, 0.72)',
                          borderColor: cTheme.chipBorder,
                          color: cTheme.primaryText,
                        }}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative z-10 mt-4 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category.route)}
                    className="inline-flex w-full items-center justify-between text-xs font-semibold transition-opacity hover:opacity-100 opacity-90"
                    style={{ color: cTheme.accentHex }}
                  >
                    <span>
                      Explore {category.shortName} ({availableTools.length})
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Lower Deck: Recent Conversations (Saturn) & Recommended Workflows (Tanzanite) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div
          className="relative overflow-hidden rounded-3xl p-6 sm:p-7 lg:col-span-5 transition-colors duration-700"
          style={{
            background: saturnTheme.surfaceBackground,
            border: `1px solid ${saturnTheme.cardBorder}`,
            boxShadow: saturnTheme.cardShadow,
          }}
        >
          <WatermarkLayer themeId={saturnTheme.id} />
          <ThemeMotif theme={saturnTheme} />

          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" style={{ color: saturnTheme.accentHex }} aria-hidden="true" />
                <h2 className="font-display text-lg font-bold" style={{ color: saturnTheme.primaryText }}>
                  Recent Conversations
                </h2>
              </div>
              <span className="font-mono text-xs tabular-nums" style={{ color: saturnTheme.secondaryText }}>
                {recentThreads.length} saved
              </span>
            </div>

            {recentThreads.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-white/12 bg-[#070B18]/85 p-6 text-center backdrop-blur-md">
                <p className="text-sm font-semibold" style={{ color: saturnTheme.primaryText }}>
                  No conversations yet
                </p>
                <p className="mt-1 text-xs" style={{ color: saturnTheme.secondaryText }}>
                  Submit a prompt above or open AI Chat to start streaming.
                </p>
                <button
                  type="button"
                  onClick={() => onSelectTool('chat')}
                  className="mt-4 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                  style={{ background: saturnTheme.ctaStyle }}
                >
                  Open AI Chat
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {recentThreads.slice(0, 5).map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => onOpenThread(thread.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#070B18]/85 px-4 py-3 text-left transition-all hover:border-[#38BDF8]/55"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F0F6FF]">
                        {thread.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#9DB4DA] tabular-nums">
                        {thread.messages.length} messages ·{' '}
                        {new Date(thread.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div
          className="relative overflow-hidden rounded-3xl p-6 sm:p-7 lg:col-span-7 transition-colors duration-700"
          style={{
            background: tanzaniteTheme.surfaceBackground,
            border: `1px solid ${tanzaniteTheme.cardBorder}`,
            boxShadow: tanzaniteTheme.cardShadow,
          }}
        >
          <WatermarkLayer themeId={tanzaniteTheme.id} />
          <ThemeMotif theme={tanzaniteTheme} />

          <div className="relative z-10">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" style={{ color: tanzaniteTheme.accentHex }} aria-hidden="true" />
              <h2 className="font-display text-lg font-bold" style={{ color: tanzaniteTheme.primaryText }}>
                Recommended Workflows
              </h2>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {RECOMMENDED_CAPABILITIES.map((cap) => (
                <button
                  key={cap.title}
                  type="button"
                  onClick={() =>
                    onSubmitPrompt({
                      prompt: cap.prompt,
                      toolId: cap.toolId,
                      attachments: [],
                    })
                  }
                  className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#07091A]/85 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#818CF8]/60"
                >
                  <div>
                    <p className="text-xs font-semibold" style={{ color: tanzaniteTheme.accentHex }}>
                      {getToolById(cap.toolId).name}
                    </p>
                    <h3 className="mt-1 font-display text-sm font-bold" style={{ color: tanzaniteTheme.primaryText }}>
                      {cap.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: tanzaniteTheme.secondaryText }}>
                      {cap.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold" style={{ color: tanzaniteTheme.secondaryAccentHex }}>
                    <span>Run workflow</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
