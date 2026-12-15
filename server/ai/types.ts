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

export type ModelAvailability =
  | 'operational'
  | 'degraded'
  | 'unavailable'
  | 'requires_paid_key';

export interface ModelRegistryEntry {
  id: string;
  apiModelId?: string;
  defaultThinkingLevel?: 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH';
  displayName: string;
  providerId: string;
  providerName: string;
  capabilities: ModelCapability[];
  roles: ModelRole[];
  availability: ModelAvailability;
  unavailableReason?: string;
  enabled: boolean;
  isDefault?: boolean;
  requiresPaidKey?: boolean;
  verified: boolean;
  contextLimitTokens: number;
  supportsStreaming: boolean;
  costPer1kInputUsd: number;
  costPer1kOutputUsd: number;
  latencyMs: number;
  requests24h: number;
  inputTokens24h: number;
  outputTokens24h: number;
  estimatedCost24hUsd: number;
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
  supportedCapabilities: ModelCapability[];
  lastError?: string;
}

export interface ToolRouteEntry {
  toolId: string;
  toolName: string;
  primaryModelId: string;
  fallbackModelId: string | null;
  requiredCapability: ModelCapability;
  preferredRole: ModelRole;
}

export interface AiErrorLog {
  id: string;
  timestamp: string;
  toolId: string;
  modelId: string;
  error: string;
  fallbackModelId?: string;
}

export interface RouteResolution {
  model: ModelRegistryEntry;
  requestedModelId: string;
  routingMode: RoutingMode;
  roleUsed: ModelRole;
  fallbackUsed: boolean;
  fallbackReason?: string;
}

export interface RoleModelPreferences {
  routingMode: RoutingMode;
  manualModelId?: string;
  preferredProviderId?: string;
  roleModels?: Partial<Record<ModelRole, string>>;
}
