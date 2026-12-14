import { useState, useEffect, useRef, type PointerEvent } from 'react';
import {
  Workflow,
  Play,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Download,
  Upload,
  ShieldCheck,
  RefreshCw,
  GitBranch,
  RotateCcw,
} from 'lucide-react';
import { useNovaTheme } from '../../context/ThemeContext';
import type {
  ModelRegistryEntry,
  RoleModelPreferences,
  WorkflowDefinition,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeCategory,
  WorkflowRunRecord,
  WorkspaceUser,
} from '../../types/nova';
import { WatermarkLayer } from '../WatermarkLayer';
import { ThemeMotif } from '../ThemeMotif';
import { WorkspaceAuthBanner, WorkspaceAuthGate } from '../WorkspaceAuthGate';

interface AutomationStudioProps {
  models: ModelRegistryEntry[];
  preferences: RoleModelPreferences;
  userToken: string | null;
  workspaceUser: WorkspaceUser | null;
  onAuthenticated: (token: string, user: WorkspaceUser) => void;
  onSignOut: () => void;
}

const NODE_CATALOG: { type: WorkflowNodeCategory; label: string }[] = [
  { type: 'file_input', label: 'File / Seed Input' },
  { type: 'model_select', label: 'Model Select' },
  { type: 'web_research', label: 'Web Research' },
  { type: 'ai_prompt', label: 'AI Prompt' },
  { type: 'text_process', label: 'Text Processor' },
  { type: 'translation', label: 'Translation' },
  { type: 'summarization', label: 'Summarization' },
  { type: 'document_gen', label: 'Document Generator' },
  { type: 'data_analysis', label: 'Data Analysis' },
  { type: 'conditional', label: 'Conditional Branch' },
  { type: 'user_approval', label: 'User Approval Gate' },
  { type: 'output', label: 'Final Output' },
];

const DEFAULT_TEMPLATE_NODES: WorkflowNode[] = [
  { id: 'n1', type: 'file_input', label: 'Input Brief', x: 30, y: 70, config: {} },
  {
    id: 'n2',
    type: 'summarization',
    label: 'Executive Summary',
    x: 240,
    y: 70,
    config: { instruction: 'Extract top 3 strategic insights and risks concisely.' },
  },
  {
    id: 'n3',
    type: 'user_approval',
    label: 'Human Review Gate',
    x: 450,
    y: 70,
    config: { message: 'Confirm executive summary before translating to Swahili.' },
  },
  {
    id: 'n4',
    type: 'translation',
    label: 'Translate to Swahili',
    x: 660,
    y: 70,
    config: { targetLanguage: 'Swahili' },
  },
  { id: 'n5', type: 'output', label: 'Deliverable Output', x: 870, y: 70, config: {} },
];

const DEFAULT_TEMPLATE_EDGES: WorkflowEdge[] = [
  { id: 'e1', from: 'n1', to: 'n2', branch: 'always' },
  { id: 'e2', from: 'n2', to: 'n3', branch: 'always' },
  { id: 'e3', from: 'n3', to: 'n4', branch: 'always' },
  { id: 'e4', from: 'n4', to: 'n5', branch: 'always' },
];

export function AutomationStudio({
  models,
  preferences,
  userToken,
  workspaceUser,
  onAuthenticated,
  onSignOut,
}: AutomationStudioProps) {
  const theme = useNovaTheme('cyber-emerald');
  const [savedWorkflows, setSavedWorkflows] = useState<WorkflowDefinition[]>([]);
  const [runs, setRuns] = useState<WorkflowRunRecord[]>([]);
  const [activeWorkflowId, setActiveWorkflowId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('Executive Summary & Swahili Translation');
  const [description, setDescription] = useState('Summarizes brief, pauses for review, then translates output.');
  const [nodes, setNodes] = useState<WorkflowNode[]>(DEFAULT_TEMPLATE_NODES);
  const [edges, setEdges] = useState<WorkflowEdge[]>(DEFAULT_TEMPLATE_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('n2');
  const [connectFrom, setConnectFrom] = useState<string>('n1');
  const [connectTo, setConnectTo] = useState<string>('n2');
  const [connectBranch, setConnectBranch] = useState<'always' | 'true' | 'false'>('always');
  const [inputText, setInputText] = useState(
    'East Africa solar microgrid deployment grew 34% year-over-year, lowering rural commercial energy costs while requiring resilient battery storage.'
  );
  const [validationMsg, setValidationMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeRun, setActiveRun] = useState<WorkflowRunRecord | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const draggingRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const loadWorkflows = async () => {
    if (!userToken) return;
    try {
      const res = await fetch('/api/workflows', {
        headers: { Authorization: `Bearer ${userToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSavedWorkflows(data.workflows || []);
        setRuns(data.runs || []);
      }
    } catch {
      // Ignore preload fail
    }
  };

  useEffect(() => {
    void loadWorkflows();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userToken]);

  if (!userToken || !workspaceUser) {
    return (
      <WorkspaceAuthGate
        themeId={theme.id}
        moduleTitle="NOVA Automation Studio"
        moduleDescription="Design, validate, and run visual node-based AI workflows with conditional branching, approval gates, and JSON import/export."
        user={workspaceUser}
        onAuthenticated={onAuthenticated}
      />
    );
  }

  const handleSave = async (): Promise<WorkflowDefinition | null> => {
    setError(null);
    try {
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ id: activeWorkflowId, name, description, nodes, edges }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Workflow validation failed.');
      const wf = data.workflow as WorkflowDefinition;
      setActiveWorkflowId(wf.id);
      setSavedWorkflows((prev) => {
        const exists = prev.some((w) => w.id === wf.id);
        return exists ? prev.map((w) => (w.id === wf.id ? wf : w)) : [wf, ...prev];
      });
      setValidationMsg({ ok: true, text: `Saved workflow "${wf.name}" (acyclic graph verified).` });
      return wf;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Save failed.';
      setValidationMsg({ ok: false, text: msg });
      setError(msg);
      return null;
    }
  };

  const handleValidate = async () => {
    const res = await fetch('/api/workflows/validate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ nodes, edges }),
    });
    const data = await res.json();
    setValidationMsg({
      ok: Boolean(data.valid),
      text: data.valid
        ? `Valid DAG execution order (${data.order.length} nodes).`
        : (data.errors || []).join(' '),
    });
  };

  const handleRun = async (retryInput?: string) => {
    setRunning(true);
    setError(null);
    try {
      const saved = await handleSave();
      if (!saved) {
        setRunning(false);
        return;
      }
      const res = await fetch(`/api/workflows/${saved.id}/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ inputText: retryInput ?? inputText, preferences }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Workflow run failed.');
      setActiveRun(data.run);
      setRuns((prev) => [data.run, ...prev.filter((r) => r.id !== data.run.id)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workflow execution error.');
    } finally {
      setRunning(false);
    }
  };

  const handleApproveGate = async () => {
    if (!activeRun?.pendingApprovalNodeId || !activeWorkflowId) return;
    setRunning(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/workflows/${activeWorkflowId}/runs/${activeRun.id}/approve`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userToken}`,
          },
          body: JSON.stringify({ nodeId: activeRun.pendingApprovalNodeId, preferences }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Approval failed.');
      setActiveRun(data.run);
      setRuns((prev) => prev.map((r) => (r.id === data.run.id ? data.run : r)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resume workflow.');
    } finally {
      setRunning(false);
    }
  };

  const addNode = (type: WorkflowNodeCategory, label: string) => {
    const id = `n-${Date.now().toString().slice(-4)}`;
    const x = 60 + ((nodes.length * 170) % 680);
    const y = 50 + Math.floor(nodes.length / 4) * 110;
    const newNode: WorkflowNode = { id, type, label, x, y, config: {} };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(id);
  };

  const removeNode = (id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) => prev.filter((e) => e.from !== id && e.to !== id));
    if (selectedNodeId === id) setSelectedNodeId('');
  };

  const addEdge = () => {
    if (!connectFrom || !connectTo || connectFrom === connectTo) return;
    if (edges.some((e) => e.from === connectFrom && e.to === connectTo)) return;
    setEdges((prev) => [
      ...prev,
      { id: `e-${Date.now()}`, from: connectFrom, to: connectTo, branch: connectBranch },
    ]);
  };

  const exportJson = () => {
    const payload = JSON.stringify({ name, description, nodes, edges }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/\s+/g, '-') || 'nova-workflow'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importJson = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        setActiveWorkflowId(undefined);
        setName(parsed.name || file.name.replace('.json', ''));
        setDescription(parsed.description || '');
        setNodes(parsed.nodes);
        setEdges(parsed.edges);
        setValidationMsg({ ok: true, text: 'Imported workflow JSON. Click Validate or Save.' });
      }
    } catch {
      setError('Invalid workflow JSON file.');
    }
  };

  const onNodePointerDown = (e: PointerEvent<HTMLDivElement>, node: WorkflowNode) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    draggingRef.current = { id: node.id, offsetX: e.clientX - node.x, offsetY: e.clientY - node.y };
    setSelectedNodeId(node.id);
  };

  const onNodePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const { id, offsetX, offsetY } = draggingRef.current;
    const x = Math.max(12, Math.min(890, Math.round(e.clientX - offsetX)));
    const y = Math.max(12, Math.min(260, Math.round(e.clientY - offsetY)));
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x, y } : n)));
  };

  const onNodePointerUp = () => {
    draggingRef.current = null;
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-6 sm:px-6 lg:px-8">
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

        {/* Header */}
        <div
          className="relative z-20 flex flex-wrap items-center justify-between gap-4 border-b pb-5"
          style={{ borderColor: theme.cardBorder }}
        >
          <div className="flex items-center gap-3">
            <span
              className="inline-flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-xs"
              style={{ background: theme.ctaStyle }}
            >
              <Workflow className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.2em]"
                style={{ color: theme.accentHex }}
              >
                {theme.name}
              </p>
              <h1 className="font-display text-2xl font-bold" style={{ color: theme.primaryText }}>
                NOVA Automation Studio
              </h1>
              <p className="text-sm" style={{ color: theme.secondaryText }}>
                Drag-and-drop node DAG builder, conditional branching, human approval gates, and JSON templates.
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

        {/* Toolbar & Saved Templates */}
        <div
          className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 backdrop-blur-md"
          style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
        >
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <input
              type="text"
              aria-label="Workflow name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-w-[220px] rounded-xl border px-3 py-1.5 text-sm font-bold focus:outline-none"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            />
            {savedWorkflows.length > 0 && (
              <select
                aria-label="Load saved workflow"
                value={activeWorkflowId || ''}
                onChange={(e) => {
                  const found = savedWorkflows.find((w) => w.id === e.target.value);
                  if (found) {
                    setActiveWorkflowId(found.id);
                    setName(found.name);
                    setDescription(found.description);
                    setNodes(found.nodes);
                    setEdges(found.edges);
                  }
                }}
                className="rounded-xl border px-3 py-1.5 text-xs font-semibold focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              >
                <option value="">Load Saved Template...</option>
                {savedWorkflows.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input ref={importRef} type="file" accept=".json" onChange={(e) => void importJson(e.target.files)} className="hidden" />
            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import</span>
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export</span>
            </button>
            <button
              type="button"
              onClick={() => void handleValidate()}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              <span>Validate</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: theme.inputBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <Save className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>Save</span>
            </button>
            <button
              type="button"
              disabled={running}
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs disabled:opacity-55"
              style={{ background: theme.ctaStyle }}
            >
              {running ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{running ? 'Running...' : 'Run Pipeline'}</span>
            </button>
          </div>
        </div>

        {validationMsg && (
          <div
            className={`relative z-10 mt-3 rounded-xl border px-3.5 py-2 text-xs font-medium ${
              validationMsg.ok
                ? 'border-emerald-500/40 bg-emerald-950/70 text-emerald-200'
                : 'border-rose-500/40 bg-rose-950/75 text-rose-200'
            }`}
          >
            {validationMsg.text}
          </div>
        )}

        {error && (
          <div className="relative z-10 mt-3 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/75 p-3 text-xs text-rose-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Node Palette */}
        <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
          {NODE_CATALOG.map((item) => (
            <button
              key={item.type}
              type="button"
              onClick={() => addNode(item.type, item.label)}
              className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors hover:brightness-110"
              style={{
                backgroundColor: theme.panelBg,
                borderColor: theme.chipBorder,
                color: theme.primaryText,
              }}
            >
              <Plus className="h-3 w-3" style={{ color: theme.accentHex }} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Visual Drag-and-Drop Dark DAG Canvas */}
        <div
          className="relative z-10 mt-4 overflow-x-auto rounded-2xl border p-3 shadow-inner"
          style={{
            background: 'radial-gradient(circle at 50% 45%, #071915 0%, #040B09 100%)',
            borderColor: theme.cardBorder,
          }}
        >
          <div className="relative h-[330px] min-w-[1040px]">
            <svg className="pointer-events-none absolute inset-0 h-full w-full">
              {edges.map((edge) => {
                const from = nodes.find((n) => n.id === edge.from);
                const to = nodes.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                const x1 = from.x + 170;
                const y1 = from.y + 34;
                const x2 = to.x;
                const y2 = to.y + 34;
                const cx = (x1 + x2) / 2;
                return (
                  <g key={edge.id}>
                    <path
                      d={`M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`}
                      fill="none"
                      stroke={edge.branch === 'false' ? '#FB7185' : '#34D399'}
                      strokeWidth="2.2"
                    />
                    {edge.branch && edge.branch !== 'always' && (
                      <text x={cx} y={(y1 + y2) / 2 - 6} fontSize="10" fill="#A7F3D0" textAnchor="middle">
                        {edge.branch}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {nodes.map((node) => {
              const selected = selectedNodeId === node.id;
              return (
                <div
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  onPointerDown={(e) => onNodePointerDown(e, node)}
                  onPointerMove={onNodePointerMove}
                  onPointerUp={onNodePointerUp}
                  style={{
                    left: node.x,
                    top: node.y,
                    backgroundColor: theme.panelBg,
                    borderColor: selected ? theme.accentHex : theme.cardBorder,
                  }}
                  className={`absolute w-[170px] cursor-grab select-none rounded-xl border p-3 shadow-md backdrop-blur-md active:cursor-grabbing ${
                    selected ? 'ring-2 ring-[#34D399]/40' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] font-bold uppercase" style={{ color: theme.accentHex }}>
                      {node.type.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeNode(node.id);
                      }}
                      aria-label={`Delete node ${node.label}`}
                      className="text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 truncate text-xs font-bold" style={{ color: theme.primaryText }}>
                    {node.label}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px]" style={{ color: theme.secondaryText }}>
                    id: {node.id}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom 3-Column Deck: Edge Connector + Node Inspector + Input/Run Logs */}
        <div className="relative z-10 mt-6 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Node Inspector & Connector */}
          <div
            className="space-y-4 rounded-2xl border p-4 backdrop-blur-md lg:col-span-5"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold" style={{ color: theme.primaryText }}>
                <GitBranch className="h-3.5 w-3.5" style={{ color: theme.accentHex }} aria-hidden="true" />
                <span>Connect Nodes</span>
              </p>
              <div className="mt-2 grid grid-cols-4 gap-1.5 text-xs">
                <select
                  aria-label="From node"
                  value={connectFrom}
                  onChange={(e) => setConnectFrom(e.target.value)}
                  className="rounded-lg border px-2 py-1 focus:outline-none"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.chipBorder,
                    color: theme.primaryText,
                  }}
                >
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="To node"
                  value={connectTo}
                  onChange={(e) => setConnectTo(e.target.value)}
                  className="rounded-lg border px-2 py-1 focus:outline-none"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.chipBorder,
                    color: theme.primaryText,
                  }}
                >
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Branch condition"
                  value={connectBranch}
                  onChange={(e) => setConnectBranch(e.target.value as 'always' | 'true' | 'false')}
                  className="rounded-lg border px-2 py-1 focus:outline-none"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.chipBorder,
                    color: theme.primaryText,
                  }}
                >
                  <option value="always">Always</option>
                  <option value="true">If True</option>
                  <option value="false">If False</option>
                </select>
                <button
                  type="button"
                  onClick={addEdge}
                  className="rounded-lg px-2 py-1 font-semibold text-white"
                  style={{ background: theme.ctaStyle }}
                >
                  Link
                </button>
              </div>
            </div>

            {selectedNode && (
              <div className="space-y-2.5 border-t pt-4" style={{ borderColor: theme.cardBorder }}>
                <p className="text-xs font-bold" style={{ color: theme.primaryText }}>
                  Configure Node: {selectedNode.label}
                </p>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) =>
                    setNodes((prev) =>
                      prev.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n))
                    )
                  }
                  className="w-full rounded-lg border px-3 py-1.5 text-xs focus:outline-none"
                  style={{
                    backgroundColor: theme.inputBg,
                    borderColor: theme.chipBorder,
                    color: theme.primaryText,
                  }}
                />

                {selectedNode.type === 'model_select' && (
                  <select
                    value={selectedNode.config.modelId || ''}
                    onChange={(e) =>
                      setNodes((prev) =>
                        prev.map((n) =>
                          n.id === selectedNode.id
                            ? { ...n, config: { ...n.config, modelId: e.target.value } }
                            : n
                        )
                      )
                    }
                    className="w-full rounded-lg border px-3 py-1.5 text-xs focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  >
                    <option value="">Use Router Default</option>
                    {models
                      .filter((m) => m.enabled && m.availability === 'operational')
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.displayName}
                        </option>
                      ))}
                  </select>
                )}

                {selectedNode.type === 'conditional' && (
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={selectedNode.config.operator || 'contains'}
                      onChange={(e) =>
                        setNodes((prev) =>
                          prev.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, config: { ...n.config, operator: e.target.value } }
                              : n
                          )
                        )
                      }
                      className="rounded-lg border px-2 py-1.5 text-xs focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    >
                      <option value="contains">Contains text</option>
                      <option value="not_contains">Does not contain</option>
                      <option value="min_length">Min length</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Match value..."
                      value={selectedNode.config.value || ''}
                      onChange={(e) =>
                        setNodes((prev) =>
                          prev.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, config: { ...n.config, value: e.target.value } }
                              : n
                          )
                        )
                      }
                      className="rounded-lg border px-2 py-1.5 text-xs focus:outline-none"
                      style={{
                        backgroundColor: theme.inputBg,
                        borderColor: theme.chipBorder,
                        color: theme.primaryText,
                      }}
                    />
                  </div>
                )}

                {selectedNode.type !== 'output' && selectedNode.type !== 'conditional' && (
                  <textarea
                    rows={3}
                    placeholder={
                      selectedNode.type === 'translation'
                        ? 'Target language or instruction...'
                        : 'Node prompt / instruction / gate message...'
                    }
                    value={selectedNode.config.instruction || selectedNode.config.message || selectedNode.config.targetLanguage || ''}
                    onChange={(e) => {
                      const key =
                        selectedNode.type === 'user_approval'
                          ? 'message'
                          : selectedNode.type === 'translation'
                            ? 'targetLanguage'
                            : 'instruction';
                      setNodes((prev) =>
                        prev.map((n) =>
                          n.id === selectedNode.id
                            ? { ...n, config: { ...n.config, [key]: e.target.value } }
                            : n
                        )
                      );
                    }}
                    className="w-full rounded-lg border p-2.5 text-xs focus:outline-none"
                    style={{
                      backgroundColor: theme.inputBg,
                      borderColor: theme.chipBorder,
                      color: theme.primaryText,
                    }}
                  />
                )}
              </div>
            )}
          </div>

          {/* Pipeline Input & Execution Log */}
          <div
            className="space-y-4 rounded-2xl border p-4 backdrop-blur-md lg:col-span-7"
            style={{ backgroundColor: theme.panelBg, borderColor: theme.cardBorder }}
          >
            <div>
              <label htmlFor="wf-input" className="block text-xs font-bold" style={{ color: theme.primaryText }}>
                Pipeline Input Payload
              </label>
              <textarea
                id="wf-input"
                rows={3}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="mt-1.5 w-full rounded-xl border p-3 text-xs focus:outline-none"
                style={{
                  backgroundColor: theme.inputBg,
                  borderColor: theme.chipBorder,
                  color: theme.primaryText,
                }}
              />
            </div>

            {activeRun?.status === 'awaiting_approval' && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/45 bg-amber-950/60 p-3.5 text-xs">
                <span className="inline-flex items-center gap-2 font-semibold text-amber-100">
                  <ShieldCheck className="h-4 w-4 text-amber-400" aria-hidden="true" />
                  Pipeline paused at User Approval Gate. Review logs below before continuing.
                </span>
                <button
                  type="button"
                  onClick={() => void handleApproveGate()}
                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-500"
                >
                  Approve &amp; Resume
                </button>
              </div>
            )}

            {activeRun && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold" style={{ color: theme.primaryText }}>
                    Run {activeRun.id} · {activeRun.status.toUpperCase()}
                  </span>
                  {activeRun.status === 'failed' && (
                    <button
                      type="button"
                      onClick={() => void handleRun(activeRun.inputText)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-950/75 px-2.5 py-1 font-semibold text-rose-200"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Retry Run</span>
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {activeRun.logs.map((l, idx) => (
                    <div
                      key={`${l.nodeId}-${idx}`}
                      className="rounded-lg border px-3 py-2 text-xs"
                      style={{ backgroundColor: theme.inputBg, borderColor: theme.cardBorder }}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="font-bold" style={{ color: theme.primaryText }}>
                          {l.nodeLabel}
                        </span>
                        <span className={l.status === 'failed' ? 'text-rose-400' : 'text-emerald-400'}>
                          {l.status} {l.modelId ? `· ${l.modelId}` : ''} {l.latencyMs ? `· ${l.latencyMs}ms` : ''}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px]" style={{ color: theme.secondaryText }}>
                        {l.error || l.outputPreview}
                      </p>
                    </div>
                  ))}
                </div>

                {activeRun.finalOutput && (
                  <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3.5">
                    <p className="text-xs font-bold text-emerald-200">Final Pipeline Output</p>
                    <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-emerald-100">
                      {activeRun.finalOutput}
                    </p>
                  </div>
                )}
              </div>
            )}

            {!activeRun && runs.length > 0 && (
              <div className="text-xs" style={{ color: theme.secondaryText }}>
                {runs.length} past execution run(s) recorded. Click &ldquo;Run Pipeline&rdquo; to launch a fresh run.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
