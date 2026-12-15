export type ToolId =
  | 'chat'
  | 'image'
  | 'document'
  | 'code'
  | 'research'
  | 'voice'
  | 'translation'
  | 'writing'
  | 'summarizer'
  | 'data'
  | 'file'
  | 'memory';

export type EcosystemRoute = 'agent' | 'workspace' | 'automation' | 'search';

export type CategoryId =
  | 'intelligence'
  | 'agents'
  | 'workspace-hub'
  | 'creative'
  | 'developer'
  | 'automation-hub'
  | 'security'
  | 'connect';

export type CategoryRoute =
  | 'cat-intelligence'
  | 'cat-agents'
  | 'cat-workspace'
  | 'cat-creative'
  | 'cat-developer'
  | 'cat-automation'
  | 'cat-security'
  | 'cat-connect';

export type UtilityRoute = 'settings' | 'billing' | 'help';

export type ActiveRoute = 'home' | ToolId | EcosystemRoute | CategoryRoute | UtilityRoute | 'admin';

export type ThemeId =
  | 'nyegere'
  | 'saturn'
  | 'milky-way'
  | 'tanzanite'
  | 'aurora-pulse'
  | 'quantum-grid'
  | 'solar-corona'
  | 'cyber-emerald'
  | 'crimson-nebula'
  | 'kilimanjaro-frost'
  | 'obsidian-gold'
  | 'bioluminescent-abyss'
  | 'plasma-horizon'
  | 'arctic-titanium'
  | 'serengeti-eclipse'
  | 'synthwave-nocturne'
  | 'emerald-void'
  | 'cobalt-starlight';

export type WatermarkAssetKey =
  | 'badger'
  | 'saturn'
  | 'milky-way'
  | 'tanzanite'
  | 'aurora-pulse'
  | 'quantum-grid'
  | 'solar-corona'
  | 'cyber-emerald'
  | 'crimson-nebula'
  | 'kilimanjaro-frost'
  | 'obsidian-gold'
  | 'bioluminescent-abyss'
  | 'plasma-horizon'
  | 'arctic-titanium'
  | 'serengeti-eclipse'
  | 'synthwave-nocturne'
  | 'emerald-void'
  | 'cobalt-starlight';

export interface ThemeRotationSettings {
  autoRotate: boolean;
  intervalMs: number;
  scope: 'global' | 'home';
  pinnedThemeId: ThemeId | null;
  enabledThemeIds: ThemeId[];
}

export type ModelCapability =
  | 'text'
  | 'streaming'
  | 'code'
  | 'reasoning'
  | 'search'
  | 'vision'
  | 'audio-tts'
  | 'audio-transcribe'
  | 'image-svg'
  | 'image-raster';

export type ModelRole = 'primary' | 'reasoning' | 'creative' | 'coding' | 'verification';

export type RoutingMode = 'auto' | 'manual';

export interface RoleModelPreferences {
  routingMode: RoutingMode;
  manualModelId?: string;
  preferredProviderId?: string;
  roleModels?: Partial<Record<ModelRole, string>>;
}

export type ModelAvailability = 'operational' | 'degraded' | 'unavailable' | 'requires_paid_key';

export interface ModelRegistryEntry {
  id: string;
  apiModelId?: string;
  defaultThinkingLevel?: 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH';
  displayName: string;
  providerId: string;
  providerName: string;
  capabilities: ModelCapability[];
  roles?: ModelRole[];
  availability: ModelAvailability;
  unavailableReason?: string;
  enabled: boolean;
  isDefault?: boolean;
  requiresPaidKey?: boolean;
  verified?: boolean;
  contextLimitTokens: number;
  supportsStreaming: boolean;
  costPer1kInputUsd?: number;
  costPer1kOutputUsd?: number;
  latencyMs: number;
  requests24h: number;
  inputTokens24h?: number;
  outputTokens24h?: number;
  estimatedCost24hUsd?: number;
  rateLimitRpm: number;
  lastCheckedAt?: string;
}

export interface ProviderConfigEntry {
  id: string;
  name: string;
  adapter: string;
  status: 'Connected' | 'Standby' | 'Degraded' | 'Unconfigured';
  endpoint: string;
  keyConfigured: boolean;
  uptimePercent: number;
  supportedCapabilities?: ModelCapability[];
  lastError?: string;
}

export interface ToolRouteEntry {
  toolId: ToolId | 'evaluator';
  toolName: string;
  primaryModelId: string;
  fallbackModelId: string | null;
  requiredCapability: ModelCapability;
  preferredRole?: ModelRole;
}

export interface AiExecutionMeta {
  requestedModelId: string;
  actualModelId: string;
  providerName: string;
  routingMode?: RoutingMode;
  roleUsed?: ModelRole;
  fallbackUsed: boolean;
  fallbackReason?: string;
  latencyMs: number;
  costUsd?: number;
}

export interface AttachmentItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'image' | 'text' | 'audio' | 'binary';
  dataBase64?: string;
  textContent?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string;
  fallbackNote?: string;
  attachments?: { name: string; kind: string }[];
  createdAt: string;
}

export interface ConversationThread {
  id: string;
  title: string;
  toolId: ToolId;
  model: string;
  messages: ChatMessage[];
  updatedAt: string;
}

export interface MemoryEntry {
  id: string;
  category: 'Preference' | 'Project' | 'Fact' | 'Style';
  title: string;
  content: string;
  pinned: boolean;
  updatedAt: string;
}

export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortDesc: string;
  category: 'Core' | 'Create' | 'Analyze' | 'Memory';
  themeId: ThemeId;
  requiredCapability: ModelCapability;
  samplePrompt: string;
}

export interface DataAnalysisResult {
  overview: string;
  metrics: { label: string; value: string; delta?: string }[];
  chartTitle: string;
  series: { label: string; value: number }[];
  findings: string[];
  recommendations: string[];
}

export interface WorkspaceUser {
  id: string;
  email: string;
  name: string;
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
  role: ModelRole;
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

export type SearchScope =
  | 'all'
  | 'conversations'
  | 'projects'
  | 'documents'
  | 'notes'
  | 'files'
  | 'generated';

export interface UniversalSearchHit {
  id: string;
  category: Exclude<SearchScope, 'all'>;
  title: string;
  preview: string;
  parentTitle?: string;
  projectId?: string;
  updatedAt: string;
}

export interface SearchHistoryItem {
  id: string;
  ownerId: string;
  query: string;
  filter: string;
  resultCount: number;
  timestamp: string;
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

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Suspended' | 'Invited';
  lastActive: string;
  requestsToday: number;
}

export interface AdminRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  memberCount: number;
}

export interface AdminAuditLog {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  target: string;
  severity: 'Info' | 'Warning' | 'Critical';
}

export interface AiErrorLog {
  id: string;
  timestamp: string;
  toolId: string;
  modelId: string;
  error: string;
  fallbackModelId?: string;
}

export interface AdminNotification {
  id: string;
  title: string;
  detail: string;
  channel: 'Security' | 'Billing' | 'System';
  time: string;
  read: boolean;
}

export interface AdminOverviewPayload {
  kpis: {
    activeUsers: number;
    totalRequests: number;
    tokensProcessed: number;
    avgLatencyMs: number;
    uptimePercent: number;
    monthlySpendUsd: number;
  };
  trafficSeries: { day: string; requests: number; tokensK: number }[];
  users: AdminUser[];
  roles: AdminRole[];
  models: ModelRegistryEntry[];
  providers: ProviderConfigEntry[];
  toolRoutes: ToolRouteEntry[];
  featureControls: {
    id: string;
    name: string;
    description: string;
    enabled: boolean;
  }[];
  auditLogs: AdminAuditLog[];
  errorLogs: AiErrorLog[];
  notifications: AdminNotification[];
  agentExecutions?: Array<{
    id: string;
    ownerId: string;
    goal: string;
    status: string;
    stepCount: number;
    completedSteps: number;
    createdAt: string;
    updatedAt: string;
  }>;
  workflowRuns?: Array<{
    id: string;
    workflowId: string;
    workflowName: string;
    ownerId: string;
    status: string;
    nodeCount: number;
    startedAt: string;
    completedAt?: string;
  }>;
  failedJobs?: Array<{
    id: string;
    source: string;
    targetId: string;
    ownerId: string;
    error: string;
    timestamp: string;
  }>;
  securityEvents?: Array<{
    id: string;
    timestamp: string;
    actor: string;
    category: string;
    detail: string;
    severity: 'Info' | 'Warning' | 'Critical';
  }>;
  costSummary?: {
    totalEstimatedUsd: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    monthlyBudgetUsd: number;
  };
  workspaceActivity?: {
    registeredAccounts: number;
    totalProjects: number;
    totalWorkflows: number;
    recentEvaluations: number;
  };
  systemPerformance?: {
    uptimeSec: number;
    memoryRssMb: number;
    avgLatencyMs: number;
    errorCount24h: number;
  };
  billing: {
    plan: string;
    cycle: string;
    monthlyBudgetUsd: number;
    currentSpendUsd: number;
    seatsUsed: number;
    seatsTotal: number;
    invoices: { id: string; date: string; amountUsd: number; status: 'Paid' | 'Pending' }[];
  };
  settings: {
    workspaceName: string;
    enforceAuditLog: boolean;
    allowFileUploads: boolean;
    maxTokensPerRequest: number;
    retentionDays: number;
  };
  currentSession: {
    actor: string;
    role: string;
    permissions: string[];
  };
}

export const AUTHORIZED_ADMIN_EMAILS = [
  'fabiandickson14@gmail.com',
  'dicksonfabian82@gmail.com',
  'dicksonfabian14@gmail.com',
];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return AUTHORIZED_ADMIN_EMAILS.includes(email.toLowerCase().trim());
}

