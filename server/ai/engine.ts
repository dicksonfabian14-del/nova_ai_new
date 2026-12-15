import { GoogleGenAI, ThinkingLevel, type GenerateContentParameters } from '@google/genai';
import { AiModelRegistry, isGeminiKeyConfigured, isGroqKeyConfigured } from './registry.ts';
import type {
  ModelCapability,
  ModelRegistryEntry,
  ModelRole,
  RoleModelPreferences,
  RouteResolution,
} from './types.ts';

function getGeminiApiKey(): string {
  if (!isGeminiKeyConfigured()) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to execute AI requests.'
    );
  }
  return process.env.GEMINI_API_KEY!.trim();
}

function getGroqApiKey(): string {
  if (!isGroqKeyConfigured()) {
    throw new Error(
      'GROQ_API_KEY is not configured. Add your free Groq API key (console.groq.com) in Settings > Secrets.'
    );
  }
  return process.env.GROQ_API_KEY!.trim();
}

function extractTextFromContents(contents: GenerateContentParameters['contents']): string {
  if (typeof contents === 'string') return contents;
  const extractPart = (part: unknown): string => {
    if (typeof part === 'string') return part;
    if (part && typeof part === 'object') {
      const rec = part as Record<string, unknown>;
      if (typeof rec.text === 'string') return rec.text;
      if (rec.inlineData && typeof rec.inlineData === 'object') {
        const inline = rec.inlineData as { mimeType?: string };
        return `[Attached binary/media file: ${inline.mimeType || 'unknown'}]`;
      }
    }
    return '';
  };
  if (Array.isArray(contents)) {
    return contents
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && Array.isArray((item as { parts?: unknown[] }).parts)) {
          return (item as { parts: unknown[] }).parts.map(extractPart).filter(Boolean).join('\n');
        }
        return extractPart(item);
      })
      .filter(Boolean)
      .join('\n\n');
  }
  if (contents && typeof contents === 'object' && Array.isArray((contents as { parts?: unknown[] }).parts)) {
    return (contents as { parts: unknown[] }).parts.map(extractPart).filter(Boolean).join('\n\n');
  }
  return String(contents ?? '');
}

function buildGroqMessages(
  contents: GenerateContentParameters['contents'],
  config?: GenerateContentParameters['config']
): { messages: { role: 'system' | 'user'; content: string }[]; wantsJson: boolean } {
  const systemParts: string[] = [];
  if (typeof config?.systemInstruction === 'string' && config.systemInstruction.trim()) {
    systemParts.push(config.systemInstruction.trim());
  }
  const wantsJson = config?.responseMimeType === 'application/json';
  if (wantsJson) {
    systemParts.push('You MUST respond with valid JSON only (no markdown fences or extra commentary).');
    if (config?.responseSchema) {
      systemParts.push(`Expected JSON schema structure:\n${JSON.stringify(config.responseSchema)}`);
    }
  }
  const userText = extractTextFromContents(contents) || 'Hello';
  const messages: { role: 'system' | 'user'; content: string }[] = [];
  if (systemParts.length > 0) {
    messages.push({ role: 'system', content: systemParts.join('\n\n') });
  }
  messages.push({ role: 'user', content: userText });
  return { messages, wantsJson };
}

export function createStandardAiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getGeminiApiKey(),
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

export function createTtsAiClient(): GoogleGenAI {
  return new GoogleGenAI({
    apiKey: getGeminiApiKey(),
    apiVersion: 'v1beta',
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('timeout') ||
    msg.includes('econnreset')
  );
}

async function withTimeoutAndRetry<T>(
  fn: () => Promise<T>,
  timeoutMs = 30000,
  maxRetries = 3
): Promise<T> {
  let attempt = 0;
  let lastError: unknown;

  while (attempt <= maxRetries) {
    try {
      return await Promise.race([
        fn(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Request timed out after ${timeoutMs}ms`)), timeoutMs)
        ),
      ]);
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && isRetryableError(err)) {
        const delayMs = 800 * Math.pow(2, attempt); // 800ms, 1600ms, 3200ms
        await new Promise((r) => setTimeout(r, delayMs));
        attempt += 1;
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export class NovaAiEngine {
  public readonly registry: AiModelRegistry;
  private readonly onTelemetry?: (
    latencyMs: number,
    approxTokens: number,
    costUsd: number
  ) => void;

  constructor(
    registry: AiModelRegistry,
    onTelemetry?: (
      latencyMs: number,
      approxTokens: number,
      costUsd: number
    ) => void
  ) {
    this.registry = registry;
    this.onTelemetry = onTelemetry;
  }

  async executeContent(params: {
    toolId: string;
    requestedModelId?: string;
    requiredCapability?: ModelCapability;
    role?: ModelRole;
    preferences?: RoleModelPreferences;
    contents: GenerateContentParameters['contents'];
    config?: GenerateContentParameters['config'];
  }): Promise<{
    text: string;
    sources: { title: string; uri: string }[];
    resolution: RouteResolution;
    latencyMs: number;
    costUsd: number;
  }> {
    const start = Date.now();
    let resolution = this.registry.resolveRouteForTask(
      params.toolId,
      params.requestedModelId,
      params.requiredCapability,
      params.role,
      params.preferences
    );

    const resolveApiModelId = (model: ModelRegistryEntry): string => model.apiModelId || model.id;

    const toThinkingLevel = (level: ModelRegistryEntry['defaultThinkingLevel']): ThinkingLevel => {
      switch (level) {
        case 'HIGH':
          return ThinkingLevel.HIGH;
        case 'MEDIUM':
          return ThinkingLevel.MEDIUM;
        case 'LOW':
          return ThinkingLevel.LOW;
        case 'MINIMAL':
          return ThinkingLevel.MINIMAL;
        default:
          return ThinkingLevel.MEDIUM;
      }
    };

    const DEEP_REASONING_TOOLS = new Set(['code', 'research', 'data', 'document', 'file', 'evaluator']);
    const buildModelConfig = (model: ModelRegistryEntry): GenerateContentParameters['config'] => {
      const baseConfig = { ...(params.config ?? {}) };
      if (!baseConfig.thinkingConfig) {
        if (model.defaultThinkingLevel) {
          baseConfig.thinkingConfig = {
            thinkingLevel: toThinkingLevel(model.defaultThinkingLevel),
          };
        } else if (resolveApiModelId(model).startsWith('gemini-4-')) {
          const useHigh =
            DEEP_REASONING_TOOLS.has(params.toolId) ||
            params.role === 'reasoning' ||
            params.role === 'coding';
          baseConfig.thinkingConfig = {
            thinkingLevel: useHigh ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM,
          };
        }
      }
      return baseConfig;
    };

    const runWithModel = async (model: ModelRegistryEntry): Promise<{
      text: string;
      sources: { title: string; uri: string }[];
    }> => {
      if (model.providerId === 'groq') {
        const apiKey = getGroqApiKey();
        const { messages, wantsJson } = buildGroqMessages(params.contents, params.config);
        const groqRes = await withTimeoutAndRetry(async () => {
          const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              model: resolveApiModelId(model),
              messages,
              ...(wantsJson ? { response_format: { type: 'json_object' } } : {}),
            }),
          });
          if (!r.ok) {
            const errBody = await r.text().catch(() => '');
            throw new Error(`Groq API error (${r.status}): ${errBody || r.statusText}`);
          }
          return (await r.json()) as {
            choices?: { message?: { content?: string } }[];
          };
        });
        return {
          text: (groqRes.choices?.[0]?.message?.content ?? '').trim(),
          sources: [],
        };
      }

      const ai = createStandardAiClient();
      const response = await withTimeoutAndRetry(() =>
        ai.models.generateContent({
          model: resolveApiModelId(model),
          contents: params.contents,
          config: buildModelConfig(model),
        })
      );
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = chunks
        .map((c) => c.web)
        .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
        .map((w) => ({ title: w.title || w.uri, uri: w.uri }));
      return { text: (response.text ?? '').trim(), sources };
    };

    const isProviderKeyReady = (model: ModelRegistryEntry) =>
      model.providerId === 'groq' ? isGroqKeyConfigured() : isGeminiKeyConfigured();

    let result;
    try {
      result = await runWithModel(resolution.model);
    } catch (primaryErr) {
      const errMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
      const route = this.registry.toolRoutes.find((r) => r.toolId === params.toolId);
      const fallbackModel = route?.fallbackModelId
        ? this.registry.models.find(
            (m) =>
              m.id === route.fallbackModelId &&
              m.enabled &&
              m.availability === 'operational' &&
              m.id !== resolution.model.id &&
              isProviderKeyReady(m)
          )
        : undefined;

      this.registry.recordError(
        params.toolId,
        resolution.model.id,
        errMsg,
        fallbackModel?.id
      );

      if (!fallbackModel) {
        throw primaryErr;
      }

      resolution = {
        model: fallbackModel,
        requestedModelId: resolution.requestedModelId,
        routingMode: resolution.routingMode,
        roleUsed: resolution.roleUsed,
        fallbackUsed: true,
        fallbackReason: `Primary model (${resolution.model.displayName}) failed: ${errMsg}`,
      };
      result = await runWithModel(fallbackModel);
    }

    const { text, sources } = result;

    const latencyMs = Date.now() - start;
    const inputEst = Math.max(100, Math.round(JSON.stringify(params.contents).length / 4));
    const outputEst = Math.max(60, Math.round(text.length / 4));
    const costUsd = this.registry.recordSuccess(resolution.model.id, latencyMs, inputEst, outputEst);
    this.onTelemetry?.(latencyMs, inputEst + outputEst, costUsd);

    return { text, sources, resolution, latencyMs, costUsd };
  }

  async streamChat(params: {
    requestedModelId?: string;
    preferences?: RoleModelPreferences;
    contents: GenerateContentParameters['contents'];
    config?: GenerateContentParameters['config'];
    signal?: AbortSignal;
    onChunk: (deltaText: string) => void;
  }): Promise<{
    fullText: string;
    sources: { title: string; uri: string }[];
    resolution: RouteResolution;
    latencyMs: number;
    costUsd: number;
  }> {
    const start = Date.now();
    let resolution = this.registry.resolveRouteForTask(
      'chat',
      params.requestedModelId,
      'streaming',
      'primary',
      params.preferences
    );
    const executeStream = async (model: ModelRegistryEntry) => {
      if (model.providerId === 'groq') {
        const apiKey = getGroqApiKey();
        const { messages } = buildGroqMessages(params.contents, params.config);
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model: model.apiModelId || model.id,
            messages,
            stream: true,
          }),
          signal: params.signal,
        });
        if (!groqRes.ok || !groqRes.body) {
          const errBody = await groqRes.text().catch(() => '');
          throw new Error(`Groq API error (${groqRes.status}): ${errBody || groqRes.statusText}`);
        }

        const reader = groqRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullText = '';

        while (true) {
          if (params.signal?.aborted) break;
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data:')) continue;
            const data = trimmed.slice(5).trim();
            if (data === '[DONE]') continue;
            try {
              const parsed = JSON.parse(data) as {
                choices?: { delta?: { content?: string } }[];
              };
              const delta = parsed.choices?.[0]?.delta?.content ?? '';
              if (delta) {
                fullText += delta;
                params.onChunk(delta);
              }
            } catch {
              // Ignore partial chunk JSON
            }
          }
        }
        return { fullText, collectedSources: [] as { title: string; uri: string }[] };
      }

      const ai = createStandardAiClient();
      const streamConfig = { ...(params.config ?? {}) };
      if (!streamConfig.thinkingConfig && model.defaultThinkingLevel) {
        streamConfig.thinkingConfig = {
          thinkingLevel:
            model.defaultThinkingLevel === 'HIGH'
              ? ThinkingLevel.HIGH
              : model.defaultThinkingLevel === 'LOW'
                ? ThinkingLevel.LOW
                : model.defaultThinkingLevel === 'MINIMAL'
                  ? ThinkingLevel.MINIMAL
                  : ThinkingLevel.MEDIUM,
        };
      }
      const stream = await ai.models.generateContentStream({
        model: model.apiModelId || model.id,
        contents: params.contents,
        config: streamConfig,
      });

      let fullText = '';
      const collectedSources: { title: string; uri: string }[] = [];

      for await (const chunk of stream) {
        if (params.signal?.aborted) {
          break;
        }
        const delta = chunk.text ?? '';
        if (delta) {
          fullText += delta;
          params.onChunk(delta);
        }
        const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        for (const c of chunks) {
          if (c.web?.uri && !collectedSources.some((s) => s.uri === c.web!.uri)) {
            collectedSources.push({ title: c.web.title || c.web.uri, uri: c.web.uri });
          }
        }
      }
      return { fullText, collectedSources };
    };

    const isProviderKeyReady = (model: ModelRegistryEntry) =>
      model.providerId === 'groq' ? isGroqKeyConfigured() : isGeminiKeyConfigured();

    try {
      let streamed;
      try {
        streamed = await executeStream(resolution.model);
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        const route = this.registry.toolRoutes.find((r) => r.toolId === 'chat');
        const fallbackModel = route?.fallbackModelId
          ? this.registry.models.find(
              (m) =>
                m.id === route.fallbackModelId &&
                m.enabled &&
                m.availability === 'operational' &&
                m.id !== resolution.model.id &&
                isProviderKeyReady(m)
            )
          : undefined;

        this.registry.recordError('chat', resolution.model.id, msg, fallbackModel?.id);

        if (!fallbackModel || params.signal?.aborted) {
          throw primaryErr;
        }

        resolution = {
          model: fallbackModel,
          requestedModelId: resolution.requestedModelId,
          routingMode: resolution.routingMode,
          roleUsed: resolution.roleUsed,
          fallbackUsed: true,
          fallbackReason: `Primary model (${resolution.model.displayName}) failed: ${msg}`,
        };
        streamed = await executeStream(fallbackModel);
      }

      const latencyMs = Date.now() - start;
      const inputEst = Math.max(80, Math.round(JSON.stringify(params.contents).length / 4));
      const outputEst = Math.max(50, Math.round(streamed.fullText.length / 4));
      const costUsd = this.registry.recordSuccess(resolution.model.id, latencyMs, inputEst, outputEst);
      this.onTelemetry?.(latencyMs, inputEst + outputEst, costUsd);

      return {
        fullText: streamed.fullText.trim(),
        sources: streamed.collectedSources,
        resolution,
        latencyMs,
        costUsd,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.registry.recordError('chat', resolution.model.id, msg);
      throw err;
    }
  }

  async synthesizeSpeech(params: {
    text: string;
    voiceName: string;
    style: string;
  }): Promise<{ audioDataUrl: string; modelId: string; latencyMs: number; costUsd: number }> {
    const start = Date.now();
    const resolution = this.registry.resolveRouteForTask(
      'voice',
      'gemini-3.8-flash-lite-tts',
      'audio-tts'
    );
    const ttsAi = createTtsAiClient();

    try {
      const response = await withTimeoutAndRetry(() =>
        ttsAi.models.generateContent({
          model: resolution.model.id,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: params.text.trim().slice(0, 3000),
                  speechMetadata: { style: params.style },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: params.voiceName },
              },
            },
          },
        })
      );

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('Speech model returned an empty audio payload.');
      }

      const latencyMs = Date.now() - start;
      const inputEst = Math.max(40, Math.round(params.text.length / 4));
      const costUsd = this.registry.recordSuccess(resolution.model.id, latencyMs, inputEst, 250);
      this.onTelemetry?.(latencyMs, inputEst + 250, costUsd);

      return {
        audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
        modelId: resolution.model.id,
        latencyMs,
        costUsd,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.registry.recordError('voice', resolution.model.id, msg);
      throw err;
    }
  }

  async transcribeAudio(params: {
    dataBase64: string;
    mimeType: string;
    prompt: string;
  }): Promise<{ transcript: string; modelId: string; latencyMs: number; costUsd: number }> {
    const start = Date.now();
    const resolution = this.registry.resolveRouteForTask(
      'voice',
      'gemini-3.5-transcribe',
      'audio-transcribe'
    );
    const ai = createStandardAiClient();

    try {
      const response = await withTimeoutAndRetry(() =>
        ai.models.generateContent({
          model: resolution.model.id,
          contents: {
            parts: [
              { inlineData: { mimeType: params.mimeType, data: params.dataBase64 } },
              { text: params.prompt },
            ],
          },
        })
      );

      const transcript = (response.text ?? '').trim();
      const latencyMs = Date.now() - start;
      const outputEst = Math.max(40, Math.round(transcript.length / 4));
      const costUsd = this.registry.recordSuccess(resolution.model.id, latencyMs, 300, outputEst);
      this.onTelemetry?.(latencyMs, 300 + outputEst, costUsd);

      return { transcript, modelId: resolution.model.id, latencyMs, costUsd };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.registry.recordError('voice', resolution.model.id, msg);
      throw err;
    }
  }

  async testModelConnection(modelId: string): Promise<{
    ok: boolean;
    modelId: string;
    latencyMs: number;
    message: string;
  }> {
    const model = this.registry.models.find((m) => m.id === modelId);
    if (!model) {
      return { ok: false, modelId, latencyMs: 0, message: `Model "${modelId}" not registered.` };
    }
    if (model.providerId === 'groq') {
      if (!isGroqKeyConfigured()) {
        model.availability = 'unavailable';
        model.verified = false;
        return {
          ok: false,
          modelId,
          latencyMs: 0,
          message: 'GROQ_API_KEY is missing in environment secrets.',
        };
      }
      const start = Date.now();
      try {
        const apiKey = getGroqApiKey();
        await withTimeoutAndRetry(
          async () => {
            const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                model: model.apiModelId || model.id,
                messages: [{ role: 'user', content: 'Reply with OK' }],
                max_tokens: 10,
              }),
            });
            if (!r.ok) {
              const errBody = await r.text().catch(() => '');
              throw new Error(`Groq API error (${r.status}): ${errBody || r.statusText}`);
            }
          },
          12000,
          0
        );
        const latencyMs = Date.now() - start;
        model.availability = 'operational';
        model.enabled = true;
        model.verified = true;
        model.unavailableReason = undefined;
        model.latencyMs = latencyMs;
        model.lastCheckedAt = new Date().toISOString();
        return {
          ok: true,
          modelId,
          latencyMs,
          message: `Connected cleanly to Groq (${latencyMs} ms).`,
        };
      } catch (err) {
        const latencyMs = Date.now() - start;
        const msg = err instanceof Error ? err.message : String(err);
        model.availability = 'degraded';
        model.unavailableReason = msg;
        model.lastCheckedAt = new Date().toISOString();
        this.registry.recordError('health-check', modelId, msg);
        return { ok: false, modelId, latencyMs, message: msg };
      }
    }

    if (!isGeminiKeyConfigured()) {
      model.availability = 'unavailable';
      model.verified = false;
      return {
        ok: false,
        modelId,
        latencyMs: 0,
        message: 'GEMINI_API_KEY is missing in environment secrets.',
      };
    }

    const start = Date.now();
    try {
      if (model.id === 'gemini-3.8-flash-lite-tts' || model.id === 'gemini-3.8-flash-tts') {
        const ttsAi = createTtsAiClient();
        await withTimeoutAndRetry(
          () =>
            ttsAi.models.generateContent({
              model: model.id,
              contents: [{ role: 'user', parts: [{ text: 'Ping.' }] }],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
                },
              },
            }),
          15000,
          0
        );
      } else if (model.id === 'gemini-3.5-transcribe') {
        const ai = createStandardAiClient();
        await withTimeoutAndRetry(
          () =>
            ai.models.generateContent({
              model: 'gemini-3.5-flash-lite',
              contents: 'Reply OK',
            }),
          12000,
          0
        );
      } else {
        const ai = createStandardAiClient();
        await withTimeoutAndRetry(
          () =>
            ai.models.generateContent({
              model: model.apiModelId || model.id,
              contents: 'Reply with OK',
            }),
          12000,
          0
        );
      }

      const latencyMs = Date.now() - start;
      model.availability = 'operational';
      model.enabled = true;
      model.verified = true;
      model.unavailableReason = undefined;
      model.latencyMs = latencyMs;
      model.lastCheckedAt = new Date().toISOString();

      return {
        ok: true,
        modelId,
        latencyMs,
        message: `Connected cleanly (${latencyMs} ms).`,
      };
    } catch (err) {
      const latencyMs = Date.now() - start;
      const msg = err instanceof Error ? err.message : String(err);
      model.availability = 'degraded';
      model.unavailableReason = msg;
      model.lastCheckedAt = new Date().toISOString();
      this.registry.recordError('health-check', modelId, msg);
      return { ok: false, modelId, latencyMs, message: msg };
    }
  }
}
