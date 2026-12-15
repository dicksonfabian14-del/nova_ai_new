import { GoogleGenAI, ThinkingLevel, type GenerateContentParameters } from '@google/genai';
import { AiModelRegistry, isGeminiKeyConfigured } from './registry';
import type {
  ModelCapability,
  ModelRegistryEntry,
  ModelRole,
  RoleModelPreferences,
  RouteResolution,
} from './types';

function getGeminiApiKey(): string {
  if (!isGeminiKeyConfigured()) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your key in Settings > Secrets to execute AI requests.'
    );
  }
  return process.env.GEMINI_API_KEY!.trim();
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
  constructor(
    public readonly registry: AiModelRegistry,
    private readonly onTelemetry?: (
      latencyMs: number,
      approxTokens: number,
      costUsd: number
    ) => void
  ) {}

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

    const DEEP_REASONING_TOOLS = new Set(['code', 'research', 'data', 'document', 'file', 'evaluator']);
    const buildModelConfig = (model: ModelRegistryEntry): GenerateContentParameters['config'] => {
      const baseConfig = { ...(params.config ?? {}) };
      const isGemini4 = model.id.startsWith('gemini-4-');
      if (isGemini4 && !baseConfig.thinkingConfig) {
        const useHigh =
          DEEP_REASONING_TOOLS.has(params.toolId) ||
          params.role === 'reasoning' ||
          params.role === 'coding';
        baseConfig.thinkingConfig = {
          thinkingLevel: useHigh ? ThinkingLevel.HIGH : ThinkingLevel.MEDIUM,
        };
      }
      return baseConfig;
    };

    const runWithModel = async (model: ModelRegistryEntry) => {
      const ai = createStandardAiClient();
      return withTimeoutAndRetry(() =>
        ai.models.generateContent({
          model: model.id,
          contents: params.contents,
          config: buildModelConfig(model),
        })
      );
    };

    let response;
    try {
      response = await runWithModel(resolution.model);
    } catch (primaryErr) {
      const errMsg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
      const route = this.registry.toolRoutes.find((r) => r.toolId === params.toolId);
      const fallbackModel = route?.fallbackModelId
        ? this.registry.models.find(
            (m) =>
              m.id === route.fallbackModelId &&
              m.enabled &&
              m.availability === 'operational' &&
              m.id !== resolution.model.id
          )
        : undefined;

      this.registry.recordError(
        params.toolId,
        resolution.model.id,
        errMsg,
        fallbackModel?.id
      );

      if (!fallbackModel || !isGeminiKeyConfigured()) {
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
      response = await runWithModel(fallbackModel);
    }

    const text = (response.text ?? '').trim();
    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const sources = chunks
      .map((c) => c.web)
      .filter((w): w is { uri: string; title?: string } => Boolean(w?.uri))
      .map((w) => ({ title: w.title || w.uri, uri: w.uri }));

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
    const ai = createStandardAiClient();

    const executeStream = async (modelId: string) => {
      const stream = await ai.models.generateContentStream({
        model: modelId,
        contents: params.contents,
        config: params.config,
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

    try {
      let streamed;
      try {
        streamed = await executeStream(resolution.model.id);
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        const route = this.registry.toolRoutes.find((r) => r.toolId === 'chat');
        const fallbackModel = route?.fallbackModelId
          ? this.registry.models.find(
              (m) =>
                m.id === route.fallbackModelId &&
                m.enabled &&
                m.availability === 'operational' &&
                m.id !== resolution.model.id
            )
          : undefined;

        this.registry.recordError('chat', resolution.model.id, msg, fallbackModel?.id);

        if (!fallbackModel || params.signal?.aborted || !isGeminiKeyConfigured()) {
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
        streamed = await executeStream(fallbackModel.id);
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
              model: model.id,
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
