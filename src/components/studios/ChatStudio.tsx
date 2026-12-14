import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import {
  Send,
  Paperclip,
  Plus,
  Trash2,
  Brain,
  Copy,
  Check,
  ExternalLink,
  AlertTriangle,
  X,
  File as FileIcon,
  Square,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  AttachmentItem,
  ChatMessage,
  ConversationThread,
  MemoryEntry,
  ModelRegistryEntry,
  RoleModelPreferences,
} from '../../types/nova';
import { readFileAsAttachment, formatBytes } from '../../utils/fileReader';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { ModelSelector } from '../ModelSelector';
import { QualityEvaluatorPanel } from '../QualityEvaluatorPanel';

interface ChatStudioProps {
  threads: ConversationThread[];
  activeThreadId: string | null;
  onSelectThread: (id: string) => void;
  onCreateThread: () => void;
  onDeleteThread: (id: string) => void;
  onUpdateThread: (thread: ConversationThread) => void;
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (modelId: string) => void;
  preferences?: RoleModelPreferences;
  onUpdatePreferences?: (prefs: RoleModelPreferences) => void;
  userToken?: string | null;
  useMemory: boolean;
  onToggleMemory: () => void;
  memories: MemoryEntry[];
  pendingSeed?: { prompt: string; attachments: AttachmentItem[]; token: number } | null;
}

export function ChatStudio({
  threads,
  activeThreadId,
  onSelectThread,
  onCreateThread,
  onDeleteThread,
  onUpdateThread,
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  userToken = null,
  useMemory,
  onToggleMemory,
  memories,
  pendingSeed,
}: ChatStudioProps) {
  const theme = useNovaTheme('milky-way');
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [enableWebSearch, setEnableWebSearch] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sourcesMap, setSourcesMap] = useState<Record<string, { uri: string; title: string }[]>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [evalTarget, setEvalTarget] = useState<{
    prompt: string;
    output: string;
    model?: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastSeedToken = useRef<number>(0);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0] ?? null;

  const memoryContext = useMemory
    ? memories
        .filter((m) => m.pinned)
        .concat(memories.filter((m) => !m.pinned))
        .slice(0, 8)
        .map((m) => `[${m.category}] ${m.title}: ${m.content}`)
        .join('\n')
    : '';

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const sendMessage = async (textOverride?: string, attOverride?: AttachmentItem[]) => {
    const content = (textOverride ?? input).trim();
    const activeAtts = attOverride ?? attachments;
    if ((!content && activeAtts.length === 0) || isStreaming) return;

    setError(null);
    setIsStreaming(true);
    setStreamingContent('');

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: content || 'Analyze attached files.',
      attachments: activeAtts.map((a) => ({ name: a.name, kind: a.kind })),
      createdAt: new Date().toISOString(),
    };

    const baseThread: ConversationThread = activeThread
      ? { ...activeThread }
      : {
          id: `thr-${Date.now()}`,
          title: (content || activeAtts[0]?.name || 'New Conversation').slice(0, 46),
          toolId: 'chat',
          model: selectedModelId,
          messages: [],
          updatedAt: new Date().toISOString(),
        };

    const nextMessages = [...baseThread.messages, userMsg];
    const updatedThread: ConversationThread = {
      ...baseThread,
      title:
        baseThread.messages.length === 0
          ? (content || activeAtts[0]?.name || 'Conversation').slice(0, 48)
          : baseThread.title,
      model: selectedModelId,
      messages: nextMessages,
      updatedAt: new Date().toISOString(),
    };

    onUpdateThread(updatedThread);
    if (!textOverride) {
      setInput('');
      setAttachments([]);
    }

    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';
    try {
      const res = await fetch('/api/nova/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          modelId: selectedModelId,
          enableSearch: enableWebSearch,
          attachments: activeAtts,
          memoryContext,
          preferences,
        }),
      });

      if (!res.ok || !res.body) {
        const errPayload = await res.json().catch(() => ({}));
        throw new Error(errPayload?.error || `Stream failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let finalMeta: {
        actualModelId?: string;
        fallbackUsed?: boolean;
        fallbackReason?: string;
        latencyMs?: number;
      } = {};
      let finalSources: { uri: string; title: string }[] = [];

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split('\n\n');
        buffer = lines.pop() ?? '';

        for (const chunk of lines) {
          const dataLine = chunk.split('\n').find((l) => l.startsWith('data: '));
          if (!dataLine) continue;
          const payload = JSON.parse(dataLine.slice(6));
          if (payload.type === 'delta' && payload.text) {
            accumulated += payload.text;
            setStreamingContent(accumulated);
          } else if (payload.type === 'done') {
            if (payload.fullText) accumulated = payload.fullText;
            finalMeta = payload.meta || {};
            finalSources = payload.sources || [];
          } else if (payload.type === 'error') {
            throw new Error(payload.error || 'Streaming error.');
          }
        }
      }

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now()}-ai`,
        role: 'assistant',
        content: accumulated || '(Stream completed with no output)',
        model: finalMeta.actualModelId || selectedModelId,
        fallbackNote: finalMeta.fallbackUsed ? finalMeta.fallbackReason : undefined,
        createdAt: new Date().toISOString(),
      };

      if (finalSources.length > 0) {
        setSourcesMap((prev) => ({ ...prev, [assistantMsg.id]: finalSources }));
      }

      onUpdateThread({
        ...updatedThread,
        messages: [...nextMessages, assistantMsg],
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        if (accumulated.trim()) {
          const partialMsg: ChatMessage = {
            id: `msg-${Date.now()}-ai`,
            role: 'assistant',
            content: `${accumulated}\n\n[Generation stopped by user]`,
            model: selectedModelId,
            createdAt: new Date().toISOString(),
          };
          onUpdateThread({
            ...updatedThread,
            messages: [...nextMessages, partialMsg],
            updatedAt: new Date().toISOString(),
          });
        }
      } else {
        setError(err instanceof Error ? err.message : 'Streaming failed.');
      }
    } finally {
      abortRef.current = null;
      setStreamingContent('');
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    if (pendingSeed && pendingSeed.token !== lastSeedToken.current) {
      lastSeedToken.current = pendingSeed.token;
      void sendMessage(pendingSeed.prompt, pendingSeed.attachments);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSeed]);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const loaded = await Promise.all(Array.from(files).slice(0, 5).map(readFileAsAttachment));
    setAttachments((prev) => [...prev, ...loaded].slice(0, 5));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      void sendMessage();
    }
  };

  const copyMessage = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Conversation Sidebar */}
        <aside
          className="flex max-h-[78vh] flex-col rounded-3xl p-4 backdrop-blur-xl lg:col-span-3"
          style={{
            background: theme.surfaceBackground,
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: theme.cardShadow,
          }}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <h2 className="font-display text-sm font-bold" style={{ color: theme.primaryText }}>
              Conversations
            </h2>
            <button
              type="button"
              onClick={onCreateThread}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors hover:brightness-110"
              style={{
                backgroundColor: theme.chipBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <Plus className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>New</span>
            </button>
          </div>

          <div className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {threads.length === 0 ? (
              <p className="px-2 py-6 text-center text-xs" style={{ color: theme.secondaryText }}>
                Send a message to open your first streaming thread.
              </p>
            ) : (
              threads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                return (
                  <div
                    key={thread.id}
                    className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-all ${
                      isSelected ? 'bg-white/10' : 'border-transparent hover:bg-white/5'
                    }`}
                    style={
                      isSelected
                        ? { borderColor: theme.accentHex }
                        : undefined
                    }
                  >
                    <button
                      type="button"
                      onClick={() => onSelectThread(thread.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold" style={{ color: theme.primaryText }}>
                        {thread.title}
                      </p>
                      <p
                        className="mt-0.5 font-mono text-[10px] tabular-nums"
                        style={{ color: theme.secondaryText }}
                      >
                        {thread.messages.length} msgs
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteThread(thread.id)}
                      aria-label={`Delete ${thread.title}`}
                      className="opacity-70 transition-opacity hover:text-rose-400 lg:opacity-0 lg:group-hover:opacity-100"
                      style={{ color: theme.secondaryText }}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Chat Canvas — Milky Way Galactic Core Dark Theme */}
        <section
          className="relative flex min-h-[76vh] flex-col overflow-hidden rounded-3xl backdrop-blur-xl lg:col-span-9"
          style={{
            background: theme.surfaceBackground,
            border: `1px solid ${theme.cardBorder}`,
            boxShadow: theme.cardShadow,
          }}
        >
          <WatermarkLayer themeId={theme.id} />
          <ThemeMotif theme={theme} />

          {/* Header Bar */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-white/12 bg-[#070917]/75 px-5 py-3.5 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                AI Chat
              </span>
              <ModelSelector
                models={models}
                selectedModelId={selectedModelId}
                onSelectModel={onSelectModel}
                preferences={preferences}
                onUpdatePreferences={onUpdatePreferences}
                requiredCapability="streaming"
                accentHex={theme.accentHex}
                compact
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEnableWebSearch((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: enableWebSearch ? theme.chipBg : 'rgba(7, 9, 23, 0.72)',
                  borderColor: enableWebSearch ? theme.accentHex : 'rgba(255,255,255,0.14)',
                  color: enableWebSearch ? theme.accentHex : theme.secondaryText,
                }}
              >
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Live Web {enableWebSearch ? 'On' : 'Off'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleMemory}
                className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: useMemory ? 'rgba(167,139,250,0.16)' : 'rgba(7, 9, 23, 0.72)',
                  borderColor: useMemory ? theme.secondaryAccentHex : 'rgba(255,255,255,0.14)',
                  color: useMemory ? theme.secondaryAccentHex : theme.secondaryText,
                }}
              >
                <Brain className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Memory {useMemory ? 'Active' : 'Off'}</span>
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="relative z-10 flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
            {!activeThread || activeThread.messages.length === 0 ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-white/12 bg-[#070917]/65 px-6 py-10 text-center backdrop-blur-md mt-8">
                <h3 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
                  NOVA Streaming Dialogue
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: theme.secondaryText }}>
                  Switch models live in the header, attach multimodal files, or enable Live Web for
                  cited synthesis. Responses stream in real time.
                </p>
              </div>
            ) : (
              activeThread.messages.map((msg) => {
                const isUser = msg.role === 'user';
                const sources = sourcesMap[msg.id] ?? [];
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3.5 text-sm leading-relaxed ${
                        isUser
                          ? 'text-white shadow-md'
                          : 'border border-white/14 bg-[#0B0F26]/88 backdrop-blur-md'
                      }`}
                      style={
                        isUser
                          ? { background: theme.ctaStyle }
                          : { color: theme.primaryText }
                      }
                    >
                      {msg.attachments && msg.attachments.length > 0 && (
                        <div className="mb-2 flex flex-wrap gap-1.5">
                          {msg.attachments.map((a, idx) => (
                            <span
                              key={`${a.name}-${idx}`}
                              className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-medium"
                            >
                              <FileIcon className="h-3 w-3" aria-hidden="true" />
                              {a.name}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="whitespace-pre-wrap">{msg.content}</div>

                      {msg.fallbackNote && (
                        <p className="mt-2 rounded-lg border border-amber-500/40 bg-amber-950/60 px-2.5 py-1.5 text-[11px] text-amber-200">
                          Fallback active: {msg.fallbackNote}
                        </p>
                      )}

                      {sources.length > 0 && (
                        <div className="mt-3 border-t border-white/12 pt-2.5">
                          <p className="text-[11px] font-semibold" style={{ color: theme.secondaryText }}>
                            Sources
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-2">
                            {sources.slice(0, 5).map((src, i) => (
                              <a
                                key={`${src.uri}-${i}`}
                                href={src.uri}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-white/14 bg-[#070917]/80 px-2.5 py-1 text-[11px] font-medium hover:border-[#22D3EE]"
                                style={{ color: theme.primaryText }}
                              >
                                <span className="max-w-[180px] truncate">{src.title}</span>
                                <ExternalLink className="h-3 w-3 text-[#22D3EE]" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {!isUser && (
                        <div className="mt-2 flex items-center justify-between gap-4 border-t border-white/10 pt-2">
                          <span className="font-mono text-[10px]" style={{ color: theme.secondaryText }}>
                            {msg.model || 'gemini-4-hydrogen'}
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                const msgIdx = activeThread.messages.findIndex((m) => m.id === msg.id);
                                const prevUser = activeThread.messages
                                  .slice(0, msgIdx)
                                  .reverse()
                                  .find((m) => m.role === 'user');
                                setEvalTarget({
                                  prompt: prevUser?.content || activeThread.title,
                                  output: msg.content,
                                  model: msg.model,
                                });
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium hover:underline"
                              style={{ color: theme.accentHex }}
                            >
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              <span>Evaluate Quality</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => copyMessage(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium hover:text-white"
                              style={{ color: theme.secondaryText }}
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isStreaming && (
              <div className="flex justify-start">
                <div
                  className="max-w-[85%] rounded-2xl border border-white/14 bg-[#0B0F26]/90 px-4 py-3.5 text-sm leading-relaxed backdrop-blur-md"
                  style={{ color: theme.primaryText }}
                >
                  <div className="whitespace-pre-wrap">
                    {streamingContent || 'Connecting to NOVA model stream...'}
                  </div>
                </div>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3.5 text-xs text-rose-200"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="relative z-10 border-t border-white/12 bg-[#070917]/82 p-4 backdrop-blur-md"
          >
            {attachments.length > 0 && (
              <div className="mb-2.5 flex flex-wrap gap-2">
                {attachments.map((att) => (
                  <span
                    key={att.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs"
                    style={{
                      backgroundColor: theme.chipBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <span className="max-w-[140px] truncate font-medium">{att.name}</span>
                    <span className="font-mono text-[10px]" style={{ color: theme.secondaryText }}>
                      {formatBytes(att.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachments((p) => p.filter((x) => x.id !== att.id))}
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2.5">
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,.txt,.md,.csv,.json,.ts,.tsx,.js,.py,.sql,.log"
                onChange={(e) => void handleFiles(e.target.files)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach file"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/14 transition-colors hover:border-[#22D3EE]"
                style={{ backgroundColor: theme.inputBg, color: theme.primaryText }}
              >
                <Paperclip className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
              </button>

              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message NOVA AI... (Ctrl/Cmd + Enter to stream)"
                className="min-w-0 flex-1 resize-none rounded-xl border border-white/14 px-3.5 py-2.5 text-sm placeholder:text-slate-400 focus:border-[#22D3EE] focus:outline-none"
                style={{ backgroundColor: theme.inputBg, color: theme.primaryText }}
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopStreaming}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/75 px-4 text-sm font-semibold text-rose-200 hover:bg-rose-900/75"
                >
                  <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && attachments.length === 0}
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-45"
                  style={{ background: theme.ctaStyle }}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Stream</span>
                </button>
              )}
            </div>
          </form>
        </section>
      </div>

      {evalTarget && (
        <QualityEvaluatorPanel
          open={Boolean(evalTarget)}
          onClose={() => setEvalTarget(null)}
          targetLabel="Chat Studio Response"
          sourcePrompt={evalTarget.prompt}
          evaluatedText={evalTarget.output}
          generatorModelId={evalTarget.model}
          userToken={userToken}
          preferences={preferences}
          themeId={theme.id}
          onRequestRevision={(revPrompt) => void sendMessage(revPrompt)}
        />
      )}
    </div>
  );
}
