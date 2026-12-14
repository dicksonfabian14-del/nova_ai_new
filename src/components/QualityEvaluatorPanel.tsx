import { useState, useEffect } from 'react';
import { ShieldCheck, RefreshCw, AlertTriangle, X, RotateCcw, Info } from 'lucide-react';
import type { QualityEvaluationRecord, RoleModelPreferences, ThemeId } from '../types/nova';
import { TOOL_THEMES } from '../styles/toolThemes';

interface QualityEvaluatorPanelProps {
  open: boolean;
  onClose: () => void;
  targetLabel: string;
  sourcePrompt: string;
  evaluatedText: string;
  generatorModelId?: string;
  userToken: string | null;
  preferences?: RoleModelPreferences;
  themeId?: ThemeId;
  onRequestRevision?: (revisionPrompt: string) => void;
}

export function QualityEvaluatorPanel({
  open,
  onClose,
  targetLabel,
  sourcePrompt,
  evaluatedText,
  generatorModelId,
  userToken,
  preferences,
  themeId = 'saturn',
  onRequestRevision,
}: QualityEvaluatorPanelProps) {
  const theme = TOOL_THEMES[themeId];
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<QualityEvaluationRecord | null>(null);

  const runEvaluation = async () => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userToken) headers.Authorization = `Bearer ${userToken}`;
      const res = await fetch('/api/quality/evaluate', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          targetLabel,
          sourcePrompt,
          evaluatedText,
          generatorModelId,
          preferences,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Quality evaluation failed.');
      setEvaluation(data.evaluation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate response.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && evaluatedText.trim()) {
      setEvaluation(null);
      void runEvaluation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, evaluatedText]);

  if (!open) return null;

  const badgeClass = (rating: 'Strong' | 'Adequate' | 'Weak') =>
    rating === 'Strong'
      ? 'bg-emerald-950/70 text-emerald-300 border-emerald-500/40'
      : rating === 'Adequate'
        ? 'bg-sky-950/70 text-sky-300 border-sky-500/40'
        : 'bg-amber-950/70 text-amber-300 border-amber-500/40';

  const dimList = evaluation
    ? [
        { label: 'Accuracy', data: evaluation.dimensions.accuracy },
        { label: 'Relevance', data: evaluation.dimensions.relevance },
        { label: 'Completeness', data: evaluation.dimensions.completeness },
        { label: 'Instruction Adherence', data: evaluation.dimensions.instructionAdherence },
        { label: 'Source Quality', data: evaluation.dimensions.sourceQuality },
        { label: 'Consistency', data: evaluation.dimensions.consistency },
      ]
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="NOVA Quality Evaluator"
    >
      <button
        type="button"
        aria-label="Close evaluator"
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
      />

      <div
        className="relative z-10 max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border p-6 shadow-[0_28px_70px_-18px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        style={{
          background: theme.panelBg,
          borderColor: theme.cardBorder,
          color: theme.primaryText,
        }}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/12 pb-4">
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white"
              style={{ background: theme.ctaStyle }}
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold" style={{ color: theme.primaryText }}>
                NOVA Quality Evaluator
              </h2>
              <p className="text-xs" style={{ color: theme.secondaryText }}>
                Independent qualitative inspection of {targetLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/10"
            style={{ color: theme.primaryText }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <RefreshCw className="h-7 w-7 animate-spin" style={{ color: theme.accentHex }} aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold" style={{ color: theme.primaryText }}>
                Running verification model review...
              </p>
              <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                Checking accuracy, completeness, instruction adherence, and consistency.
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/70 p-3.5 text-xs text-rose-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {evaluation && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/12 bg-white/5 p-4">
                <div>
                  <p className="text-xs font-semibold" style={{ color: theme.secondaryText }}>
                    Review Verdict
                  </p>
                  <p className="mt-0.5 font-display text-base font-bold" style={{ color: theme.primaryText }}>
                    {evaluation.overallStatus}
                  </p>
                </div>
                <div className="text-right font-mono text-[11px]" style={{ color: theme.secondaryText }}>
                  <p>Generator: {evaluation.generatorModelId}</p>
                  <p>Reviewer: {evaluation.reviewerModelId}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {dimList.map((d) => (
                  <div key={d.label} className="rounded-2xl border border-white/10 bg-[#070B18]/85 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: theme.primaryText }}>
                        {d.label}
                      </span>
                      <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${badgeClass(d.data.rating)}`}>
                        {d.data.rating}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: theme.secondaryText }}>
                      {d.data.note}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-950/40 p-3.5 text-xs text-amber-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                <div>
                  <p className="font-bold">Evaluation Scope &amp; Limitations</p>
                  <p className="mt-0.5 leading-relaxed">{evaluation.limitations}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/12 pt-4">
                <button
                  type="button"
                  onClick={() => void runEvaluation()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/6 px-4 py-2 text-xs font-semibold hover:bg-white/12"
                  style={{ color: theme.primaryText }}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Re-evaluate</span>
                </button>

                {onRequestRevision && (
                  <button
                    type="button"
                    onClick={() => {
                      onRequestRevision(evaluation.revisionPrompt);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs hover:brightness-110"
                    style={{ background: theme.ctaStyle }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Apply Revision &amp; Regenerate</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
