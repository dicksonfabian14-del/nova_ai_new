import { useState, useRef, type FormEvent } from 'react';
import { Upload, BarChart3, FolderSearch, RefreshCw, AlertTriangle, X, Info } from 'lucide-react';
import { getToolById } from '../../data/tools';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  AiExecutionMeta,
  AttachmentItem,
  DataAnalysisResult,
  ModelRegistryEntry,
  RoleModelPreferences,
} from '../../types/nova';
import { readFileAsAttachment, formatBytes } from '../../utils/fileReader';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { ModelSelector } from '../ModelSelector';

interface DataFileStudioProps {
  mode: 'data' | 'file';
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  preferences?: RoleModelPreferences;
  onUpdatePreferences?: (prefs: RoleModelPreferences) => void;
  initialPrompt?: string;
  initialAttachments?: AttachmentItem[];
}

export function DataFileStudio({
  mode,
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  initialPrompt = '',
  initialAttachments = [],
}: DataFileStudioProps) {
  const tool = getToolById(mode);
  const theme = useNovaTheme(tool.themeId);
  const [prompt, setPrompt] = useState(initialPrompt || tool.samplePrompt);
  const [attachments, setAttachments] = useState<AttachmentItem[]>(initialAttachments);
  const [dataResult, setDataResult] = useState<DataAnalysisResult | null>(null);
  const [fileReport, setFileReport] = useState<string | null>(null);
  const [execMeta, setExecMeta] = useState<AiExecutionMeta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files) return;
    const loaded = await Promise.all(Array.from(files).slice(0, 4).map(readFileAsAttachment));
    setAttachments((prev) => [...prev, ...loaded].slice(0, 4));
  };

  const handleRun = async (e: FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() && attachments.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/nova/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: mode,
          modelId: selectedModelId,
          preferences,
          prompt,
          attachments,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Analysis failed.');
      setExecMeta(data.executionMeta || null);
      if (mode === 'data') {
        setDataResult(data.result);
      } else {
        setFileReport(data.result.text);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete analysis.');
    } finally {
      setIsLoading(false);
    }
  };

  const maxSeriesVal = dataResult?.series?.length
    ? Math.max(...dataResult.series.map((s) => s.value), 1)
    : 1;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Quantum Titanium Grid — Telemetry Amber & Obsidian Precision */}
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: theme.chipBg,
                borderColor: theme.chipBorder,
                color: theme.accentHex,
              }}
            >
              {mode === 'data' ? (
                <BarChart3 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <FolderSearch className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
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
              <p className="text-sm" style={{ color: theme.secondaryText }}>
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
              requiredCapability={mode === 'data' ? 'reasoning' : 'vision'}
              accentHex={theme.accentHex}
              compact
            />

            <input
              ref={fileRef}
              type="file"
              multiple
              accept={
                mode === 'data'
                  ? '.csv,.json,.txt'
                  : 'image/*,.txt,.md,.csv,.json,.ts,.tsx,.js,.py,.sql,.log'
              }
              onChange={(e) => void handleFiles(e.target.files)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors hover:brightness-110"
              style={{
                backgroundColor: theme.panelBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <Upload className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>{mode === 'data' ? 'Upload CSV / JSON' : 'Upload File'}</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleRun} className="space-y-4 lg:col-span-5">
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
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

            <div>
              <label
                htmlFor="data-file-input"
                className="block text-xs font-semibold"
                style={{ color: theme.secondaryText }}
              >
                {mode === 'data' ? 'Dataset or Quantitative Question' : 'File Inspection Directive'}
              </label>
              <textarea
                id="data-file-input"
                rows={8}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border p-4 font-mono text-xs leading-relaxed focus:outline-none"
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
                  <span>Analyzing...</span>
                </>
              ) : (
                <span>{mode === 'data' ? 'Analyze Dataset & Plot' : 'Inspect Files'}</span>
              )}
            </button>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </form>

          {/* Output Stage */}
          <div
            className="rounded-2xl border p-5 sm:p-6 backdrop-blur-md lg:col-span-7"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            {execMeta && (
              <div className="mb-4 space-y-2 border-b pb-3" style={{ borderColor: theme.cardBorder }}>
                <p
                  className="font-mono text-[11px] tabular-nums"
                  style={{ color: theme.secondaryText }}
                >
                  Model: {execMeta.actualModelId} ({execMeta.providerName}) · {execMeta.latencyMs} ms
                </p>
                {execMeta.fallbackUsed && execMeta.fallbackReason && (
                  <p className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/65 px-2.5 py-1.5 text-[11px] text-amber-200">
                    <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Fallback active: {execMeta.fallbackReason}</span>
                  </p>
                )}
              </div>
            )}

            {mode === 'data' ? (
              dataResult ? (
                <div className="space-y-6">
                  <p className="text-sm leading-relaxed" style={{ color: theme.primaryText }}>
                    {dataResult.overview}
                  </p>

                  {/* KPI Row */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {dataResult.metrics.map((m, i) => (
                      <div
                        key={`${m.label}-${i}`}
                        className="rounded-xl border p-3.5"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                        }}
                      >
                        <p className="text-[11px] font-semibold" style={{ color: theme.secondaryText }}>
                          {m.label}
                        </p>
                        <p
                          className="mt-1 font-mono text-lg font-bold tabular-nums"
                          style={{ color: theme.primaryText }}
                        >
                          {m.value}
                        </p>
                        {m.delta && (
                          <p
                            className="mt-0.5 font-mono text-[11px] font-medium"
                            style={{ color: theme.accentHex }}
                          >
                            {m.delta}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Telemetry Amber SVG Bar Chart */}
                  {dataResult.series.length > 0 && (
                    <div
                      className="rounded-2xl border p-4"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                      }}
                    >
                      <p className="text-xs font-bold" style={{ color: theme.primaryText }}>
                        {dataResult.chartTitle}
                      </p>
                      <div
                        className="mt-4 flex h-44 items-end gap-3 border-b pb-2"
                        style={{ borderColor: theme.chipBorder }}
                      >
                        {dataResult.series.map((point, idx) => {
                          const heightPct = Math.max(8, Math.round((point.value / maxSeriesVal) * 100));
                          return (
                            <div
                              key={`${point.label}-${idx}`}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                            >
                              <span
                                className="font-mono text-[10px] font-semibold tabular-nums"
                                style={{ color: theme.primaryText }}
                              >
                                {point.value.toLocaleString()}
                              </span>
                              <div
                                className="w-full max-w-[44px] rounded-t-lg transition-all duration-300"
                                style={{
                                  height: `${heightPct}%`,
                                  background: `linear-gradient(to top, ${theme.secondaryAccentHex}, ${theme.accentHex})`,
                                }}
                              />
                              <span
                                className="max-w-full truncate font-mono text-[10px]"
                                style={{ color: theme.secondaryText }}
                              >
                                {point.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <h3 className="text-xs font-bold" style={{ color: theme.primaryText }}>
                        Key Findings
                      </h3>
                      <ul
                        className="mt-2 space-y-1.5 text-xs leading-relaxed"
                        style={{ color: theme.secondaryText }}
                      >
                        {dataResult.findings.map((f, i) => (
                          <li key={i}>• {f}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-xs font-bold" style={{ color: theme.primaryText }}>
                        Recommendations
                      </h3>
                      <ul
                        className="mt-2 space-y-1.5 text-xs leading-relaxed"
                        style={{ color: theme.secondaryText }}
                      >
                        {dataResult.recommendations.map((r, i) => (
                          <li key={i}>• {r}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                  <BarChart3 className="h-8 w-8" style={{ color: theme.accentHex }} aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold" style={{ color: theme.primaryText }}>
                    Quantitative Telemetry Ready
                  </p>
                  <p className="mt-1 max-w-sm text-xs" style={{ color: theme.secondaryText }}>
                    Paste CSV/JSON data or upload a file to extract KPIs, chart visualizations, and
                    strategic recommendations.
                  </p>
                </div>
              )
            ) : fileReport ? (
              <div
                className="whitespace-pre-wrap text-sm leading-relaxed"
                style={{ color: theme.primaryText }}
              >
                {fileReport}
              </div>
            ) : (
              <div className="flex h-full min-h-[280px] flex-col items-center justify-center text-center">
                <FolderSearch
                  className="h-8 w-8"
                  style={{ color: theme.accentHex }}
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold" style={{ color: theme.primaryText }}>
                  Multimodal File Inspector
                </p>
                <p className="mt-1 max-w-sm text-xs" style={{ color: theme.secondaryText }}>
                  Upload source code, logs, images, or text documents to audit structure and extract
                  actionable insights.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
