import type {
  AiErrorLog,
  ModelCapability,
  ModelRegistryEntry,
  ModelRole,
  ProviderConfigEntry,
  RoleModelPreferences,
  RouteResolution,
  ToolRouteEntry,
} from './types.ts';

export function isGeminiKeyConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0 && key !== 'MY_GEMINI_API_KEY');
}

export function isGroqKeyConfigured(): boolean {
  const key = process.env.GROQ_API_KEY;
  return Boolean(key && key.trim().length > 0 && key !== 'MY_GROQ_API_KEY');
}

export function createInitialProviders(): ProviderConfigEntry[] {
  const configured = isGeminiKeyConfigured();
  const groqConfigured = isGroqKeyConfigured();
  return [
    {
      id: 'google-gemini',
      name: 'Google Gemini API',
      adapter: 'GoogleGenAI (@google/genai)',
      status: configured ? 'Connected' : 'Unconfigured',
      endpoint: 'https://generativelanguage.googleapis.com',
      keyConfigured: configured,
      uptimePercent: configured ? 99.98 : 0,
      supportedCapabilities: [
        'text',
        'streaming',
        'code',
        'reasoning',
        'search',
        'vision',
        'audio-tts',
        'audio-transcribe',
        'image-svg',
      ],
      lastError: configured ? undefined : 'GEMINI_API_KEY not configured in environment secrets',
    },
    {
      id: 'gemini-grounding',
      name: 'Google Search Grounding Pipeline',
      adapter: 'GoogleGenAI Search Tool',
      status: configured ? 'Connected' : 'Unconfigured',
      endpoint: 'Gemini Search Grounding',
      keyConfigured: configured,
      uptimePercent: configured ? 99.95 : 0,
      supportedCapabilities: ['search', 'text'],
    },
    {
      id: 'groq',
      name: 'Groq Cloud (Free Tier)',
      adapter: 'OpenAI-Compatible REST',
      status: groqConfigured ? 'Connected' : 'Unconfigured',
      endpoint: 'https://api.groq.com/openai/v1',
      keyConfigured: groqConfigured,
      uptimePercent: groqConfigured ? 99.95 : 0,
      supportedCapabilities: ['text', 'streaming', 'code', 'reasoning'],
      lastError: groqConfigured
        ? undefined
        : 'GROQ_API_KEY not configured in Settings > Secrets',
    },
    {
      id: 'openrouter-external',
      name: 'OpenRouter External Gateway',
      adapter: 'OpenAI-Compatible REST',
      status: 'Unconfigured',
      endpoint: 'https://openrouter.ai/api/v1',
      keyConfigured: false,
      uptimePercent: 0,
      supportedCapabilities: ['text', 'streaming', 'code', 'reasoning'],
      lastError: 'External provider credentials not configured; models excluded from active routing.',
    },
  ];
}

export function createInitialModels(): ModelRegistryEntry[] {
  const configured = isGeminiKeyConfigured();
  const groqConfigured = isGroqKeyConfigured();
  const baseAvailability = configured ? 'operational' : 'unavailable';
  const groqAvailability = groqConfigured ? 'operational' : 'unavailable';
  const missingReason = configured
    ? undefined
    : 'Configure GEMINI_API_KEY in Settings > Secrets to activate this model.';
  const missingGroqReason = groqConfigured
    ? undefined
    : 'Configure GROQ_API_KEY in Settings > Secrets (free at console.groq.com) to activate this model.';

  return [
    {
      id: 'gemini-4-hydrogen',
      displayName: 'Gemini 4 Hydrogen (Flash Latest)',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
      roles: ['primary', 'reasoning', 'creative', 'coding'],
      availability: baseAvailability,
      unavailableReason: missingReason,
      enabled: true,
      isDefault: true,
      requiresPaidKey: false,
      verified: configured,
      contextLimitTokens: 1000000,
      supportsStreaming: true,
      costPer1kInputUsd: 0.00015,
      costPer1kOutputUsd: 0.0006,
      latencyMs: 620,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 120,
    },
    {
      id: 'gemini-flash-latest',
      apiModelId: 'gemini-4-hydrogen',
      defaultThinkingLevel: 'MEDIUM',
      displayName: 'Gemini Flash Latest',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
      roles: ['primary', 'reasoning', 'creative', 'coding', 'verification'],
      availability: baseAvailability,
      unavailableReason: missingReason,
      enabled: true,
      isDefault: false,
      requiresPaidKey: false,
      verified: configured,
      contextLimitTokens: 1000000,
      supportsStreaming: true,
      costPer1kInputUsd: 0.00015,
      costPer1kOutputUsd: 0.0006,
      latencyMs: 580,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 120,
    },
    {
      id: 'gemini-4-neon',
      displayName: 'Gemini 4 Neon (Pro Coding & STEM)',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
      roles: ['coding', 'reasoning', 'creative', 'primary'],
      availability: 'requires_paid_key',
      unavailableReason:
        'Gemini 4 Neon requires selecting a billing-enabled API key via Paid Model Flow.',
      enabled: false,
      requiresPaidKey: true,
      verified: false,
      contextLimitTokens: 1000000,
      supportsStreaming: true,
      costPer1kInputUsd: 0.00125,
      costPer1kOutputUsd: 0.005,
      latencyMs: 920,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 60,
    },
    {
      id: 'gemini-4-carbon',
      displayName: 'Gemini 4 Carbon (Deep Architecture & Audits)',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision'],
      roles: ['reasoning', 'verification', 'coding'],
      availability: 'requires_paid_key',
      unavailableReason:
        'Gemini 4 Carbon deep reasoning requires a billing-enabled API key via Paid Model Flow.',
      enabled: false,
      requiresPaidKey: true,
      verified: false,
      contextLimitTokens: 1000000,
      supportsStreaming: true,
      costPer1kInputUsd: 0.0025,
      costPer1kOutputUsd: 0.01,
      latencyMs: 1180,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 40,
    },
    {
      id: 'gemini-3.5-flash-lite',
      displayName: 'Gemini 3.5 Flash Lite',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
      roles: ['primary', 'coding', 'verification'],
      availability: baseAvailability,
      unavailableReason: missingReason,
      enabled: true,
      isDefault: false,
      requiresPaidKey: false,
      verified: configured,
      contextLimitTokens: 1000000,
      supportsStreaming: true,
      costPer1kInputUsd: 0.000075,
      costPer1kOutputUsd: 0.0003,
      latencyMs: 310,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 240,
    },
    {
      id: 'gemini-3.5-deep-reasoning',
      apiModelId: 'gemini-3.5-flash-lite',
      defaultThinkingLevel: 'HIGH',
      displayName: 'Gemini 3.5 Pro Reasoning',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
      roles: ['reasoning', 'coding', 'primary', 'verification', 'creative'],
      availability: baseAvailability,
      unavailableReason: missingReason,
      enabled: true,
      isDefault: false,
      requiresPaidKey: false,
      verified: configured,
      contextLimitTokens: 1000000,
      supportsStreaming: true,
      costPer1kInputUsd: 0.000075,
      costPer1kOutputUsd: 0.0003,
      latencyMs: 540,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 180,
    },
    {
      id: 'gemini-3.8-flash-tts',
      displayName: 'Gemini 3.8 Flash TTS (Voice Design)',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['audio-tts'],
      roles: ['creative'],
      availability: baseAvailability,
      unavailableReason: missingReason,
      enabled: true,
      requiresPaidKey: false,
      verified: configured,
      contextLimitTokens: 32000,
      supportsStreaming: false,
      costPer1kInputUsd: 0.0004,
      costPer1kOutputUsd: 0.0012,
      latencyMs: 860,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 60,
    },
    {
      id: 'gemini-3.8-flash-lite-tts',
      displayName: 'Gemini 3.8 Flash Lite TTS',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['audio-tts'],
      roles: ['creative'],
      availability: baseAvailability,
      unavailableReason: missingReason,
      enabled: true,
      requiresPaidKey: false,
      verified: configured,
      contextLimitTokens: 32000,
      supportsStreaming: false,
      costPer1kInputUsd: 0.0002,
      costPer1kOutputUsd: 0.0008,
      latencyMs: 780,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 60,
    },
    {
      id: 'gemini-3.5-transcribe',
      displayName: 'Gemini 3.5 Transcribe',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['audio-transcribe'],
      roles: ['primary'],
      availability: baseAvailability,
      unavailableReason: missingReason,
      enabled: true,
      requiresPaidKey: false,
      verified: configured,
      contextLimitTokens: 128000,
      supportsStreaming: false,
      costPer1kInputUsd: 0.00015,
      costPer1kOutputUsd: 0.0004,
      latencyMs: 540,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 60,
    },
    {
      id: 'gemini-nano-banana-3',
      displayName: 'Nano Banana 3 (4K Raster Studio)',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['image-raster'],
      roles: ['creative'],
      availability: 'requires_paid_key',
      unavailableReason:
        '4K raster image generation requires selecting a billing-enabled API key via Paid Model Flow.',
      enabled: false,
      requiresPaidKey: true,
      verified: false,
      contextLimitTokens: 32000,
      supportsStreaming: false,
      costPer1kInputUsd: 0.003,
      costPer1kOutputUsd: 0.015,
      latencyMs: 0,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 25,
    },
    {
      id: 'gemini-3.1-flash-lite-image',
      displayName: 'Gemini 3.1 Flash Lite Image (Raster)',
      providerId: 'google-gemini',
      providerName: 'Google Gemini API',
      capabilities: ['image-raster'],
      roles: ['creative'],
      availability: 'requires_paid_key',
      unavailableReason:
        'Photorealistic raster generation requires selecting a billing-enabled API key via Paid Model Flow.',
      enabled: false,
      requiresPaidKey: true,
      verified: false,
      contextLimitTokens: 32000,
      supportsStreaming: false,
      costPer1kInputUsd: 0.002,
      costPer1kOutputUsd: 0.01,
      latencyMs: 0,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 30,
    },
    {
      id: 'llama-3.3-70b-versatile',
      displayName: 'Llama 3.3 70B Versatile (Groq Free)',
      providerId: 'groq',
      providerName: 'Groq Cloud (Free Tier)',
      capabilities: ['text', 'streaming', 'code', 'reasoning', 'image-svg'],
      roles: ['primary', 'reasoning', 'coding', 'creative', 'verification'],
      availability: groqAvailability,
      unavailableReason: missingGroqReason,
      enabled: true,
      isDefault: false,
      requiresPaidKey: false,
      verified: groqConfigured,
      contextLimitTokens: 128000,
      supportsStreaming: true,
      costPer1kInputUsd: 0,
      costPer1kOutputUsd: 0,
      latencyMs: 240,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 30,
    },
    {
      id: 'llama-3.1-8b-instant',
      displayName: 'Llama 3.1 8B Instant (Groq Free)',
      providerId: 'groq',
      providerName: 'Groq Cloud (Free Tier)',
      capabilities: ['text', 'streaming', 'code', 'reasoning'],
      roles: ['primary', 'coding', 'verification'],
      availability: groqAvailability,
      unavailableReason: missingGroqReason,
      enabled: true,
      isDefault: false,
      requiresPaidKey: false,
      verified: groqConfigured,
      contextLimitTokens: 128000,
      supportsStreaming: true,
      costPer1kInputUsd: 0,
      costPer1kOutputUsd: 0,
      latencyMs: 140,
      requests24h: 0,
      inputTokens24h: 0,
      outputTokens24h: 0,
      estimatedCost24hUsd: 0,
      rateLimitRpm: 30,
    },
  ];
}

export function createInitialToolRoutes(): ToolRouteEntry[] {
  return [
    {
      toolId: 'chat',
      toolName: 'AI Chat',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'streaming',
      preferredRole: 'primary',
    },
    {
      toolId: 'code',
      toolName: 'Code Studio',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'code',
      preferredRole: 'coding',
    },
    {
      toolId: 'research',
      toolName: 'Deep Research',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'search',
      preferredRole: 'reasoning',
    },
    {
      toolId: 'image',
      toolName: 'Image Studio',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'image-svg',
      preferredRole: 'creative',
    },
    {
      toolId: 'document',
      toolName: 'Document Studio',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'text',
      preferredRole: 'primary',
    },
    {
      toolId: 'voice',
      toolName: 'Voice Studio (TTS)',
      primaryModelId: 'gemini-3.8-flash-lite-tts',
      fallbackModelId: null,
      requiredCapability: 'audio-tts',
      preferredRole: 'creative',
    },
    {
      toolId: 'translation',
      toolName: 'Translation',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'text',
      preferredRole: 'primary',
    },
    {
      toolId: 'writing',
      toolName: 'Writing Assistant',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'text',
      preferredRole: 'creative',
    },
    {
      toolId: 'summarizer',
      toolName: 'Summarizer',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'text',
      preferredRole: 'primary',
    },
    {
      toolId: 'data',
      toolName: 'Data Analysis',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'reasoning',
      preferredRole: 'reasoning',
    },
    {
      toolId: 'file',
      toolName: 'File Analyzer',
      primaryModelId: 'gemini-4-hydrogen',
      fallbackModelId: 'gemini-3.5-flash-lite',
      requiredCapability: 'vision',
      preferredRole: 'reasoning',
    },
    {
      toolId: 'evaluator',
      toolName: 'Quality Evaluator',
      primaryModelId: 'gemini-3.5-flash-lite',
      fallbackModelId: 'gemini-4-hydrogen',
      requiredCapability: 'reasoning',
      preferredRole: 'verification',
    },
  ];
}

export class AiModelRegistry {
  providers: ProviderConfigEntry[] = createInitialProviders();
  models: ModelRegistryEntry[] = createInitialModels();
  toolRoutes: ToolRouteEntry[] = createInitialToolRoutes();
  errorLogs: AiErrorLog[] = [];

  refreshKeyStatus() {
    const configured = isGeminiKeyConfigured();
    const groqConfigured = isGroqKeyConfigured();
    for (const p of this.providers) {
      if (p.id === 'openrouter-external') {
        p.keyConfigured = false;
        p.status = 'Unconfigured';
        continue;
      }
      if (p.id === 'groq') {
        p.keyConfigured = groqConfigured;
        p.uptimePercent = groqConfigured ? 99.95 : 0;
        if (!groqConfigured) {
          p.status = 'Unconfigured';
          p.lastError = 'GROQ_API_KEY not configured in Settings > Secrets';
        } else if (p.status === 'Unconfigured') {
          p.status = 'Connected';
          p.lastError = undefined;
        }
        continue;
      }
      p.keyConfigured = configured;
      p.uptimePercent = configured ? 99.98 : 0;
      if (!configured) {
        p.status = 'Unconfigured';
        p.lastError = 'GEMINI_API_KEY not configured';
      } else if (p.status === 'Unconfigured') {
        p.status = 'Connected';
        p.lastError = undefined;
      }
    }

    for (const m of this.models) {
      if (m.requiresPaidKey) continue;
      if (m.providerId === 'groq') {
        if (!groqConfigured) {
          m.availability = 'unavailable';
          m.verified = false;
          m.unavailableReason =
            'Configure GROQ_API_KEY in Settings > Secrets (free at console.groq.com) to activate this model.';
        } else if (m.availability === 'unavailable') {
          m.availability = 'operational';
          m.verified = true;
          m.unavailableReason = undefined;
        }
        continue;
      }
      if (!configured) {
        m.availability = 'unavailable';
        m.verified = false;
        m.unavailableReason = 'Configure GEMINI_API_KEY in Settings > Secrets.';
      } else if (m.availability === 'unavailable') {
        m.availability = 'operational';
        m.verified = true;
        m.unavailableReason = undefined;
      }
    }
  }

  getDefaultModelId(): string {
    return this.models.find((m) => m.isDefault)?.id ?? 'gemini-4-hydrogen';
  }

  resolveRouteForTask(
    toolId: string,
    requestedModelId?: string,
    requiredCapabilityOverride?: ModelCapability,
    roleOverride?: ModelRole,
    preferences?: RoleModelPreferences
  ): RouteResolution {
    this.refreshKeyStatus();
    const route = this.toolRoutes.find((r) => r.toolId === toolId);
    const neededCap = requiredCapabilityOverride ?? route?.requiredCapability ?? 'text';
    const roleUsed: ModelRole = roleOverride ?? route?.preferredRole ?? 'primary';
    const routingMode = preferences?.routingMode ?? (requestedModelId ? 'manual' : 'auto');

    const isUsable = (m?: ModelRegistryEntry): boolean =>
      Boolean(
        m &&
          m.enabled &&
          m.availability !== 'unavailable' &&
          m.availability !== 'requires_paid_key' &&
          m.capabilities.includes(neededCap)
      );

    // Check explicit manual model, then role preference, then tool primary, then auto best match
    let candidateId = requestedModelId;
    if (!candidateId && routingMode === 'manual' && preferences?.manualModelId) {
      candidateId = preferences.manualModelId;
    }
    if (!candidateId && preferences?.roleModels?.[roleUsed]) {
      candidateId = preferences.roleModels[roleUsed];
    }
    if (!candidateId) {
      candidateId = route?.primaryModelId || this.getDefaultModelId();
    }

    let primary = this.models.find((m) => m.id === candidateId);

    // If preferredProviderId is selected in Auto mode, prefer an operational model from that provider
    if (
      routingMode === 'auto' &&
      preferences?.preferredProviderId &&
      primary?.providerId !== preferences.preferredProviderId
    ) {
      const providerMatch = this.models.find(
        (m) => m.providerId === preferences.preferredProviderId && isUsable(m)
      );
      if (providerMatch) {
        primary = providerMatch;
        candidateId = providerMatch.id;
      }
    }

    if (primary && isUsable(primary)) {
      return {
        model: primary,
        requestedModelId: primary.id,
        routingMode,
        roleUsed,
        fallbackUsed: false,
      };
    }

    // Attempt configured fallback if available for the tool
    const fallbackId = route?.fallbackModelId;
    const fallback = fallbackId ? this.models.find((m) => m.id === fallbackId) : undefined;
    const reason = !primary
      ? `Requested model "${candidateId}" is not registered.`
      : !primary.enabled
        ? `Requested model "${primary.displayName}" is disabled by administrator.`
        : primary.unavailableReason ||
          `Requested model "${primary.displayName}" cannot satisfy "${neededCap}".`;

    if (fallback && isUsable(fallback)) {
      return {
        model: fallback,
        requestedModelId: candidateId,
        routingMode,
        roleUsed,
        fallbackUsed: true,
        fallbackReason: reason,
      };
    }

    // In auto mode, pick any usable model matching the role and capability
    if (routingMode === 'auto') {
      const autoMatch =
        this.models.find((m) => isUsable(m) && m.roles.includes(roleUsed)) ??
        this.models.find((m) => isUsable(m));
      if (autoMatch) {
        return {
          model: autoMatch,
          requestedModelId: candidateId,
          routingMode,
          roleUsed,
          fallbackUsed: true,
          fallbackReason: reason,
        };
      }
    }

    throw new Error(reason);
  }

  recordError(toolId: string, modelId: string, error: string, fallbackModelId?: string) {
    this.errorLogs.unshift({
      id: `err-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      toolId,
      modelId,
      error,
      fallbackModelId,
    });
    if (this.errorLogs.length > 80) {
      this.errorLogs.length = 80;
    }
  }

  recordSuccess(
    modelId: string,
    latencyMs: number,
    inputTokens = 250,
    outputTokens = 400
  ): number {
    const m = this.models.find((item) => item.id === modelId);
    if (!m) return 0;
    m.requests24h += 1;
    m.inputTokens24h += inputTokens;
    m.outputTokens24h += outputTokens;
    const callCost =
      (inputTokens / 1000) * m.costPer1kInputUsd + (outputTokens / 1000) * m.costPer1kOutputUsd;
    m.estimatedCost24hUsd = Number((m.estimatedCost24hUsd + callCost).toFixed(6));
    m.latencyMs = Math.round(m.latencyMs * 0.75 + latencyMs * 0.25);
    m.availability = 'operational';
    m.verified = true;
    m.lastCheckedAt = new Date().toISOString();
    return callCost;
  }
}
