import { useState, useEffect, type FormEvent } from 'react';
import {
  Search,
  Clock,
  ArrowRight,
  FolderKanban,
  MessageSquare,
  FileText,
  StickyNote,
  File as FileIcon,
  Bot,
} from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  SearchHistoryItem,
  SearchScope,
  UniversalSearchHit,
  WorkspaceUser,
} from '../../types/nova';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { WorkspaceAuthBanner, WorkspaceAuthGate } from '../WorkspaceAuthGate';

interface UniversalSearchViewProps {
  userToken: string | null;
  workspaceUser: WorkspaceUser | null;
  onAuthenticated: (token: string, user: WorkspaceUser) => void;
  onSignOut: () => void;
  onOpenProject: (projectId: string) => void;
  onOpenConversation: (conversationId: string) => void;
  onOpenAgent: () => void;
}

const SCOPES: { id: SearchScope; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'conversations', label: 'Conversations' },
  { id: 'projects', label: 'Projects' },
  { id: 'documents', label: 'Documents' },
  { id: 'notes', label: 'Notes' },
  { id: 'files', label: 'Files' },
  { id: 'generated', label: 'Generated' },
];

export function UniversalSearchView({
  userToken,
  workspaceUser,
  onAuthenticated,
  onSignOut,
  onOpenProject,
  onOpenConversation,
  onOpenAgent,
}: UniversalSearchViewProps) {
  const theme = useNovaTheme('cyber-emerald');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchScope>('all');
  const [results, setResults] = useState<UniversalSearchHit[]>([]);
  const [counts, setCounts] = useState<Record<SearchScope, number>>({
    all: 0,
    conversations: 0,
    projects: 0,
    documents: 0,
    notes: 0,
    files: 0,
    generated: 0,
  });
  const [history, setHistory] = useState<SearchHistoryItem[]>([]);

  const executeSearch = async (q: string, f: SearchScope, record: boolean) => {
    if (!userToken) return;
    const params = new URLSearchParams({
      q,
      filter: f,
      record: record ? '1' : '0',
    });
    const res = await fetch(`/api/search?${params.toString()}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setResults(data.results || []);
      if (data.counts) setCounts(data.counts);
      if (data.history) setHistory(data.history);
    }
  };

  useEffect(() => {
    void executeSearch(query, filter, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userToken, filter]);

  if (!userToken || !workspaceUser) {
    return (
      <WorkspaceAuthGate
        themeId={theme.id}
        moduleTitle="NOVA Universal Search"
        moduleDescription="Search instantaneously across your private projects, documents, notes, uploaded files, conversations, and agent deliverables."
        user={workspaceUser}
        onAuthenticated={onAuthenticated}
      />
    );
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void executeSearch(query, filter, true);
  };

  const categoryIcon = (cat: UniversalSearchHit['category']) => {
    if (cat === 'projects') return FolderKanban;
    if (cat === 'conversations') return MessageSquare;
    if (cat === 'documents') return FileText;
    if (cat === 'notes') return StickyNote;
    if (cat === 'files') return FileIcon;
    return Bot;
  };

  const handleOpenHit = (hit: UniversalSearchHit) => {
    if (hit.category === 'conversations') {
      onOpenConversation(hit.id);
    } else if (hit.projectId) {
      onOpenProject(hit.projectId);
    } else {
      onOpenAgent();
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Emerald Neural Matrix Dark Theme */}
      <div
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 backdrop-blur-xl"
        style={{
          background: theme.surfaceBackground,
          border: `1px solid ${theme.cardBorder}`,
          boxShadow: theme.cardShadow,
        }}
      >
        <WatermarkLayer themeId={theme.id} />
        <ThemeMotif theme={theme} />

        <div
          className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-b pb-5"
          style={{ borderColor: theme.cardBorder }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-xs"
              style={{ background: theme.ctaStyle }}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </p>
              <h1 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
                Universal Search
              </h1>
              <p className="text-sm" style={{ color: theme.secondaryText }}>
                Permission-scoped search across your projects, conversations, files, notes, and AI outputs.
              </p>
            </div>
          </div>

          <WorkspaceAuthBanner
            user={workspaceUser}
            onSignOut={onSignOut}
            accentHex={theme.accentHex}
            chipBorder={theme.chipBorder}
            primaryText={theme.primaryText}
            secondaryText={theme.secondaryText}
          />
        </div>

        <form onSubmit={handleSubmit} className="relative z-10 mt-6 flex flex-wrap gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4"
              style={{ color: theme.secondaryText }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                void executeSearch(e.target.value, filter, false);
              }}
              placeholder="Search keywords across your NOVA workspace..."
              className="w-full rounded-2xl border py-3 pl-10 pr-4 text-sm focus:outline-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            />
          </div>
          <button
            type="submit"
            className="rounded-2xl px-6 py-3 text-sm font-semibold text-white shadow-xs hover:brightness-110"
            style={{ background: theme.ctaStyle }}
          >
            Search
          </button>
        </form>

        {/* Category Filters */}
        <div className="relative z-10 mt-4 flex flex-wrap gap-2">
          {SCOPES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setFilter(s.id)}
              className="rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: filter === s.id ? theme.chipBg : theme.inputBg,
                borderColor: filter === s.id ? theme.accentHex : theme.cardBorder,
                color: filter === s.id ? theme.primaryText : theme.secondaryText,
              }}
            >
              {s.label} ({counts[s.id] ?? 0})
            </button>
          ))}
        </div>

        {/* Search History */}
        {history.length > 0 && (
          <div className="relative z-10 mt-4 flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold" style={{ color: theme.secondaryText }}>
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Recent:
            </span>
            {history.slice(0, 6).map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  setQuery(h.query);
                  void executeSearch(h.query, filter, false);
                }}
                className="rounded-lg border px-2.5 py-1 text-[11px] font-medium hover:brightness-110"
                style={{
                  backgroundColor: theme.panelBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              >
                {h.query}
              </button>
            ))}
          </div>
        )}

        {/* Results */}
        <div className="relative z-10 mt-6 space-y-3">
          {results.length === 0 ? (
            <div
              className="rounded-2xl border p-10 text-center backdrop-blur-md"
              style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
            >
              <p className="text-sm font-semibold" style={{ color: theme.primaryText }}>
                No matching items found in your workspace
              </p>
              <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                Create projects, upload files, save notes, or run Agent Mode to populate your index.
              </p>
            </div>
          ) : (
            results.map((hit) => {
              const Icon = categoryIcon(hit.category);
              return (
                <button
                  key={`${hit.category}-${hit.id}`}
                  type="button"
                  onClick={() => handleOpenHit(hit)}
                  className="flex w-full items-start justify-between gap-4 rounded-2xl border p-4 text-left backdrop-blur-md transition-all hover:-translate-y-0.5 hover:brightness-110"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: theme.chipBg,
                        borderColor: theme.chipBorder,
                        color: theme.accentHex,
                      }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase" style={{ color: theme.accentHex }}>
                          {hit.category}
                        </span>
                        {hit.parentTitle && (
                          <span className="text-[11px]" style={{ color: theme.secondaryText }}>
                            · {hit.parentTitle}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-0.5 text-sm font-bold" style={{ color: theme.primaryText }}>
                        {hit.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed" style={{ color: theme.secondaryText }}>
                        {hit.preview}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="mt-2 h-4 w-4 shrink-0" style={{ color: theme.accentHex }} aria-hidden="true" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
