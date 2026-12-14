import { useState, useEffect, useRef, type FormEvent } from 'react';
import {
  Bot,
  Play,
  Pause,
  Square,
  RotateCcw,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Download,
  Printer,
  RefreshCw,
  AlertTriangle,
  Clock,
  ShieldCheck,
  StepForward,
} from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  AgentExecutionRecord,
  ModelRegistryEntry,
  RoleModelPreferences,
  WorkspaceProject,
  WorkspaceUser,
} from '../../types/nova';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { ModelSelector } from '../ModelSelector';
import { WorkspaceAuthBanner, WorkspaceAuthGate } from '../WorkspaceAuthGate';
import { QualityEvaluatorPanel } from '../QualityEvaluatorPanel';

interface AgentModeStudioProps {
  models: ModelRegistryEntry[];
  selectedModelId: string;
  onSelectModel: (id: string) => void;
  preferences: RoleModelPreferences;
  onUpdatePreferences: (prefs: RoleModelPreferences) => void;
  userToken: string | null;
  workspaceUser: WorkspaceUser | null;
  onAuthenticated: (token: string, user: WorkspaceUser) => void;
  onSignOut: () => void;
}

const SAMPLE_GOALS = [
  'Research the latest developments in renewable energy, compare three technologies, create a detailed report and export it as PDF.',
  'Audit East African fintech payment rails, compare mobile money vs instant bank settlement, and draft an executive technical brief.',
  'Design a TypeScript rate-limiter utility with tests, benchmark tradeoffs, and summarize deployment safeguards.',
];

export function AgentModeStudio({
  models,
  selectedModelId,
  onSelectModel,
  preferences,
  onUpdatePreferences,
  userToken,
  workspaceUser,
  onAuthenticated,
  onSignOut,
}: AgentModeStudioProps) {
  const theme = useNovaTheme('saturn');
  const [goal, setGoal] = useState(SAMPLE_GOALS[0]);
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [runs, setRuns] = useState<AgentExecutionRecord[]>([]);
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [planning, setPlanning] = useState(false);
  const [stepping, setStepping] = useState(false);
  const [autoRunning, setAutoRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evalOpen, setEvalOpen] = useState(false);
  const autoStopRef = useRef(false);

  const loadAgentData = async () => {
    if (!userToken) return;
    try {
      const [runsRes, projRes] = await Promise.all([
        fetch('/api/agents', { headers: { Authorization: `Bearer ${userToken}` } }),
        fetch('/api/workspace/projects', { headers: { Authorization: `Bearer ${userToken}` } }),
      ]);
      if (runsRes.ok) {
        const rd = await runsRes.json();
        setRuns(rd.runs || []);
        setActiveRunId((prev) => prev || rd.runs?.[0]?.id || null);
      }
      if (projRes.ok) {
        const pd = await projRes.json();
        setProjects((pd.projects || []).filter((p: WorkspaceProject) => !p.archived));
      }
    } catch {
      // Ignore silent preload error
    }
  };

  useEffect(() => {
    void loadAgentData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userToken]);

  if (!userToken || !workspaceUser) {
    return (
      <WorkspaceAuthGate
        themeId={theme.id}
        moduleTitle="NOVA Agent Mode"
        moduleDescription="Plan multi-step goals, inspect live execution timelines, and enforce human approval checkpoints before external or sensitive actions."
        user={workspaceUser}
        onAuthenticated={onAuthenticated}
      />
    );
  }

  const activeRun = runs.find((r) => r.id === activeRunId) ?? runs[0] ?? null;

  const upsertRun = (updated: AgentExecutionRecord) => {
    setRuns((prev) => {
      const exists = prev.some((r) => r.id === updated.id);
      return exists ? prev.map((r) => (r.id === updated.id ? updated : r)) : [updated, ...prev];
    });
    setActiveRunId(updated.id);
  };

  const handlePlan = async (e: FormEvent) => {
    e.preventDefault();
    if (!goal.trim()) return;
    setPlanning(true);
    setError(null);
    try {
      const res = await fetch('/api/agents/plan', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({
          goal,
          projectId: selectedProjectId || null,
          preferences,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to plan agent task.');
      upsertRun(data.run);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to plan task.');
    } finally {
      setPlanning(false);
    }
  };

  const executeSingleStep = async (runId: string): Promise<AgentExecutionRecord | null> => {
    setStepping(true);
    setError(null);
    try {
      const res = await fetch(`/api/agents/${runId}/step`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ preferences }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Step execution failed.');
      upsertRun(data.run);
      return data.run as AgentExecutionRecord;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Step execution error.');
      return null;
    } finally {
      setStepping(false);
    }
  };

  const handleRunUntilGate = async () => {
    if (!activeRun || autoRunning) return;
    autoStopRef.current = false;
    setAutoRunning(true);
    let current: AgentExecutionRecord | null = activeRun;
    let safetyCounter = 0;

    while (
      current &&
      safetyCounter < current.maxSteps &&
      !autoStopRef.current &&
      current.status !== 'completed' &&
      current.status !== 'cancelled' &&
      current.status !== 'paused' &&
      current.status !== 'awaiting_approval' &&
      current.status !== 'failed'
    ) {
      safetyCounter += 1;
      current = await executeSingleStep(current.id);
    }
    setAutoRunning(false);
  };

  const controlRun = async (endpoint: string, body?: Record<string, unknown>) => {
    if (!activeRun) return;
    setError(null);
    if (endpoint === 'pause' || endpoint === 'cancel') {
      autoStopRef.current = true;
      setAutoRunning(false);
    }
    try {
      const res = await fetch(`/api/agents/${activeRun.id}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Agent control action failed.');
      upsertRun(data.run);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Control request failed.');
    }
  };

  const exportMarkdown = () => {
    if (!activeRun?.finalDeliverable) return;
    const blob = new Blob([`# ${activeRun.goal}\n\n${activeRun.finalDeliverable}`], {
      type: 'text/markdown',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nova-agent-report-${activeRun.id}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingApprovalStep = activeRun?.steps.find((s) => s.status === 'awaiting_approval');
  const completedCount = activeRun?.steps.filter((s) => s.status === 'completed').length ?? 0;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Saturn Orbital Abyss Dark Theme */}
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

        {/* Header */}
        <div
          className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-b pb-5"
          style={{ borderColor: theme.cardBorder }}
        >
          <div className="flex items-center gap-3.5">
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
            <span
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-xs"
              style={{ background: theme.ctaStyle }}
            >
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </p>
              <h1 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
                NOVA Agent Mode
              </h1>
              <p className="text-sm" style={{ color: theme.secondaryText }}>
                Goal decomposition, tool &amp; role routing, approval checkpoints, and deliverable synthesis.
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
              accentHex={theme.accentHex}
              compact
            />
            <WorkspaceAuthBanner
              user={workspaceUser}
              onSignOut={onSignOut}
              accentHex={theme.accentHex}
              chipBorder={theme.chipBorder}
              primaryText={theme.primaryText}
              secondaryText={theme.secondaryText}
            />
          </div>
        </div>

        {/* Planner Composer */}
        <form
          onSubmit={handlePlan}
          className="relative z-10 mt-6 rounded-2xl border p-5 backdrop-blur-md"
          style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="agent-goal-input" className="text-xs font-bold" style={{ color: theme.primaryText }}>
              Describe Complex Autonomous Goal
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Link Workspace Project"
                value={selectedProjectId}
                onChange={(e) => setSelectedProjectId(e.target.value)}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              >
                <option value="">No Linked Project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    Save Deliverable to: {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            id="agent-goal-input"
            rows={3}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Describe the objective, constraints, and desired deliverable..."
            className="mt-2.5 w-full rounded-xl border p-3.5 text-sm leading-relaxed focus:outline-none"
            style={{
              backgroundColor: theme.inputBg,
              borderColor: theme.chipBorder,
              color: theme.primaryText,
            }}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {SAMPLE_GOALS.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setGoal(sample)}
                  className="rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors hover:brightness-110"
                  style={{
                    backgroundColor: theme.chipBg,
                    borderColor: theme.chipBorder,
                    color: theme.secondaryText,
                  }}
                >
                  Preset {idx + 1}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={planning || !goal.trim()}
              className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-55"
              style={{ background: theme.ctaStyle }}
            >
              {planning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Decomposing Goal...</span>
                </>
              ) : (
                <span>Create Execution Plan</span>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="relative z-10 mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3.5 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Active Execution Stage + History Sidebar */}
        <div className="relative z-10 mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* History Rail */}
          <aside
            className="rounded-2xl border p-4 backdrop-blur-md lg:col-span-4"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <h2 className="font-display text-sm font-bold" style={{ color: theme.primaryText }}>
              Execution History ({runs.length})
            </h2>
            <div className="mt-3 max-h-[540px] space-y-2 overflow-y-auto pr-1">
              {runs.length === 0 ? (
                <p className="py-8 text-center text-xs" style={{ color: theme.secondaryText }}>
                  Create an execution plan above to launch your first agent workflow.
                </p>
              ) : (
                runs.map((run) => {
                  const selected = activeRun?.id === run.id;
                  return (
                    <button
                      key={run.id}
                      type="button"
                      onClick={() => setActiveRunId(run.id)}
                      className="w-full rounded-xl border p-3 text-left transition-all hover:brightness-110"
                      style={{
                        backgroundColor: selected ? theme.chipBg : theme.inputBg,
                        borderColor: selected ? theme.accentHex : 'rgba(255,255,255,0.08)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase" style={{ color: theme.accentHex }}>
                          {run.status.replace('_', ' ')}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums" style={{ color: theme.secondaryText }}>
                          {run.steps.filter((s) => s.status === 'completed').length}/{run.steps.length} steps
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs font-semibold" style={{ color: theme.primaryText }}>
                        {run.goal}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Active Run Timeline & Deliverable */}
          <div className="space-y-5 lg:col-span-8">
            {activeRun ? (
              <div
                className="space-y-5 rounded-2xl border p-5 sm:p-6 backdrop-blur-md"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/12 pb-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span
                        className="rounded-md px-2 py-0.5 font-mono uppercase"
                        style={{ backgroundColor: theme.chipBg, color: theme.accentHex }}
                      >
                        {activeRun.status.replace('_', ' ')}
                      </span>
                      <span className="font-mono tabular-nums" style={{ color: theme.secondaryText }}>
                        {completedCount} of {activeRun.steps.length} steps completed (cap {activeRun.maxSteps})
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-lg font-bold" style={{ color: theme.primaryText }}>
                      {activeRun.goal}
                    </h2>
                    <p className="mt-1 text-xs" style={{ color: theme.secondaryText }}>
                      Target Outcome: {activeRun.desiredOutcome}
                    </p>
                  </div>

                  {/* Lifecycle Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    {(activeRun.status === 'planned' || activeRun.status === 'running') && (
                      <>
                        <button
                          type="button"
                          disabled={stepping || autoRunning}
                          onClick={() => void handleRunUntilGate()}
                          className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white shadow-xs disabled:opacity-55"
                          style={{ background: theme.ctaStyle }}
                        >
                          {autoRunning ? (
                            <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{autoRunning ? 'Executing...' : 'Run Steps'}</span>
                        </button>

                        <button
                          type="button"
                          disabled={stepping || autoRunning}
                          onClick={() => void executeSingleStep(activeRun.id)}
                          className="inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold disabled:opacity-55"
                          style={{
                            backgroundColor: theme.inputBg,
                            borderColor: theme.chipBorder,
                            color: theme.primaryText,
                          }}
                        >
                          <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Next Step</span>
                        </button>
                      </>
                    )}

                    {(activeRun.status === 'running' || activeRun.status === 'planned') && (
                      <button
                        type="button"
                        onClick={() => void controlRun('pause')}
                        className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-950/65 px-3 py-2 text-xs font-semibold text-amber-200"
                      >
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </button>
                    )}

                    {activeRun.status === 'paused' && (
                      <button
                        type="button"
                        onClick={() => void controlRun('resume')}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/40 bg-emerald-950/65 px-3 py-2 text-xs font-semibold text-emerald-200"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Resume</span>
                      </button>
                    )}

                    {activeRun.status !== 'completed' && activeRun.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => void controlRun('cancel')}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-950/65 px-3 py-2 text-xs font-semibold text-rose-200"
                      >
                        <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Human Approval Checkpoint Gate */}
                {pendingApprovalStep && (
                  <div className="rounded-2xl border border-amber-500/45 bg-amber-950/55 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-2.5">
                        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
                        <div>
                          <p className="text-sm font-bold text-amber-100">
                            Human Approval Checkpoint Required — Step {pendingApprovalStep.index + 1}
                          </p>
                          <p className="mt-0.5 text-xs text-amber-200/90">
                            <strong>{pendingApprovalStep.title}:</strong> {pendingApprovalStep.approvalReason}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await controlRun('approve', {
                              stepId: pendingApprovalStep.id,
                              approved: true,
                            });
                            await executeSingleStep(activeRun.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Approve &amp; Execute Step</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void controlRun('approve', {
                              stepId: pendingApprovalStep.id,
                              approved: false,
                            })
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-500/45 bg-rose-950/80 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-900/75"
                        >
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step Timeline */}
                <div className="space-y-3">
                  {activeRun.steps.map((step) => (
                    <div
                      key={step.id}
                      className="rounded-2xl border p-4"
                      style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="inline-flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs font-bold text-slate-950"
                            style={{ backgroundColor: theme.accentHex }}
                          >
                            {step.index + 1}
                          </span>
                          <span className="font-display text-sm font-bold" style={{ color: theme.primaryText }}>
                            {step.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                          <span
                            className="rounded-md border px-2 py-0.5"
                            style={{
                              backgroundColor: theme.panelBg,
                              borderColor: theme.cardBorder,
                              color: theme.secondaryText,
                            }}
                          >
                            tool:{step.toolId} · role:{step.role}
                          </span>
                          {step.modelId && (
                            <span
                              className="rounded-md border px-2 py-0.5"
                              style={{
                                backgroundColor: theme.chipBg,
                                borderColor: theme.chipBorder,
                                color: theme.accentHex,
                              }}
                            >
                              {step.modelId}
                            </span>
                          )}
                          <span
                            className={`font-semibold uppercase ${
                              step.status === 'completed'
                                ? 'text-emerald-400'
                                : step.status === 'failed'
                                  ? 'text-rose-400'
                                  : step.status === 'awaiting_approval'
                                    ? 'text-amber-300'
                                    : 'text-slate-400'
                            }`}
                          >
                            {step.status.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed" style={{ color: theme.secondaryText }}>
                        {step.description}
                      </p>

                      {step.error && (
                        <div className="mt-2.5 flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/75 px-3 py-2 text-xs text-rose-200">
                          <span>Error: {step.error}</span>
                          <button
                            type="button"
                            onClick={() => void controlRun('retry', { stepId: step.id })}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-400/40 bg-rose-900/60 px-2.5 py-1 font-semibold text-rose-100"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Retry Step</span>
                          </button>
                        </div>
                      )}

                      {step.output && (
                        <details
                          className="mt-2.5 rounded-xl border p-3 text-xs"
                          style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
                        >
                          <summary className="cursor-pointer font-semibold" style={{ color: theme.primaryText }}>
                            View Step Output {step.latencyMs ? `(${step.latencyMs} ms)` : ''}
                          </summary>
                          <div className="mt-2 whitespace-pre-wrap leading-relaxed" style={{ color: theme.secondaryText }}>
                            {step.output}
                          </div>
                        </details>
                      )}
                    </div>
                  ))}
                </div>

                {/* Final Deliverable */}
                {activeRun.finalDeliverable && (
                  <div
                    className="space-y-4 rounded-2xl border p-5"
                    style={{ backgroundColor: theme.inputBg, borderColor: theme.accentHex }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-3">
                      <h3 className="font-display text-base font-bold" style={{ color: theme.primaryText }}>
                        Final Agent Deliverable
                      </h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEvalOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{
                            backgroundColor: theme.chipBg,
                            borderColor: theme.chipBorder,
                            color: theme.primaryText,
                          }}
                        >
                          <ShieldCheck className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                          <span>Evaluate Quality</span>
                        </button>
                        <button
                          type="button"
                          onClick={exportMarkdown}
                          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                          style={{
                            backgroundColor: theme.chipBg,
                            borderColor: theme.chipBorder,
                            color: theme.primaryText,
                          }}
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Export MD</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
                          style={{ background: theme.ctaStyle }}
                        >
                          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Print / Save PDF</span>
                        </button>
                      </div>
                    </div>

                    <div className="whitespace-pre-wrap text-sm leading-relaxed" style={{ color: theme.primaryText }}>
                      {activeRun.finalDeliverable}
                    </div>
                  </div>
                )}

                {/* Audit Trail */}
                <div className="border-t border-white/12 pt-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.secondaryText }}>
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Agent Audit &amp; Event Log</span>
                  </p>
                  <div
                    className="mt-2 max-h-36 space-y-1 overflow-y-auto font-mono text-[11px]"
                    style={{ color: theme.secondaryText }}
                  >
                    {activeRun.executionHistory.map((ev, i) => (
                      <div key={i}>
                        [{new Date(ev.timestamp).toLocaleTimeString()}] {ev.event}: {ev.detail}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border p-8 text-center backdrop-blur-md"
                style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
              >
                <Bot className="h-9 w-9" style={{ color: theme.accentHex }} aria-hidden="true" />
                <p className="mt-3 font-display text-base font-bold" style={{ color: theme.primaryText }}>
                  Autonomous Agent Orchestrator Ready
                </p>
                <p className="mt-1 max-w-md text-xs" style={{ color: theme.secondaryText }}>
                  Enter a multi-step objective above. NOVA will break it into validated steps, route
                  each step to the best capability model, and pause for your approval before sensitive
                  or final export actions.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {activeRun?.finalDeliverable && (
        <QualityEvaluatorPanel
          open={evalOpen}
          onClose={() => setEvalOpen(false)}
          targetLabel={`Agent Deliverable (${activeRun.id})`}
          sourcePrompt={activeRun.goal}
          evaluatedText={activeRun.finalDeliverable}
          generatorModelId={activeRun.steps.find((s) => s.modelId)?.modelId}
          userToken={userToken}
          preferences={preferences}
          themeId={theme.id}
        />
      )}
    </div>
  );
}
