import fs from 'fs';
import path from 'path';

export interface WorkspaceUserRecord {
  id: string;
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface WorkspaceFolder {
  id: string;
  name: string;
  createdAt: string;
}

export interface WorkspaceFileItem {
  id: string;
  name: string;
  folderId: string | null;
  mimeType: string;
  size: number;
  contentPreview: string;
  createdAt: string;
}

export interface WorkspaceNote {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  updatedAt: string;
}

export interface WorkspaceTask {
  id: string;
  title: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  createdAt: string;
}

export interface WorkspaceDocument {
  id: string;
  title: string;
  content: string;
  sourceTool: string;
  modelId?: string;
  createdAt: string;
}

export interface WorkspaceActivity {
  id: string;
  actor: string;
  action: string;
  timestamp: string;
}

export interface WorkspaceProject {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  archived: boolean;
  folders: WorkspaceFolder[];
  files: WorkspaceFileItem[];
  notes: WorkspaceNote[];
  tasks: WorkspaceTask[];
  documents: WorkspaceDocument[];
  conversationIds: string[];
  activities: WorkspaceActivity[];
  createdAt: string;
  updatedAt: string;
}

export interface SyncedConversation {
  id: string;
  ownerId: string;
  projectId: string | null;
  title: string;
  model: string;
  messages: {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    model?: string;
    createdAt: string;
  }[];
  updatedAt: string;
}

export type AgentStepStatus =
  | 'pending'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'skipped';

export interface AgentStepRecord {
  id: string;
  index: number;
  title: string;
  description: string;
  toolId: string;
  role: 'primary' | 'reasoning' | 'creative' | 'coding' | 'verification';
  modelId?: string;
  requiresApproval: boolean;
  approvalReason?: string;
  approvedBy?: string;
  status: AgentStepStatus;
  output?: string;
  sources?: { title: string; uri: string }[];
  error?: string;
  latencyMs?: number;
  startedAt?: string;
  completedAt?: string;
}

export interface AgentExecutionRecord {
  id: string;
  ownerId: string;
  projectId: string | null;
  goal: string;
  desiredOutcome: string;
  status:
    | 'planned'
    | 'running'
    | 'paused'
    | 'awaiting_approval'
    | 'completed'
    | 'cancelled'
    | 'failed';
  maxSteps: number;
  currentStepIndex: number;
  steps: AgentStepRecord[];
  finalDeliverable: string;
  executionHistory: { timestamp: string; event: string; detail: string }[];
  createdAt: string;
  updatedAt: string;
}

export type WorkflowNodeCategory =
  | 'ai_prompt'
  | 'model_select'
  | 'file_input'
  | 'web_research'
  | 'text_process'
  | 'translation'
  | 'summarization'
  | 'document_gen'
  | 'data_analysis'
  | 'conditional'
  | 'user_approval'
  | 'output';

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeCategory;
  label: string;
  x: number;
  y: number;
  config: Record<string, string>;
}

export interface WorkflowEdge {
  id: string;
  from: string;
  to: string;
  branch?: 'always' | 'true' | 'false';
}

export interface WorkflowDefinition {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowNodeExecutionLog {
  nodeId: string;
  nodeLabel: string;
  nodeType: WorkflowNodeCategory;
  status: 'completed' | 'failed' | 'awaiting_approval' | 'skipped';
  modelId?: string;
  latencyMs?: number;
  outputPreview: string;
  error?: string;
  timestamp: string;
}

export interface WorkflowRunRecord {
  id: string;
  workflowId: string;
  workflowName: string;
  ownerId: string;
  status: 'running' | 'awaiting_approval' | 'completed' | 'failed' | 'cancelled';
  inputText: string;
  pendingApprovalNodeId?: string;
  nodeOutputs: Record<string, string>;
  finalOutput: string;
  logs: WorkflowNodeExecutionLog[];
  startedAt: string;
  completedAt?: string;
}

export interface QualityEvaluationRecord {
  id: string;
  ownerId: string;
  targetLabel: string;
  sourcePrompt: string;
  evaluatedText: string;
  generatorModelId: string;
  reviewerModelId: string;
  overallStatus: 'Verified Strong' | 'Acceptable with Notes' | 'Revision Recommended';
  dimensions: {
    accuracy: { rating: 'Strong' | 'Adequate' | 'Weak'; note: string };
    relevance: { rating: 'Strong' | 'Adequate' | 'Weak'; note: string };
    completeness: { rating: 'Strong' | 'Adequate' | 'Weak'; note: string };
    instructionAdherence: { rating: 'Strong' | 'Adequate' | 'Weak'; note: string };
    sourceQuality: { rating: 'Strong' | 'Adequate' | 'Weak'; note: string };
    consistency: { rating: 'Strong' | 'Adequate' | 'Weak'; note: string };
  };
  limitations: string;
  revisionPrompt: string;
  createdAt: string;
}

export interface SearchHistoryItem {
  id: string;
  ownerId: string;
  query: string;
  filter: string;
  resultCount: number;
  timestamp: string;
}

export interface FailedJobRecord {
  id: string;
  source: 'agent' | 'workflow' | 'model';
  targetId: string;
  ownerId: string;
  error: string;
  timestamp: string;
}

export interface PersistentEcosystemData {
  users: WorkspaceUserRecord[];
  projects: WorkspaceProject[];
  conversations: SyncedConversation[];
  agentRuns: AgentExecutionRecord[];
  workflows: WorkflowDefinition[];
  workflowRuns: WorkflowRunRecord[];
  evaluations: QualityEvaluationRecord[];
  searchHistory: SearchHistoryItem[];
  failedJobs: FailedJobRecord[];
}

const DEFAULT_STORE_DATA: PersistentEcosystemData = {
  users: [],
  projects: [],
  conversations: [],
  agentRuns: [],
  workflows: [],
  workflowRuns: [],
  evaluations: [],
  searchHistory: [],
  failedJobs: [],
};

export class EcosystemStore {
  private readonly filePath: string;
  public data: PersistentEcosystemData;

  constructor(customFilePath?: string) {
    const baseDir = path.resolve(process.cwd(), 'data');
    const targetPath = customFilePath
      ? path.resolve(customFilePath)
      : path.resolve(baseDir, 'nova-ecosystem.json');

    // Enforce confinement within cwd/data or explicit test directory
    const allowedRoot = customFilePath ? path.dirname(targetPath) : baseDir;
    if (
      targetPath !== allowedRoot &&
      !targetPath.startsWith(allowedRoot + path.sep)
    ) {
      throw new Error('Invalid persistence file path.');
    }

    this.filePath = targetPath;
    this.data = this.loadFromDisk();
  }

  private loadFromDisk(): PersistentEcosystemData {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      if (!fs.existsSync(this.filePath)) {
        return structuredClone(DEFAULT_STORE_DATA);
      }
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<PersistentEcosystemData>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        projects: Array.isArray(parsed.projects) ? parsed.projects : [],
        conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
        agentRuns: Array.isArray(parsed.agentRuns) ? parsed.agentRuns : [],
        workflows: Array.isArray(parsed.workflows) ? parsed.workflows : [],
        workflowRuns: Array.isArray(parsed.workflowRuns) ? parsed.workflowRuns : [],
        evaluations: Array.isArray(parsed.evaluations) ? parsed.evaluations : [],
        searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
        failedJobs: Array.isArray(parsed.failedJobs) ? parsed.failedJobs : [],
      };
    } catch {
      return structuredClone(DEFAULT_STORE_DATA);
    }
  }

  public save(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('[NOVA Store] Failed to persist ecosystem state:', err);
    }
  }

  public recordFailedJob(
    source: 'agent' | 'workflow' | 'model',
    targetId: string,
    ownerId: string,
    error: string
  ): void {
    this.data.failedJobs.unshift({
      id: `job-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      source,
      targetId,
      ownerId,
      error,
      timestamp: new Date().toISOString(),
    });
    if (this.data.failedJobs.length > 80) {
      this.data.failedJobs.length = 80;
    }
    this.save();
  }
}
