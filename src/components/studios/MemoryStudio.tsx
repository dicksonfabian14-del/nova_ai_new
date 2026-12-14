import { useState, type FormEvent } from 'react';
import { Brain, Pin, Plus, Search, Trash2 } from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type { MemoryEntry } from '../../types/nova';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';

interface MemoryStudioProps {
  memories: MemoryEntry[];
  onAddMemory: (entry: Omit<MemoryEntry, 'id' | 'updatedAt'>) => void;
  onTogglePin: (id: string) => void;
  onDeleteMemory: (id: string) => void;
}

const CATEGORIES: MemoryEntry['category'][] = ['Preference', 'Project', 'Fact', 'Style'];

export function MemoryStudio({
  memories,
  onAddMemory,
  onTogglePin,
  onDeleteMemory,
}: MemoryStudioProps) {
  const theme = useNovaTheme('milky-way');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<MemoryEntry['category']>('Project');
  const [query, setQuery] = useState('');

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onAddMemory({
      title: title.trim(),
      content: content.trim(),
      category,
      pinned: true,
    });
    setTitle('');
    setContent('');
  };

  const filtered = memories.filter((m) => {
    const q = query.trim().toLowerCase();
    return (
      !q ||
      m.title.toLowerCase().includes(q) ||
      m.content.toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Milky Way Galactic Core Dark Theme */}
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
          className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b pb-5"
          style={{ borderColor: theme.cardBorder }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: theme.chipBg,
                borderColor: theme.chipBorder,
                color: theme.secondaryAccentHex,
              }}
            >
              <Brain className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </p>
              <h1 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
                AI Memory
              </h1>
              <p className="text-sm" style={{ color: theme.secondaryText }}>
                Store persistent preferences, project context, and style rules injected into Chat.
              </p>
            </div>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
              style={{ color: theme.secondaryText }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter memories..."
              className="w-full rounded-xl border py-2 pl-9 pr-3 text-xs focus:outline-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            />
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAdd}
            className="space-y-4 rounded-2xl border p-5 backdrop-blur-md lg:col-span-4"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <h2 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
              Add Memory Node
            </h2>

            <div>
              <label
                htmlFor="mem-cat"
                className="block text-xs font-semibold"
                style={{ color: theme.secondaryText }}
              >
                Category
              </label>
              <select
                id="mem-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MemoryEntry['category'])}
                className="mt-1.5 w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              >
                {CATEGORIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="mem-title"
                className="block text-xs font-semibold"
                style={{ color: theme.secondaryText }}
              >
                Title
              </label>
              <input
                id="mem-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Executive Brief Tone"
                className="mt-1.5 w-full rounded-xl border px-3 py-2 text-sm focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
            </div>

            <div>
              <label
                htmlFor="mem-body"
                className="block text-xs font-semibold"
                style={{ color: theme.secondaryText }}
              >
                Context Rule or Fact
              </label>
              <textarea
                id="mem-body"
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Describe what NOVA AI should remember across sessions..."
                className="mt-1.5 w-full rounded-xl border p-3 text-sm focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
            </div>

            <button
              type="submit"
              disabled={!title.trim() || !content.trim()}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-45"
              style={{ background: theme.ctaStyle }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Save to Memory</span>
            </button>
          </form>

          <div className="space-y-3 lg:col-span-8">
            {filtered.length === 0 ? (
              <div
                className="rounded-2xl border p-10 text-center backdrop-blur-md"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
              >
                <p className="text-sm font-semibold" style={{ color: theme.primaryText }}>
                  No memory entries found
                </p>
                <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                  Create persistent preferences or project notes on the left.
                </p>
              </div>
            ) : (
              filtered.map((mem) => (
                <div
                  key={mem.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border p-4 backdrop-blur-md"
                  style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                >
                  <div>
                    <p
                      className="text-xs font-semibold"
                      style={{ color: theme.secondaryAccentHex }}
                    >
                      {mem.category} · {new Date(mem.updatedAt).toLocaleDateString()}
                    </p>
                    <h3
                      className="mt-1 font-display text-base font-bold"
                      style={{ color: theme.primaryText }}
                    >
                      {mem.title}
                    </h3>
                    <p
                      className="mt-1 text-sm leading-relaxed"
                      style={{ color: theme.secondaryText }}
                    >
                      {mem.content}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onTogglePin(mem.id)}
                      aria-label={mem.pinned ? 'Unpin memory' : 'Pin memory'}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: mem.pinned ? theme.chipBg : theme.inputBg,
                        borderColor: mem.pinned ? theme.accentHex : theme.chipBorder,
                        color: mem.pinned ? theme.accentHex : theme.secondaryText,
                      }}
                    >
                      <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(mem.id)}
                      aria-label={`Delete ${mem.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border hover:border-rose-400 hover:text-rose-400"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.secondaryText,
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
