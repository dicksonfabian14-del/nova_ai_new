import crypto from 'crypto';
import { Type } from '@google/genai';
import type { NovaAiEngine } from '../ai/engine.ts';
import type { ModelRole, RoleModelPreferences } from '../ai/types.ts';
import type {
  AgentExecutionRecord,
  AgentStepRecord,
  EcosystemStore,
} from '../persistence/store.ts';

const MAX_AGENT_STEPS = 8;
const ALLOWED_AGENT_TOOLS = new Set([
  'research',
  'data',
  'code',
  'document',
  'writing',
  'summarizer',
  'translation',
  'file',
  'approval',
]);

const SENSITIVE_PATTERN =
  /\b(publish|post publicly|send email|email|delete|remove|drop|financial|payment|transfer|wire|deploy|external|export pdf|pdf|approve|submit)\b/i;

export class AgentOrchestrator {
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

  private assertOwnership(runId: string, ownerId: string): AgentExecutionRecord {
    const run = this.store.data.agentRuns.find((r) => r.id === runId);
    if (!run || run.ownerId !== ownerId) {
      throw new Error('Agent execution not found or access denied.');
    }
    return run;
  }

  public listRunsForUser(ownerId: string): AgentExecutionRecord[] {
    return this.store.data.agentRuns.filter((r) => r.ownerId === ownerId);
  }

  public getRunForUser(runId: string, ownerId: string): AgentExecutionRecord {
    return this.assertOwnership(runId, ownerId);
  }

  public async planTask(params: {
    ownerId: string;
    actorName: string;
    goal: string;
    projectId?: string | null;
    preferences?: RoleModelPreferences;
  }): Promise<AgentExecutionRecord> {
    const goal = params.goal.trim();
    if (!goal || goal.length < 6) {
      throw new Error('Describe the task goal in at least 6 characters.');
    }

    const planResult = await this.aiEngine.executeContent({
      toolId: 'research',
      role: 'reasoning',
      requiredCapability: 'reasoning',
      preferences: params.preferences,
      contents: `Decompose the following user goal into an ordered, safe execution plan of 3 to ${MAX_AGENT_STEPS} concrete steps using NOVA AI tools.

User Goal: "${goal}"

Allowed toolId values:
- "research" (web-grounded research)
- "data" (quantitative / comparative analysis)
- "code" (programming / scripts)
- "document" (structured report / PDF-ready brief drafting)
- "writing" (editorial refinement)
- "summarizer" (condensing findings)
- "translation" (multilingual translation)
- "file" (file inspection)
- "approval" (explicit human review/export gate)

Allowed role values: "primary", "reasoning", "creative", "coding", "verification".
Mark requiresApproval=true for final external deliverables, exports, publishing, financial, deletion, or sensitive decisions.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            desiredOutcome: { type: Type.STRING },
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  toolId: { type: Type.STRING },
                  role: { type: Type.STRING },
                  requiresApproval: { type: Type.BOOLEAN },
                  approvalReason: { type: Type.STRING },
                },
                required: ['title', 'description', 'toolId', 'role', 'requiresApproval'],
              },
            },
          },
          required: ['desiredOutcome', 'steps'],
        },
      },
    });

    const parsed = JSON.parse(planResult.text || '{}') as {
      desiredOutcome?: string;
      steps?: Array<{
        title?: string;
        description?: string;
        toolId?: string;
        role?: string;
        requiresApproval?: boolean;
        approvalReason?: string;
      }>;
    };

    const rawSteps = Array.isArray(parsed.steps) ? parsed.steps.slice(0, MAX_AGENT_STEPS) : [];
    if (rawSteps.length === 0) {
      throw new Error('Agent planner did not return any executable steps.');
    }

    const validRoles = new Set<ModelRole>([
      'primary',
      'reasoning',
      'creative',
      'coding',
      'verification',
    ]);

    const steps: AgentStepRecord[] = rawSteps.map((s, idx) => {
      const toolId = s.toolId && ALLOWED_AGENT_TOOLS.has(s.toolId) ? s.toolId : 'document';
      const role = (s.role && validRoles.has(s.role as ModelRole) ? s.role : 'primary') as ModelRole;
      const combinedText = `${s.title || ''} ${s.description || ''}`;
      const sensitive = Boolean(s.requiresApproval) || toolId === 'approval' || SENSITIVE_PATTERN.test(combinedText);

      return {
        id: `step-${idx + 1}-${crypto.randomBytes(3).toString('hex')}`,
        index: idx,
        title: (s.title || `Step ${idx + 1}`).slice(0, 100),
        description: (s.description || goal).slice(0, 600),
        toolId,
        role,
        requiresApproval: sensitive,
        approvalReason: sensitive
          ? s.approvalReason || 'Sensitive, external, or final export action requires human confirmation.'
          : undefined,
        status: 'pending',
      };
    });

    const now = new Date().toISOString();
    const run: AgentExecutionRecord = {
      id: `agt-${crypto.randomBytes(6).toString('hex')}`,
      ownerId: params.ownerId,
      projectId: params.projectId ?? null,
      goal,
      desiredOutcome: parsed.desiredOutcome || goal,
      status: 'planned',
      maxSteps: MAX_AGENT_STEPS,
      currentStepIndex: 0,
      steps,
      finalDeliverable: '',
      executionHistory: [
        {
          timestamp: now,
          event: 'Plan Created',
          detail: `Planned ${steps.length} steps using ${planResult.resolution.model.id}`,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    this.store.data.agentRuns.unshift(run);
    if (this.store.data.agentRuns.length > 60) {
      this.store.data.agentRuns.length = 60;
    }
    this.store.save();
    this.recordAudit(params.actorName, 'Planned Agent Task', `${run.id} (${steps.length} steps)`, 'Info');
    return run;
  }

  public async executeNextStep(params: {
    runId: string;
    ownerId: string;
    actorName: string;
    preferences?: RoleModelPreferences;
  }): Promise<AgentExecutionRecord> {
    const run = this.assertOwnership(params.runId, params.ownerId);

    if (run.status === 'cancelled' || run.status === 'completed') {
      return run;
    }
    if (run.status === 'paused') {
      throw new Error('Agent execution is paused. Resume before running the next step.');
    }

    const nextStep = run.steps.find((s) => s.status === 'pending' || s.status === 'awaiting_approval');
    if (!nextStep) {
      run.status = 'completed';
      run.updatedAt = new Date().toISOString();
      this.store.save();
      return run;
    }

    run.currentStepIndex = nextStep.index;

    // Security Gate: require explicit approval before sensitive/external/export step runs
    if (nextStep.requiresApproval && !nextStep.approvedBy) {
      nextStep.status = 'awaiting_approval';
      run.status = 'awaiting_approval';
      run.updatedAt = new Date().toISOString();
      run.executionHistory.push({
        timestamp: run.updatedAt,
        event: 'Approval Required',
        detail: `Step ${nextStep.index + 1} (${nextStep.title}): ${nextStep.approvalReason}`,
      });
      this.store.save();
      this.recordAudit(params.actorName, 'Agent Checkpoint Triggered', `${run.id} · ${nextStep.title}`, 'Warning');
      return run;
    }

    nextStep.status = 'running';
    nextStep.startedAt = new Date().toISOString();
    nextStep.error = undefined;
    run.status = 'running';
    run.updatedAt = nextStep.startedAt;
    this.store.save();

    const priorOutputs = run.steps
      .filter((s) => s.index < nextStep.index && s.output)
      .map((s) => `### Step ${s.index + 1}: ${s.title}\n${s.output}`)
      .join('\n\n')
      .slice(0, 14000);

    try {
      if (nextStep.toolId === 'approval') {
        nextStep.output = `Human checkpoint approved by ${nextStep.approvedBy || params.actorName}. Ready for final export/delivery.`;
        nextStep.status = 'completed';
        nextStep.completedAt = new Date().toISOString();
        nextStep.latencyMs = 5;
      } else {
        const exec = await this.aiEngine.executeContent({
          toolId: nextStep.toolId,
          role: nextStep.role,
          preferences: params.preferences,
          contents: `Agent Goal: ${run.goal}
Desired Outcome: ${run.desiredOutcome}

Current Step (${nextStep.index + 1}/${run.steps.length}): ${nextStep.title}
Instructions: ${nextStep.description}

${priorOutputs ? `Context From Prior Completed Steps:\n${priorOutputs}` : ''}

Produce concrete, verifiable output for this step.`,
          config:
            nextStep.toolId === 'research'
              ? {
                  tools: [{ googleSearch: {} }],
                  systemInstruction:
                    'You are executing a NOVA Agent research step. Ground claims in verifiable search results.',
                }
              : {
                  systemInstruction: `You are executing a NOVA Agent ${nextStep.toolId} step with role "${nextStep.role}". Be thorough, structured, and accurate.`,
                },
        });

        nextStep.output = exec.text;
        nextStep.sources = exec.sources;
        nextStep.modelId = exec.resolution.model.id;
        nextStep.latencyMs = exec.latencyMs;
        nextStep.status = 'completed';
        nextStep.completedAt = new Date().toISOString();
      }

      run.executionHistory.push({
        timestamp: nextStep.completedAt!,
        event: 'Step Completed',
        detail: `Step ${nextStep.index + 1} (${nextStep.title}) completed via ${nextStep.modelId || 'human gate'}`,
      });

      const allDone = run.steps.every((s) => s.status === 'completed' || s.status === 'skipped');
      if (allDone) {
        const lastSubstantive = [...run.steps]
          .reverse()
          .find((s) => s.output && s.toolId !== 'approval');
        run.finalDeliverable =
          lastSubstantive?.output ||
          run.steps.map((s) => `## ${s.title}\n${s.output || ''}`).join('\n\n');
        run.status = 'completed';
        run.executionHistory.push({
          timestamp: new Date().toISOString(),
          event: 'Agent Completed',
          detail: 'All planned steps completed and final deliverable assembled.',
        });

        if (run.projectId) {
          const project = this.store.data.projects.find(
            (p) => p.id === run.projectId && p.ownerId === params.ownerId
          );
          if (project) {
            project.documents.unshift({
              id: `doc-${crypto.randomBytes(5).toString('hex')}`,
              title: `Agent Report: ${run.goal.slice(0, 60)}`,
              content: run.finalDeliverable,
              sourceTool: 'agent',
              modelId: nextStep.modelId,
              createdAt: new Date().toISOString(),
            });
            project.updatedAt = new Date().toISOString();
          }
        }
        this.recordAudit(params.actorName, 'Agent Run Completed', run.id, 'Info');
      } else {
        run.status = 'planned';
      }

      run.updatedAt = new Date().toISOString();
      this.store.save();
      return run;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Step execution failed.';
      nextStep.status = 'failed';
      nextStep.error = msg;
      nextStep.completedAt = new Date().toISOString();
      run.status = 'failed';
      run.updatedAt = nextStep.completedAt;
      run.executionHistory.push({
        timestamp: nextStep.completedAt,
        event: 'Step Failed',
        detail: `Step ${nextStep.index + 1} (${nextStep.title}): ${msg}`,
      });
      this.store.recordFailedJob('agent', run.id, params.ownerId, msg);
      this.recordAudit(params.actorName, 'Agent Step Failed', `${run.id}: ${msg}`, 'Warning');
      return run;
    }
  }

  public approveStep(params: {
    runId: string;
    ownerId: string;
    stepId: string;
    approved: boolean;
    actorName: string;
  }): AgentExecutionRecord {
    const run = this.assertOwnership(params.runId, params.ownerId);
    const step = run.steps.find((s) => s.id === params.stepId);
    if (!step) throw new Error('Agent step not found.');

    const now = new Date().toISOString();
    if (params.approved) {
      step.approvedBy = params.actorName;
      step.status = 'pending';
      run.status = 'running';
      run.executionHistory.push({
        timestamp: now,
        event: 'Checkpoint Approved',
        detail: `${params.actorName} approved step "${step.title}"`,
      });
      this.recordAudit(params.actorName, 'Approved Agent Checkpoint', `${run.id} · ${step.title}`, 'Info');
    } else {
      step.status = 'skipped';
      run.status = 'cancelled';
      run.executionHistory.push({
        timestamp: now,
        event: 'Checkpoint Rejected',
        detail: `${params.actorName} rejected step "${step.title}"; execution halted.`,
      });
      this.recordAudit(params.actorName, 'Rejected Agent Checkpoint', `${run.id} · ${step.title}`, 'Warning');
    }
    run.updatedAt = now;
    this.store.save();
    return run;
  }

  public pauseRun(runId: string, ownerId: string, actorName: string): AgentExecutionRecord {
    const run = this.assertOwnership(runId, ownerId);
    if (run.status === 'completed' || run.status === 'cancelled') return run;
    run.status = 'paused';
    run.updatedAt = new Date().toISOString();
    run.executionHistory.push({ timestamp: run.updatedAt, event: 'Paused', detail: `Paused by ${actorName}` });
    this.store.save();
    return run;
  }

  public resumeRun(runId: string, ownerId: string, actorName: string): AgentExecutionRecord {
    const run = this.assertOwnership(runId, ownerId);
    if (run.status !== 'paused') return run;
    const awaiting = run.steps.some((s) => s.status === 'awaiting_approval');
    run.status = awaiting ? 'awaiting_approval' : 'planned';
    run.updatedAt = new Date().toISOString();
    run.executionHistory.push({ timestamp: run.updatedAt, event: 'Resumed', detail: `Resumed by ${actorName}` });
    this.store.save();
    return run;
  }

  public cancelRun(runId: string, ownerId: string, actorName: string): AgentExecutionRecord {
    const run = this.assertOwnership(runId, ownerId);
    run.status = 'cancelled';
    run.updatedAt = new Date().toISOString();
    run.executionHistory.push({ timestamp: run.updatedAt, event: 'Cancelled', detail: `Cancelled by ${actorName}` });
    this.store.save();
    this.recordAudit(actorName, 'Cancelled Agent Run', run.id, 'Warning');
    return run;
  }

  public retryFailedStep(runId: string, ownerId: string, stepId: string, actorName: string): AgentExecutionRecord {
    const run = this.assertOwnership(runId, ownerId);
    const step = run.steps.find((s) => s.id === stepId);
    if (!step) throw new Error('Step not found.');
    step.status = 'pending';
    step.error = undefined;
    run.status = 'planned';
    run.updatedAt = new Date().toISOString();
    run.executionHistory.push({
      timestamp: run.updatedAt,
      event: 'Step Reset for Retry',
      detail: `${actorName} queued step "${step.title}" for retry.`,
    });
    this.store.save();
    return run;
  }
}
