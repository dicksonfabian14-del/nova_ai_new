import { useState, useRef, useEffect, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  RefreshCw,
  Upload,
  AlertTriangle,
  Info,
  ShieldCheck,
  FolderPlus,
} from 'lucide-react';
import { getToolById } from '../../data/tools';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  AiExecutionMeta,
  AttachmentItem,
  ModelRegistryEntry,
  RoleModelPreferences,
  WorkspaceProject,
} from '../../types/nova';
import { readFileAsAttachment } from '../../utils/fileReader';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { ModelSelector } from '../ModelSelector';
import { QualityEvaluatorPanel } from '../QualityEvaluatorPanel';

interface ResearchCodeDocStudioProps {
  toolId: 'document' | 'code' | 'research' | 'translation' | 'writing' | 'summarizer';
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  preferences?: RoleModelPreferences;
  onUpdatePreferences?: (prefs: RoleModelPreferences) => void;
  userToken?: string | null;
  initialPrompt?: string;
  initialAttachments?: AttachmentItem[];
}

export function ResearchCodeDocStudio({
  toolId,
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  userToken = null,
  initialPrompt = '',
  initialAttachments = [],
}: ResearchCodeDocStudioProps) {
  const tool = getToolById(toolId);
  const theme = useNovaTheme(tool.themeId);
  const [prompt, setPrompt] = useState(initialPrompt || tool.samplePrompt);
  const [attachments, setAttachments] = useState<AttachmentItem[]>(initialAttachments);
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [output, setOutput] = useState<string | null>(null);
  const [sources, setSources] = useState<{ title: string; uri: string }[]>([]);
  const [execMeta, setExecMeta] = useState<AiExecutionMeta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [evalOpen, setEvalOpen] = useState(false);
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPrompt(initialPrompt || tool.samplePrompt);
    setOutput(null);
    setSources([]);
    setExecMeta(null);
    setError(null);

    if (toolId === 'document') {
      setOptionA('Technical Proposal');
      setOptionB('Executive');
    } else if (toolId === 'code') {
      setOptionA('TypeScript');
      setOptionB('Generate & Architect');
    } else if (toolId === 'research') {
      setOptionA('Comprehensive Web Investigation');
      setOptionB('Live Web');
    } else if (toolId === 'translation') {
      setOptionA('Swahili');
      setOptionB('Natural & Culturally Accurate');
    } else if (toolId === 'writing') {
      setOptionA('Draft & Refine');
      setOptionB('Editorial Brief');
    } else if (toolId === 'summarizer') {
      setOptionA('Executive Takeaways');
      setOptionB('Concise');
    }
  }, [toolId, initialPrompt, tool.samplePrompt]);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const loaded = await Promise.all(Array.from(files).slice(0, 3).map(readFileAsAttachment));
    setAttachments(loaded);
  };

  useEffect(() => {
    if (!userToken) return;
    fetch('/api/workspace/projects', {
      headers: { Authorization: `Bearer ${userToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.projects) setProjects(d.projects.filter((p: WorkspaceProject) => !p.archived));
      })
      .catch(() => {});
  }, [userToken]);

  const executePrompt = async (customPrompt?: string) => {
    const activePrompt = customPrompt ?? prompt;
    if (!activePrompt.trim() && attachments.length === 0) return;
    setIsLoading(true);
    setError(null);
    setSavedToast(null);

    const optionsMap: Record<string, Record<string, string>> = {
      document: { docType: optionA, tone: optionB },
      code: { language: optionA, task: optionB },
      research: { depth: optionA },
      translation: { targetLang: optionA, register: optionB },
      writing: { mode: optionA, format: optionB },
      summarizer: { format: optionA },
    };

    try {
      const res = await fetch('/api/nova/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId,
          modelId: selectedModelId,
          prompt: activePrompt,
          options: optionsMap[toolId] || {},
          attachments,
          preferences,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Execution failed.');
      setExecMeta(data.executionMeta || null);

      if (toolId === 'research') {
        setOutput(data.result.markdown);
        setSources(data.result.sources || []);
      } else {
        setOutput(data.result.text);
        setSources([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process request.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRun = async (e: FormEvent) => {
    e.preventDefault();
    await executePrompt();
  };

  const handleSaveToProject = async (projectId: string) => {
    if (!userToken || !output || !projectId) return;
    const res = await fetch(`/api/workspace/projects/${projectId}/documents`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({
        title: `${tool.name}: ${prompt.slice(0, 48)}`,
        content: output,
        sourceTool: toolId,
        modelId: execMeta?.actualModelId,
      }),
    });
    if (res.ok) {
      setSavedToast('Saved document to project.');
    }
  };

  const handleCopy = async () => {
    if (!output) return;
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleDownload = () => {
    if (!output) return;
    const blob = new Blob([output], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nova-${toolId}-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const wordCount = output ? output.trim().split(/\s+/).filter(Boolean).length : 0;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Dynamic Per-Tool Dark Theme: Nyegere (Code), Saturn (Research), Solar Corona (Doc/Summary), Tanzanite (Writing), Aurora (Translation) */}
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
          <div className="flex items-center gap-4">
            {theme.watermarkSrc && (
              <div
                className="hidden h-14 w-24 shrink-0 overflow-hidden rounded-xl border sm:block"
                style={{ borderColor: theme.cardBorder, backgroundColor: theme.inputBg }}
              >
                <img
                  src={theme.watermarkSrc}
                  alt={theme.watermarkAlt}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </p>
              <h1 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
                {tool.name}
              </h1>
              <p className="mt-0.5 text-sm" style={{ color: theme.secondaryText }}>
                {tool.shortDesc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ModelSelector
              models={models}
              selectedModelId={selectedModelId}
              onSelectModel={onSelectModel}
              preferences={preferences}
              onUpdatePreferences={onUpdatePreferences}
              requiredCapability={tool.requiredCapability}
              accentHex={theme.accentHex}
              compact
            />

            <input
              ref={fileRef}
              type="file"
              accept=".txt,.md,.csv,.json,.ts,.tsx,.js,.py,.sql,.log"
              onChange={(e) => void handleFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors hover:brightness-110"
              style={{
                backgroundColor: theme.panelBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <Upload className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>{attachments.length > 0 ? attachments[0].name : 'Attach Source File'}</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleRun} className="space-y-4 lg:col-span-5">
            {/* Tool-specific calibration selectors */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {toolId === 'document' && (
                <>
                  <select
                    aria-label="Document Type"
                    value={optionA}
                    onChange={(e) => setOptionA(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Technical Proposal</option>
                    <option>Executive Brief</option>
                    <option>Product Requirements Spec</option>
                    <option>Investor Memorandum</option>
                  </select>
                  <select
                    aria-label="Document Tone"
                    value={optionB}
                    onChange={(e) => setOptionB(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Executive</option>
                    <option>Academic</option>
                    <option>Direct &amp; Operational</option>
                  </select>
                </>
              )}

              {toolId === 'code' && (
                <>
                  <select
                    aria-label="Programming Language"
                    value={optionA}
                    onChange={(e) => setOptionA(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>TypeScript</option>
                    <option>Python</option>
                    <option>React + Tailwind</option>
                    <option>SQL (PostgreSQL)</option>
                    <option>Rust</option>
                    <option>Go</option>
                  </select>
                  <select
                    aria-label="Code Task"
                    value={optionB}
                    onChange={(e) => setOptionB(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Generate &amp; Architect</option>
                    <option>Debug &amp; Harden</option>
                    <option>Refactor for Performance</option>
                    <option>Explain Step-by-Step</option>
                  </select>
                </>
              )}

              {toolId === 'research' && (
                <select
                  aria-label="Research Depth"
                  value={optionA}
                  onChange={(e) => setOptionA(e.target.value)}
                  className="rounded-xl border px-3 py-2 text-xs font-semibold sm:col-span-2 focus:outline-none"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.chipBorder,
                    color: theme.primaryText,
                  }}
                >
                  <option>Comprehensive Web Investigation</option>
                  <option>Rapid Landscape Scan</option>
                  <option>Competitive &amp; Technical Benchmark</option>
                </select>
              )}

              {toolId === 'translation' && (
                <>
                  <select
                    aria-label="Target Language"
                    value={optionA}
                    onChange={(e) => setOptionA(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Swahili</option>
                    <option>French</option>
                    <option>Arabic</option>
                    <option>Spanish</option>
                    <option>Portuguese</option>
                    <option>German</option>
                    <option>Japanese</option>
                    <option>Mandarin Chinese</option>
                    <option>English</option>
                  </select>
                  <select
                    aria-label="Register"
                    value={optionB}
                    onChange={(e) => setOptionB(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Natural &amp; Culturally Accurate</option>
                    <option>Formal Diplomatic</option>
                    <option>Technical &amp; Literal</option>
                  </select>
                </>
              )}

              {toolId === 'writing' && (
                <>
                  <select
                    aria-label="Writing Mode"
                    value={optionA}
                    onChange={(e) => setOptionA(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Draft &amp; Refine</option>
                    <option>Polish Clarity &amp; Rhythm</option>
                    <option>Expand Argument</option>
                    <option>Make Concise</option>
                  </select>
                  <select
                    aria-label="Format"
                    value={optionB}
                    onChange={(e) => setOptionB(e.target.value)}
                    className="rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Editorial Brief</option>
                    <option>Executive Email</option>
                    <option>Keynote Essay</option>
                  </select>
                </>
              )}

              {toolId === 'summarizer' && (
                <select
                  aria-label="Summary Format"
                  value={optionA}
                  onChange={(e) => setOptionA(e.target.value)}
                  className="rounded-xl border px-3 py-2 text-xs font-semibold sm:col-span-2 focus:outline-none"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.chipBorder,
                    color: theme.primaryText,
                  }}
                >
                  <option>Executive Takeaways</option>
                  <option>Action Items &amp; Decisions</option>
                  <option>Bullet Breakdown</option>
                  <option>One-Paragraph TL;DR</option>
                </select>
              )}
            </div>

            <div>
              <label
                htmlFor="studio-input"
                className="block text-xs font-semibold"
                style={{ color: theme.secondaryText }}
              >
                Input Prompt or Source Text
              </label>
              <textarea
                id="studio-input"
                rows={8}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border p-4 text-sm leading-relaxed focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-55"
              style={{ background: theme.ctaStyle }}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Running {tool.name}...</span>
                </>
              ) : (
                <span>Execute {tool.name}</span>
              )}
            </button>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Output Panel */}
          <div
            className="flex flex-col rounded-2xl border p-5 sm:p-6 backdrop-blur-md lg:col-span-7"
            style={{
              backgroundColor: theme.panelBg,
              borderColor: theme.cardBorder,
            }}
          >
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: theme.cardBorder }}
            >
              <div className="space-y-0.5">
                <span
                  className="block font-mono text-xs tabular-nums"
                  style={{ color: theme.secondaryText }}
                >
                  {output ? `${wordCount} words generated` : 'Output Stage'}
                  {execMeta ? ` · ${execMeta.actualModelId} · ${execMeta.latencyMs} ms` : ''}
                </span>
              </div>

              {output && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEvalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: theme.chipBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <ShieldCheck className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                    <span>Evaluate</span>
                  </button>
                  {userToken && projects.length > 0 && (
                    <select
                      aria-label="Save to Workspace Project"
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) void handleSaveToProject(e.target.value);
                      }}
                      className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <option value="">Save to Project...</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: theme.chipBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: theme.chipBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <Download
                      className="h-3.5 w-3.5"
                      style={{ color: theme.accentHex }}
                      aria-hidden="true"
                    />
                    <span>Export MD</span>
                  </button>
                </div>
              )}
            </div>

            {savedToast && (
              <p className="mt-2 flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/65 px-3 py-1.5 text-xs text-emerald-200">
                <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savedToast}</span>
              </p>
            )}

            {execMeta?.fallbackUsed && execMeta.fallbackReason && (
              <p className="mt-3 flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/65 px-3 py-2 text-[11px] text-amber-200">
                <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Fallback active: {execMeta.fallbackReason}</span>
              </p>
            )}

            {output ? (
              <div className="mt-4 flex-1 space-y-5 overflow-y-auto">
                <div
                  className={`whitespace-pre-wrap text-sm leading-relaxed ${
                    toolId === 'code' ? 'font-mono text-xs' : ''
                  }`}
                  style={{ color: theme.primaryText }}
                >
                  {output}
                </div>

                {sources.length > 0 && (
                  <div className="border-t pt-4" style={{ borderColor: theme.cardBorder }}>
                    <p className="text-xs font-bold" style={{ color: theme.primaryText }}>
                      Verified Web Sources
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {sources.map((src, i) => (
                        <a
                          key={`${src.uri}-${i}`}
                          href={src.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium hover:brightness-110"
                          style={{
                            backgroundColor: theme.chipBg,
                            borderColor: theme.chipBorder,
                            color: theme.primaryText,
                          }}
                        >
                          <span className="truncate">{src.title}</span>
                          <ExternalLink
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: theme.accentHex }}
                            aria-hidden="true"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center text-center">
                <p className="text-sm font-semibold" style={{ color: theme.primaryText }}>
                  {tool.name} Ready
                </p>
                <p className="mt-1 max-w-sm text-xs" style={{ color: theme.secondaryText }}>
                  Configure parameters on the left and run to generate structured output.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {output && (
        <QualityEvaluatorPanel
          open={evalOpen}
          onClose={() => setEvalOpen(false)}
          targetLabel={`${tool.name} Deliverable`}
          sourcePrompt={prompt}
          evaluatedText={output}
          generatorModelId={execMeta?.actualModelId}
          userToken={userToken}
          preferences={preferences}
          themeId={theme.id}
          onRequestRevision={(revPrompt) => {
            const combined = `${prompt}\n\nRevision Directives:\n${revPrompt}`;
            setPrompt(combined);
            void executePrompt(combined);
          }}
        />
      )}
    </div>
  );
}
