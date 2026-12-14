import { useState, useRef, type FormEvent } from 'react';
import { Download, Eye, Sparkles, Upload, AlertTriangle, RefreshCw, Info } from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  AiExecutionMeta,
  AttachmentItem,
  ModelRegistryEntry,
  RoleModelPreferences,
} from '../../types/nova';
import { readFileAsAttachment } from '../../utils/fileReader';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { ModelSelector } from '../ModelSelector';

interface ImageStudioProps {
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  preferences?: RoleModelPreferences;
  onUpdatePreferences?: (prefs: RoleModelPreferences) => void;
  initialPrompt?: string;
}

interface GeneratedVectorResult {
  title: string;
  artDirection: string;
  palette: string[];
  svgMarkup: string;
}

export function ImageStudio({
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  initialPrompt = '',
}: ImageStudioProps) {
  const theme = useNovaTheme('tanzanite');
  const [mode, setMode] = useState<'compose' | 'analyze'>('compose');
  const [prompt, setPrompt] = useState(
    initialPrompt ||
      'Create a luminous geometric architectural pavilion beside coastal cliffs at dawn with glass cantilevers.'
  );
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [style, setStyle] = useState('Luminous Futuristic Architecture');
  const [uploadedImage, setUploadedImage] = useState<AttachmentItem | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [vectorResult, setVectorResult] = useState<GeneratedVectorResult | null>(null);
  const [analysisText, setAnalysisText] = useState<string | null>(null);
  const [execMeta, setExecMeta] = useState<AiExecutionMeta | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const rasterModel = models.find((m) => m.capabilities.includes('image-raster'));

  const handleUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const att = await readFileAsAttachment(file);
    setUploadedImage(att);
    setPreviewUrl(URL.createObjectURL(file));
    setMode('analyze');
  };

  const handleRun = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/nova/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolId: 'image',
          modelId: selectedModelId,
          preferences,
          prompt,
          options: { mode, aspectRatio, style },
          attachments: mode === 'analyze' && uploadedImage ? [uploadedImage] : [],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Image Studio operation failed.');
      setExecMeta(data.executionMeta || null);

      if (mode === 'analyze') {
        setAnalysisText(data.result.analysis);
      } else {
        setVectorResult(data.result);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process visual request.');
    } finally {
      setIsLoading(false);
    }
  };

  const downloadSvg = () => {
    if (!vectorResult?.svgMarkup) return;
    const blob = new Blob([vectorResult.svgMarkup], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${vectorResult.title.toLowerCase().replace(/\s+/g, '-') || 'nova-artwork'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      {/* Tanzanite Royal Obsidian Theme */}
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
                className="hidden h-14 w-20 shrink-0 overflow-hidden rounded-xl border sm:block"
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
                Image Studio
              </h1>
              <p className="mt-0.5 text-sm" style={{ color: theme.secondaryText }}>
                Vector composition synthesis, palette engineering, and multimodal vision critique.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ModelSelector
              models={models}
              selectedModelId={selectedModelId}
              onSelectModel={onSelectModel}
              preferences={preferences}
              onUpdatePreferences={onUpdatePreferences}
              requiredCapability="image-svg"
              accentHex={theme.accentHex}
              compact
            />

            <div
              className="flex rounded-xl border p-1"
              style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
            >
              <button
                type="button"
                onClick={() => setMode('compose')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: mode === 'compose' ? theme.chipBg : 'transparent',
                  color: mode === 'compose' ? theme.primaryText : theme.secondaryText,
                }}
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                <span>Vector Concept</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('analyze')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: mode === 'analyze' ? theme.chipBg : 'transparent',
                  color: mode === 'analyze' ? theme.primaryText : theme.secondaryText,
                }}
              >
                <Eye className="h-3.5 w-3.5" style={{ color: theme.secondaryAccentHex }} aria-hidden="true" />
                <span>Vision Critique</span>
              </button>
            </div>
          </div>
        </div>

        {/* Honest Paid-Tier Raster Notice */}
        {rasterModel && rasterModel.availability === 'requires_paid_key' && (
          <div
            className="relative z-10 mt-4 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs backdrop-blur-md"
            style={{
              backgroundColor: theme.panelBg,
              borderColor: theme.chipBorder,
              color: theme.secondaryText,
            }}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: theme.accentHex }} aria-hidden="true" />
            <span>
              <strong style={{ color: theme.primaryText }}>Active capabilities:</strong> Vector Scene Composition &amp; Vision Critique run
              live via Gemini 4 Hydrogen. Photorealistic raster diffusion (
              <code className="font-mono text-[#A5B4FC]">{rasterModel.id}</code>) requires a billing-enabled API
              key.
            </span>
          </div>
        )}

        <div className="relative z-10 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form onSubmit={handleRun} className="space-y-4 lg:col-span-5">
            {mode === 'compose' ? (
              <>
                <div>
                  <label
                    htmlFor="img-style"
                    className="block text-xs font-semibold"
                    style={{ color: theme.secondaryText }}
                  >
                    Visual Direction
                  </label>
                  <select
                    id="img-style"
                    value={style}
                    onChange={(e) => setStyle(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm font-medium focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option>Luminous Futuristic Architecture</option>
                    <option>Atmospheric Landscape &amp; Horizon</option>
                    <option>Precision Technical Isometric</option>
                    <option>Editorial Minimalist Poster</option>
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold" style={{ color: theme.secondaryText }}>
                    Aspect Ratio
                  </span>
                  <div className="mt-1.5 grid grid-cols-4 gap-2">
                    {['16:9', '4:3', '1:1', '9:16'].map((ratio) => {
                      const active = aspectRatio === ratio;
                      return (
                        <button
                          key={ratio}
                          type="button"
                          onClick={() => setAspectRatio(ratio)}
                          className="rounded-xl border py-2 font-mono text-xs font-semibold transition-colors"
                          style={{
                            backgroundColor: active ? theme.chipBg : theme.inputBg,
                            borderColor: active ? theme.accentHex : theme.cardBorder,
                            color: active ? theme.primaryText : theme.secondaryText,
                          }}
                        >
                          {ratio}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleUpload(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed p-5 text-sm font-semibold hover:brightness-110"
                  style={{
                    backgroundColor: theme.panelBg,
                    borderColor: theme.accentHex,
                    color: theme.primaryText,
                  }}
                >
                  <Upload className="h-4 w-4" style={{ color: theme.accentHex }} aria-hidden="true" />
                  <span>
                    {uploadedImage
                      ? `Loaded: ${uploadedImage.name}`
                      : 'Upload Image for Vision Critique'}
                  </span>
                </button>
              </div>
            )}

            <div>
              <label
                htmlFor="img-prompt"
                className="block text-xs font-semibold"
                style={{ color: theme.secondaryText }}
              >
                {mode === 'compose' ? 'Scene Prompt' : 'Inspection Question'}
              </label>
              <textarea
                id="img-prompt"
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="mt-1.5 w-full rounded-xl border p-3.5 text-sm focus:outline-none"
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
                  <span>Processing Visuals...</span>
                </>
              ) : (
                <span>{mode === 'compose' ? 'Synthesize Vector Composition' : 'Analyze Image'}</span>
              )}
            </button>

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3 text-xs text-rose-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </form>

          <div
            className="rounded-2xl border p-5 backdrop-blur-md lg:col-span-7"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            {execMeta && (
              <p
                className="mb-3 font-mono text-[11px] tabular-nums"
                style={{ color: theme.secondaryText }}
              >
                Model: {execMeta.actualModelId} · {execMeta.latencyMs} ms
              </p>
            )}

            {mode === 'compose' ? (
              vectorResult ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-lg font-bold" style={{ color: theme.primaryText }}>
                        {vectorResult.title}
                      </h2>
                      <p className="text-xs" style={{ color: theme.secondaryText }}>
                        {vectorResult.artDirection}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadSvg}
                      className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold"
                      style={{
                        backgroundColor: theme.chipBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <Download className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                      <span>Export SVG</span>
                    </button>
                  </div>

                  <div
                    className="overflow-hidden rounded-xl border p-2"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                    }}
                    dangerouslySetInnerHTML={{ __html: vectorResult.svgMarkup }}
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                      Palette:
                    </span>
                    {vectorResult.palette.map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs"
                        style={{
                          backgroundColor: theme.inputBg,
                          borderColor: theme.chipBorder,
                          color: theme.primaryText,
                        }}
                      >
                        <span
                          className="inline-block h-3 w-3 rounded-sm border border-white/25"
                          style={{ backgroundColor: hex }}
                        />
                        {hex}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex h-full min-h-[300px] flex-col items-center justify-center text-center">
                  <Sparkles className="h-8 w-8" style={{ color: theme.accentHex }} aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold" style={{ color: theme.primaryText }}>
                    Visual Composition Stage
                  </p>
                  <p className="mt-1 max-w-sm text-xs" style={{ color: theme.secondaryText }}>
                    Generate crisp, exportable SVG vector artwork with curated palettes and art
                    direction specs.
                  </p>
                </div>
              )
            ) : (
              <div className="space-y-4">
                {previewUrl && (
                  <img
                    src={previewUrl}
                    alt="Uploaded visual preview"
                    className="max-h-64 w-full rounded-xl object-contain"
                    style={{ backgroundColor: theme.inputBg }}
                  />
                )}
                {analysisText ? (
                  <div
                    className="whitespace-pre-wrap text-sm leading-relaxed"
                    style={{ color: theme.primaryText }}
                  >
                    {analysisText}
                  </div>
                ) : (
                  <p className="py-12 text-center text-xs" style={{ color: theme.secondaryText }}>
                    Upload an image to inspect composition, lighting, color balance, and design
                    recommendations.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
