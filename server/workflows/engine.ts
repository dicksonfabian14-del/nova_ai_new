import crypto from 'crypto';
import type { NovaAiEngine } from '../ai/engine.ts';
import type { RoleModelPreferences } from '../ai/types.ts';
import type {
  EcosystemStore,
  WorkflowDefinition,
  WorkflowEdge,
  WorkflowNode,
  WorkflowNodeCategory,
  WorkflowNodeExecutionLog,
  WorkflowRunRecord,
} from '../persistence/store.ts';

const ALLOWED_NODE_CATEGORIES = new Set<WorkflowNodeCategory>([
  'ai_prompt',
  'model_select',
  'file_input',
  'web_research',
  'text_process',
  'translation',
  'summarization',
  'document_gen',
  'data_analysis',
  'conditional',
  'user_approval',
  'output',
]);

export class WorkflowEngine {
  private readonly store: EcosystemStore;
  private readonly aiEngine: NovaAiEngine;
  private readonly recordAudit: (
    actor: string,
    action: string,
    target: string,
    severity?: 'Info' | 'Warning' | 'Critical'
  ) => void;

  constructor(
    store: EcosystemStore,
    aiEngine: NovaAiEngine,
    recordAudit: (
      actor: string,
      action: string,
      target: string,
      severity?: 'Info' | 'Warning' | 'Critical'
    ) => void
  ) {
    this.store = store;
    this.aiEngine = aiEngine;
    this.recordAudit = recordAudit;
  }

  public listWorkflows(ownerId: string): WorkflowDefinition[] {
    return this.store.data.workflows.filter((w) => w.ownerId === ownerId);
  }

  public listRuns(ownerId: string): WorkflowRunRecord[] {
    return this.store.data.workflowRuns.filter((r) => r.ownerId === ownerId);
  }

  public validateWorkflow(nodes: WorkflowNode[], edges: WorkflowEdge[]): {
    valid: boolean;
    errors: string[];
    order: string[];
  } {
    const errors: string[] = [];
    if (!Array.isArray(nodes) || nodes.length === 0) {
      errors.push('Workflow must contain at least one node.');
      return { valid: false, errors, order: [] };
    }
    if (nodes.length > 24) {
      errors.push('Workflow exceeds maximum safe limit of 24 nodes.');
    }

    const nodeIds = new Set<string>();
    for (const n of nodes) {
      if (!n.id || nodeIds.has(n.id)) {
        errors.push(`Duplicate or missing node ID: ${n.id}`);
      }
      nodeIds.add(n.id);
      if (!ALLOWED_NODE_CATEGORIES.has(n.type)) {
        errors.push(`Unsupported node category "${n.type}".`);
      }
    }

    const inDegree = new Map<string, number>();
    const adj = new Map<string, string[]>();
    for (const id of nodeIds) {
      inDegree.set(id, 0);
      adj.set(id, []);
    }

    for (const e of edges) {
      if (!nodeIds.has(e.from) || !nodeIds.has(e.to)) {
        errors.push(`Edge ${e.id} references an unknown node.`);
        continue;
      }
      if (e.from === e.to) {
        errors.push(`Self-loop detected on node ${e.from}.`);
        continue;
      }
      adj.get(e.from)!.push(e.to);
      inDegree.set(e.to, (inDegree.get(e.to) ?? 0) + 1);
    }

    // Kahn's topological sort to prevent infinite cycles
    const queue: string[] = [];
    for (const [id, deg] of inDegree.entries()) {
      if (deg === 0) queue.push(id);
    }
    const order: string[] = [];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      order.push(curr);
      for (const nxt of adj.get(curr) ?? []) {
        const nextDeg = (inDegree.get(nxt) ?? 1) - 1;
        inDegree.set(nxt, nextDeg);
        if (nextDeg === 0) queue.push(nxt);
      }
    }

    if (order.length !== nodeIds.size) {
      errors.push('Workflow contains a cycle. Remove circular connections before running.');
    }

    return { valid: errors.length === 0, errors, order };
  }

  public saveWorkflow(params: {
    ownerId: string;
    id?: string;
    name: string;
    description?: string;
    nodes: WorkflowNode[];
    edges: WorkflowEdge[];
  }): WorkflowDefinition {
    const validation = this.validateWorkflow(params.nodes, params.edges);
    if (!validation.valid) {
      throw new Error(validation.errors.join(' '));
    }

    const now = new Date().toISOString();
    if (params.id) {
      const existing = this.store.data.workflows.find(
        (w) => w.id === params.id && w.ownerId === params.ownerId
      );
      if (existing) {
        existing.name = params.name.trim() || existing.name;
        existing.description = params.description?.trim() ?? existing.description;
        existing.nodes = params.nodes;
        existing.edges = params.edges;
        existing.updatedAt = now;
        this.store.save();
        return existing;
      }
    }

    const def: WorkflowDefinition = {
      id: `wf-${crypto.randomBytes(6).toString('hex')}`,
      ownerId: params.ownerId,
      name: params.name.trim() || 'Untitled Workflow',
      description: params.description?.trim() || 'Visual NOVA Automation pipeline',
      nodes: params.nodes,
      edges: params.edges,
      createdAt: now,
      updatedAt: now,
    };
    this.store.data.workflows.unshift(def);
    this.store.save();
    return def;
  }

  public deleteWorkflow(workflowId: string, ownerId: string): void {
    const idx = this.store.data.workflows.findIndex(
      (w) => w.id === workflowId && w.ownerId === ownerId
    );
    if (idx === -1) throw new Error('Workflow not found.');
    this.store.data.workflows.splice(idx, 1);
    this.store.save();
  }

  private evaluateConditionDeclaratively(text: string, config: Record<string, string>): boolean {
    const op = config.operator || 'contains';
    const value = String(config.value || '');
    if (op === 'not_contains') return !text.toLowerCase().includes(value.toLowerCase());
    if (op === 'equals') return text.trim().toLowerCase() === value.trim().toLowerCase();
    if (op === 'min_length') return text.length >= (Number(value) || 0);
    return text.toLowerCase().includes(value.toLowerCase());
  }

  public async executeWorkflow(params: {
    workflowId: string;
    ownerId: string;
    actorName: string;
    inputText: string;
    preferences?: RoleModelPreferences;
    existingRunId?: string;
    approvedNodeId?: string;
  }): Promise<WorkflowRunRecord> {
    const wf = this.store.data.workflows.find(
      (w) => w.id === params.workflowId && w.ownerId === params.ownerId
    );
    if (!wf) throw new Error('Workflow not found or access denied.');

    const validation = this.validateWorkflow(wf.nodes, wf.edges);
    if (!validation.valid) {
      throw new Error(`Invalid workflow graph: ${validation.errors.join(' ')}`);
    }

    let run: WorkflowRunRecord;
    if (params.existingRunId) {
      const found = this.store.data.workflowRuns.find(
        (r) => r.id === params.existingRunId && r.ownerId === params.ownerId
      );
      if (!found) throw new Error('Workflow run not found.');
      run = found;
      run.status = 'running';
      run.pendingApprovalNodeId = undefined;
    } else {
      run = {
        id: `wfr-${crypto.randomBytes(6).toString('hex')}`,
        workflowId: wf.id,
        workflowName: wf.name,
        ownerId: params.ownerId,
        status: 'running',
        inputText: params.inputText,
        nodeOutputs: {},
        finalOutput: '',
        logs: [],
        startedAt: new Date().toISOString(),
      };
      this.store.data.workflowRuns.unshift(run);
      if (this.store.data.workflowRuns.length > 60) {
        this.store.data.workflowRuns.length = 60;
      }
    }

    const activeBranchMap = new Map<string, boolean>();
    let modelOverride: string | undefined;

    for (const nodeId of validation.order) {
      const node = wf.nodes.find((n) => n.id === nodeId);
      if (!node) continue;

      // Skip already completed nodes when resuming from approval
      const alreadyDone = run.logs.some(
        (l) => l.nodeId === nodeId && l.status === 'completed'
      );
      if (alreadyDone) {
        if (node.type === 'model_select' && node.config.modelId) {
          modelOverride = node.config.modelId;
        }
        continue;
      }

      // Check incoming edges for conditional skipping
      const incoming = wf.edges.filter((e) => e.to === nodeId);
      if (incoming.length > 0) {
        const anyEdgeActive = incoming.some((edge) => {
          const edgeKey = `${edge.from}->${edge.to}:${edge.branch || 'always'}`;
          return activeBranchMap.get(edgeKey) !== false;
        });
        if (!anyEdgeActive) {
          run.logs.push({
            nodeId: node.id,
            nodeLabel: node.label,
            nodeType: node.type,
            status: 'skipped',
            outputPreview: 'Skipped due to conditional branch.',
            timestamp: new Date().toISOString(),
          });
          continue;
        }
      }

      const upstreamText =
        incoming.length > 0
          ? incoming
              .map((e) => run.nodeOutputs[e.from] || '')
              .filter(Boolean)
              .join('\n\n')
          : run.inputText;

      const effectiveInput = upstreamText || run.inputText;

      try {
        if (node.type === 'user_approval' && params.approvedNodeId !== node.id) {
          run.status = 'awaiting_approval';
          run.pendingApprovalNodeId = node.id;
          run.logs.push({
            nodeId: node.id,
            nodeLabel: node.label,
            nodeType: node.type,
            status: 'awaiting_approval',
            outputPreview: node.config.message || 'Paused for human review before continuing.',
            timestamp: new Date().toISOString(),
          });
          this.store.save();
          return run;
        }

        let nodeOut = effectiveInput;
        let usedModelId: string | undefined;
        let latencyMs = 2;

        if (node.type === 'file_input') {
          nodeOut = node.config.content?.trim() || effectiveInput;
        } else if (node.type === 'model_select') {
          modelOverride = node.config.modelId || undefined;
          nodeOut = effectiveInput;
        } else if (node.type === 'text_process') {
          const mode = node.config.operation || 'trim';
          if (mode === 'uppercase') nodeOut = effectiveInput.toUpperCase();
          else if (mode === 'lowercase') nodeOut = effectiveInput.toLowerCase();
          else nodeOut = effectiveInput.trim();
        } else if (node.type === 'conditional') {
          const passed = this.evaluateConditionDeclaratively(effectiveInput, node.config);
          nodeOut = effectiveInput;
          for (const outEdge of wf.edges.filter((e) => e.from === node.id)) {
            const key = `${outEdge.from}->${outEdge.to}:${outEdge.branch || 'always'}`;
            if (outEdge.branch === 'true') activeBranchMap.set(key, passed);
            else if (outEdge.branch === 'false') activeBranchMap.set(key, !passed);
            else activeBranchMap.set(key, true);
          }
        } else if (node.type === 'user_approval') {
          nodeOut = effectiveInput;
        } else if (node.type === 'output') {
          nodeOut = effectiveInput;
          run.finalOutput = nodeOut;
        } else {
          // Real declarative AI execution (no eval / no arbitrary code execution)
          const toolMap: Record<string, string> = {
            ai_prompt: 'writing',
            web_research: 'research',
            translation: 'translation',
            summarization: 'summarizer',
            document_gen: 'document',
            data_analysis: 'data',
          };
          const mappedTool = toolMap[node.type] || 'writing';
          const instruction =
            node.config.instruction ||
            (node.type === 'translation'
              ? `Translate into ${node.config.targetLanguage || 'Swahili'}`
              : node.type === 'summarization'
                ? 'Produce concise executive bullet takeaways'
                : node.type === 'document_gen'
                  ? 'Generate a structured, publication-ready document'
                  : node.type === 'data_analysis'
                    ? 'Extract quantitative insights, anomalies, and recommendations'
                    : 'Process the input clearly');

          const exec = await this.aiEngine.executeContent({
            toolId: mappedTool,
            requestedModelId: node.config.modelId || modelOverride,
            preferences: params.preferences,
            contents: `${instruction}\n\nInput Data:\n${effectiveInput}`,
            config:
              node.type === 'web_research'
                ? { tools: [{ googleSearch: {} }] }
                : undefined,
          });
          nodeOut = exec.text;
          usedModelId = exec.resolution.model.id;
          latencyMs = exec.latencyMs;
        }

        run.nodeOutputs[node.id] = nodeOut;
        run.finalOutput = nodeOut;
        const logEntry: WorkflowNodeExecutionLog = {
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'completed',
          modelId: usedModelId,
          latencyMs,
          outputPreview: nodeOut.slice(0, 220),
          timestamp: new Date().toISOString(),
        };
        // Replace existing awaiting_approval log if this node was just approved
        run.logs = run.logs.filter((l) => !(l.nodeId === node.id && l.status === 'awaiting_approval'));
        run.logs.push(logEntry);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Node execution failed.';
        run.status = 'failed';
        run.completedAt = new Date().toISOString();
        run.logs.push({
          nodeId: node.id,
          nodeLabel: node.label,
          nodeType: node.type,
          status: 'failed',
          outputPreview: '',
          error: msg,
          timestamp: run.completedAt,
        });
        this.store.recordFailedJob('workflow', wf.id, params.ownerId, msg);
        this.recordAudit(params.actorName, 'Workflow Run Failed', `${wf.name}: ${msg}`, 'Warning');
        return run;
      }
    }

    run.status = 'completed';
    run.completedAt = new Date().toISOString();
    this.store.save();
    this.recordAudit(params.actorName, 'Executed Automation Workflow', wf.name, 'Info');
    return run;
  }
}
