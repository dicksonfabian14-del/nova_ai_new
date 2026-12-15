import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Type } from '@google/genai';
import { AiModelRegistry } from './ai/registry.ts';
import { NovaAiEngine } from './ai/engine.ts';
import type { RoleModelPreferences } from './ai/types.ts';
import { EcosystemStore, type WorkspaceProject } from './persistence/store.ts';
import { UserAuthService, type AuthedUserRequest } from './auth/userSession.ts';
import { AgentOrchestrator } from './agent/orchestrator.ts';
import { WorkflowEngine } from './workflows/engine.ts';
import { UniversalSearchService, type SearchScope } from './search/service.ts';
import { QualityEvaluatorService } from './quality/evaluator.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

export function createNovaApp(options: { enableVite?: boolean; dataFilePath?: string } = {}) {
  const SESSION_SECRET =
    process.env.NOVA_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

  const registry = new AiModelRegistry();
  const store = new EcosystemStore(options.dataFilePath);
  const userAuth = new UserAuthService(store, SESSION_SECRET);

  // --- Server-Side Admin Auth & RBAC Store ---
  interface AdminSessionPayload {
    sub: string;
    role: string;
    exp: number;
    jti: string;
  }

  interface StoredCredential {
    salt: string;
    hash: string;
  }

  let claimedAdminCredential: StoredCredential | null = null;
  const revokedTokens = new Set<string>();

  function hashPassword(password: string, salt?: string): StoredCredential {
    const actualSalt = salt || crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
    return { salt: actualSalt, hash: derived };
  }

  function verifyPassword(password: string, stored: StoredCredential): boolean {
    const derived = crypto.scryptSync(password, stored.salt, 64);
    const expected = Buffer.from(stored.hash, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  function isEnvPasscodeSet(): boolean {
    return Boolean(
      process.env.NOVA_ADMIN_PASSCODE && process.env.NOVA_ADMIN_PASSCODE.trim().length > 0
    );
  }

  function signSessionToken(sub: string, role: string): string {
    const payload: AdminSessionPayload = {
      sub,
      role,
      exp: Date.now() + 1000 * 60 * 60 * 8,
      jti: crypto.randomBytes(12).toString('hex'),
    };
    const body = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
    return `${body}.${sig}`;
  }

  function verifySessionToken(token: string): AdminSessionPayload | null {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(body)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    try {
      const parsed = JSON.parse(
        Buffer.from(body, 'base64url').toString('utf-8')
      ) as AdminSessionPayload;
      if (!parsed.exp || parsed.exp < Date.now()) return null;
      if (revokedTokens.has(parsed.jti)) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  const adminState = {
    kpis: {
      activeUsers: 142,
      totalRequests: 0,
      tokensProcessed: 0,
      avgLatencyMs: 620,
      uptimePercent: 99.98,
      monthlySpendUsd: 12.4,
    },
    trafficSeries: [
      { day: 'Mon', requests: 28, tokensK: 14 },
      { day: 'Tue', requests: 34, tokensK: 19 },
      { day: 'Wed', requests: 41, tokensK: 22 },
      { day: 'Thu', requests: 39, tokensK: 20 },
      { day: 'Fri', requests: 52, tokensK: 29 },
      { day: 'Sat', requests: 21, tokensK: 11 },
      { day: 'Sun', requests: 14, tokensK: 8 },
    ],
    users: [
      {
        id: 'usr-1',
        name: 'Amara Okafor',
        email: 'amara@nova-workspace.io',
        role: 'Super Admin',
        status: 'Active' as const,
        lastActive: 'Just now',
        requestsToday: 18,
      },
      {
        id: 'usr-2',
        name: 'Juma Mwangi',
        email: 'juma@nova-workspace.io',
        role: 'Operations Admin',
        status: 'Active' as const,
        lastActive: '14m ago',
        requestsToday: 12,
      },
      {
        id: 'usr-3',
        name: 'Elena Vance',
        email: 'elena@nova-workspace.io',
        role: 'Security Auditor',
        status: 'Active' as const,
        lastActive: '1h ago',
        requestsToday: 7,
      },
      {
        id: 'usr-4',
        name: 'Tariq Hassan',
        email: 'tariq@nova-workspace.io',
        role: 'Analyst',
        status: 'Active' as const,
        lastActive: '3h ago',
        requestsToday: 5,
      },
    ],
    roles: [
      {
        id: 'role-super',
        name: 'Super Admin',
        description:
          'Unrestricted governance across users, roles, AI models, providers, billing, and security.',
        permissions: [
          'analytics:read',
          'users:manage',
          'roles:manage',
          'models:manage',
          'providers:manage',
          'billing:manage',
          'security:audit',
          'settings:manage',
        ],
        memberCount: 1,
      },
      {
        id: 'role-ops',
        name: 'Operations Admin',
        description: 'Manages AI models, per-tool routing, feature controls, and usage limits.',
        permissions: ['analytics:read', 'models:manage', 'settings:manage'],
        memberCount: 1,
      },
      {
        id: 'role-sec',
        name: 'Security Auditor',
        description: 'Inspects audit logs, error trails, and security posture.',
        permissions: ['analytics:read', 'security:audit'],
        memberCount: 1,
      },
      {
        id: 'role-analyst',
        name: 'Analyst',
        description: 'Read-only access to usage analytics and token telemetry.',
        permissions: ['analytics:read'],
        memberCount: 1,
      },
    ],
    featureControls: [
      {
        id: 'feat-search',
        name: 'Live Web Grounding',
        description:
          'Allow Deep Research and Chat to ground claims with live Google Search citations.',
        enabled: true,
      },
      {
        id: 'feat-voice',
        name: 'Neural Voice Synthesis & Transcription',
        description: 'Enable WAV speech generation and audio transcription in Voice Studio.',
        enabled: true,
      },
      {
        id: 'feat-uploads',
        name: 'Multimodal File Ingestion',
        description: 'Allow users to attach images, code, CSV, and text documents to prompts.',
        enabled: true,
      },
      {
        id: 'feat-memory',
        name: 'Persistent AI Memory Context',
        description: 'Inject saved user knowledge items into workspace sessions.',
        enabled: true,
      },
    ],
    auditLogs: [
      {
        id: 'aud-1',
        timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
        actor: 'System',
        action: 'Centralized AI Model Engine initialized',
        target: 'Model Registry',
        severity: 'Info' as 'Info' | 'Warning' | 'Critical',
      },
    ],
    notifications: [
      {
        id: 'not-1',
        title: 'Server-side RBAC active',
        detail:
          'All /api/admin endpoints verify HMAC Bearer tokens and role-based permissions.',
        channel: 'Security' as const,
        time: 'Active',
        read: false,
      },
    ],
    billing: {
      plan: 'NOVA Enterprise OS',
      cycle: 'Monthly',
      monthlyBudgetUsd: 200,
      currentSpendUsd: 12.4,
      seatsUsed: 4,
      seatsTotal: 25,
      invoices: [
        { id: 'INV-2026-12', date: '2026-12-01', amountUsd: 12.4, status: 'Pending' as const },
        { id: 'INV-2026-11', date: '2026-11-01', amountUsd: 148.0, status: 'Paid' as const },
      ],
    },
    settings: {
      workspaceName: 'NOVA AI Operating System',
      enforceAuditLog: true,
      allowFileUploads: true,
      maxTokensPerRequest: 8192,
      retentionDays: 90,
    },
    securityEvents: [
      {
        id: 'sec-1',
        timestamp: new Date().toISOString(),
        actor: 'System',
        category: 'Policy',
        detail: 'Server-side RBAC, rate limiting, and Workspace ownership checks active.',
        severity: 'Info' as 'Info' | 'Warning' | 'Critical',
      },
    ],
  };

  function recordSecurityEvent(
    actor: string,
    category: string,
    detail: string,
    severity: 'Info' | 'Warning' | 'Critical' = 'Info'
  ) {
    adminState.securityEvents.unshift({
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actor,
      category,
      detail,
      severity,
    });
    if (adminState.securityEvents.length > 60) adminState.securityEvents.length = 60;
  }

  function recordAudit(
    actor: string,
    action: string,
    target: string,
    severity: 'Info' | 'Warning' | 'Critical' = 'Info'
  ) {
    adminState.auditLogs.unshift({
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      actor,
      action,
      target,
      severity,
    });
    if (adminState.auditLogs.length > 60) adminState.auditLogs.length = 60;
    if (severity !== 'Info' || action.toLowerCase().includes('sign') || action.toLowerCase().includes('checkpoint')) {
      recordSecurityEvent(actor, action, target, severity);
    }
  }

  function recordUsageTelemetry(latencyMs: number, approxTokens: number, costUsd = 0) {
    adminState.kpis.totalRequests += 1;
    adminState.kpis.tokensProcessed += approxTokens;
    adminState.kpis.monthlySpendUsd = Number((adminState.kpis.monthlySpendUsd + costUsd).toFixed(6));
    adminState.billing.currentSpendUsd = adminState.kpis.monthlySpendUsd;
    adminState.kpis.avgLatencyMs = Math.round(
      adminState.kpis.avgLatencyMs * 0.75 + latencyMs * 0.25
    );
    const todaySlot = adminState.trafficSeries[adminState.trafficSeries.length - 1];
    if (todaySlot) {
      todaySlot.requests += 1;
      todaySlot.tokensK = Math.round((todaySlot.tokensK * 1000 + approxTokens) / 1000);
    }
  }

  const aiEngine = new NovaAiEngine(registry, recordUsageTelemetry);
  const agentOrchestrator = new AgentOrchestrator(store, aiEngine, recordAudit);
  const workflowEngine = new WorkflowEngine(store, aiEngine, recordAudit);
  const searchService = new UniversalSearchService(store);
  const qualityEvaluator = new QualityEvaluatorService(store, aiEngine);

  function getPermissionsForRole(roleName: string): string[] {
    const role = adminState.roles.find((r) => r.name === roleName);
    return role ? role.permissions : [];
  }

  interface AuthedRequest extends Request {
    adminSession?: AdminSessionPayload & { permissions: string[] };
  }

  function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      res
        .status(401)
        .json({ error: 'Authentication required. Sign in to the Admin Control Center.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    req.adminSession = {
      ...payload,
      permissions: getPermissionsForRole(payload.role),
    };
    next();
  }

  function requirePermission(permission: string) {
    return (req: AuthedRequest, res: Response, next: NextFunction) => {
      const perms = req.adminSession?.permissions ?? [];
      if (!perms.includes(permission)) {
        recordAudit(
          req.adminSession?.sub ?? 'Unknown',
          `Denied permission: ${permission}`,
          req.path,
          'Warning'
        );
        res.status(403).json({
          error: `Access denied. Your role (${req.adminSession?.role}) lacks "${permission}" permission.`,
        });
        return;
      }
      next();
    };
  }

  interface IncomingAttachment {
    name?: string;
    mimeType?: string;
    kind?: string;
    dataBase64?: string;
    textContent?: string;
  }

  function buildContentParts(prompt: string, attachments?: IncomingAttachment[]) {
    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];

    if (Array.isArray(attachments)) {
      for (const att of attachments.slice(0, 5)) {
        if (att.kind === 'image' && att.dataBase64 && att.mimeType) {
          parts.push({
            inlineData: { mimeType: att.mimeType, data: att.dataBase64 },
          });
        } else if (att.textContent) {
          parts.push({
            text: `[Attached File: ${att.name || 'document'}]\n${att.textContent.slice(0, 24000)}`,
          });
        }
      }
    }

    parts.push({ text: prompt });
    return parts;
  }

  const app = express();
  app.use(express.json({ limit: '12mb' }));
  app.use('/api', userAuth.rateLimitMiddleware(240));

  function sanitizePreferences(raw: unknown): RoleModelPreferences | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const obj = raw as Record<string, unknown>;
    return {
      routingMode: obj.routingMode === 'manual' ? 'manual' : 'auto',
      manualModelId: typeof obj.manualModelId === 'string' ? obj.manualModelId : undefined,
      preferredProviderId:
        typeof obj.preferredProviderId === 'string' && obj.preferredProviderId
          ? obj.preferredProviderId
          : undefined,
      roleModels:
        obj.roleModels && typeof obj.roleModels === 'object'
          ? (obj.roleModels as RoleModelPreferences['roleModels'])
          : undefined,
    };
  }

  function getOwnedProject(projectId: string, ownerId: string): WorkspaceProject | null {
    const project = store.data.projects.find((p) => p.id === projectId);
    if (!project || project.ownerId !== ownerId) return null;
    return project;
  }

  app.get('/api/health', (_req, res) => {
    registry.refreshKeyStatus();
    res.json({
      status: 'ok',
      service: 'nova-ai',
      providers: registry.providers,
    });
  });

  // ==========================================
  // PUBLIC MODEL REGISTRY & HEALTH
  // ==========================================
  app.get('/api/ai/registry', (_req, res) => {
    registry.refreshKeyStatus();
    res.json({
      defaultModelId: registry.getDefaultModelId(),
      models: registry.models,
      providers: registry.providers,
      toolRoutes: registry.toolRoutes,
    });
  });

  app.post('/api/ai/health-check', async (req, res) => {
    const modelId = typeof req.body?.modelId === 'string' ? req.body.modelId : registry.getDefaultModelId();
    const result = await aiEngine.testModelConnection(modelId);
    res.status(result.ok ? 200 : 503).json(result);
  });

  // ==========================================
  // STREAMING AI CHAT (SSE) & WORKSPACE TOOLS
  // ==========================================
  app.post('/api/nova/chat/stream', async (req, res) => {
    const {
      messages = [],
      modelId,
      enableSearch = false,
      attachments = [],
      memoryContext = '',
      preferences,
    } = req.body ?? {};
    const parsedPrefs = sanitizePreferences(preferences);

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Provide at least one message to start streaming.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const abortController = new AbortController();
    req.on('close', () => {
      abortController.abort();
    });

    try {
      const lastMsg = messages[messages.length - 1];
      const historyLines = messages
        .slice(0, -1)
        .slice(-10)
        .map(
          (m: { role: string; content: string }) =>
            `${m.role === 'user' ? 'User' : 'NOVA'}: ${m.content}`
        )
        .join('\n\n');

      const combinedPrompt = historyLines
        ? `Previous Conversation Context:\n${historyLines}\n\nLatest User Request:\n${String(lastMsg.content || '')}`
        : String(lastMsg.content || '');

      const systemInstruction = [
        'You are NOVA AI, a luminous, high-precision cognitive intelligence operating system.',
        'Respond clearly, directly, and accurately. Use clean formatting.',
        memoryContext ? `Active User AI Memory Context:\n${String(memoryContext).slice(0, 4000)}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const result = await aiEngine.streamChat({
        requestedModelId:
          parsedPrefs?.routingMode === 'auto'
            ? undefined
            : typeof modelId === 'string'
              ? modelId
              : undefined,
        preferences: parsedPrefs,
        contents: { parts: buildContentParts(combinedPrompt, attachments) },
        config: {
          systemInstruction,
          ...(enableSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
        signal: abortController.signal,
        onChunk: (delta) => {
          res.write(`data: ${JSON.stringify({ type: 'delta', text: delta })}\n\n`);
        },
      });

      res.write(
        `data: ${JSON.stringify({
          type: 'done',
          fullText: result.fullText,
          sources: result.sources,
          meta: {
            requestedModelId: result.resolution.requestedModelId,
            actualModelId: result.resolution.model.id,
            providerName: result.resolution.model.providerName,
            routingMode: result.resolution.routingMode,
            roleUsed: result.resolution.roleUsed,
            fallbackUsed: result.resolution.fallbackUsed,
            fallbackReason: result.resolution.fallbackReason,
            latencyMs: result.latencyMs,
            costUsd: result.costUsd,
          },
        })}\n\n`
      );
      res.end();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Streaming failed.';
      res.write(`data: ${JSON.stringify({ type: 'error', error: message })}\n\n`);
      res.end();
    }
  });

  app.post('/api/nova/tool', async (req, res) => {
    try {
      const {
        toolId,
        modelId,
        prompt = '',
        options = {},
        attachments = [],
        preferences,
      } = req.body ?? {};
      const parsedPrefs = sanitizePreferences(preferences);
      const effectiveRequestedModel =
        parsedPrefs?.routingMode === 'auto' ? undefined : typeof modelId === 'string' ? modelId : undefined;

      if (typeof toolId !== 'string') {
        res.status(400).json({ error: 'Missing toolId.' });
        return;
      }

      if (toolId === 'research') {
        const exec = await aiEngine.executeContent({
          toolId: 'research',
          requestedModelId: effectiveRequestedModel,
          preferences: parsedPrefs,
          contents: `Conduct an exhaustive, structured deep research investigation on:\n${prompt}\n\nDepth: ${options.depth || 'Comprehensive'}\n\nReturn an executive summary followed by structured analytical sections with concrete data, trends, and strategic implications.`,
          config: {
            tools: [{ googleSearch: {} }],
            systemInstruction:
              'You are NOVA Deep Research. Synthesize accurate, current, verifiable findings grounded in web search results.',
          },
        });

        res.json({
          result: { markdown: exec.text, sources: exec.sources },
          executionMeta: {
            requestedModelId: exec.resolution.requestedModelId,
            actualModelId: exec.resolution.model.id,
            providerName: exec.resolution.model.providerName,
            routingMode: exec.resolution.routingMode,
            roleUsed: exec.resolution.roleUsed,
            fallbackUsed: exec.resolution.fallbackUsed,
            fallbackReason: exec.resolution.fallbackReason,
            latencyMs: exec.latencyMs,
            costUsd: exec.costUsd,
          },
        });
        return;
      }

      if (toolId === 'data') {
        const exec = await aiEngine.executeContent({
          toolId: 'data',
          requestedModelId: effectiveRequestedModel,
          preferences: parsedPrefs,
          contents: {
            parts: buildContentParts(
              `Analyze this dataset or quantitative prompt and extract key KPIs, a clean numeric series suitable for charting, findings, and recommendations.\n\nDataset / Prompt:\n${prompt}`,
              attachments
            ),
          },
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overview: { type: Type.STRING },
                chartTitle: { type: Type.STRING },
                metrics: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      value: { type: Type.STRING },
                      delta: { type: Type.STRING },
                    },
                    required: ['label', 'value'],
                  },
                },
                series: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: { type: Type.STRING },
                      value: { type: Type.NUMBER },
                    },
                    required: ['label', 'value'],
                  },
                },
                findings: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['overview', 'chartTitle', 'metrics', 'series', 'findings', 'recommendations'],
            },
          },
        });

        res.json({
          result: JSON.parse(exec.text || '{}'),
          executionMeta: {
            requestedModelId: exec.resolution.requestedModelId,
            actualModelId: exec.resolution.model.id,
            providerName: exec.resolution.model.providerName,
            fallbackUsed: exec.resolution.fallbackUsed,
            fallbackReason: exec.resolution.fallbackReason,
            latencyMs: exec.latencyMs,
          },
        });
        return;
      }

      if (toolId === 'image') {
        if (options.mode === 'analyze') {
          if (!Array.isArray(attachments) || attachments.length === 0) {
            res.status(400).json({ error: 'Upload an image file to run Vision Critique.' });
            return;
          }
          const exec = await aiEngine.executeContent({
            toolId: 'image',
            requestedModelId: effectiveRequestedModel,
            preferences: parsedPrefs,
            contents: {
              parts: buildContentParts(
                prompt ||
                  'Provide a detailed visual critique, color palette breakdown, composition analysis, and lighting assessment of this image.',
                attachments
              ),
            },
          });
          res.json({
            result: { analysis: exec.text },
            executionMeta: {
              requestedModelId: exec.resolution.requestedModelId,
              actualModelId: exec.resolution.model.id,
              providerName: exec.resolution.model.providerName,
              routingMode: exec.resolution.routingMode,
              roleUsed: exec.resolution.roleUsed,
              fallbackUsed: exec.resolution.fallbackUsed,
              fallbackReason: exec.resolution.fallbackReason,
              latencyMs: exec.latencyMs,
              costUsd: exec.costUsd,
            },
          });
          return;
        }

        const aspect = options.aspectRatio || '16:9';
        const dims =
          aspect === '1:1'
            ? { w: 800, h: 800 }
            : aspect === '4:3'
              ? { w: 800, h: 600 }
              : aspect === '9:16'
                ? { w: 540, h: 960 }
                : { w: 960, h: 540 };

        const exec = await aiEngine.executeContent({
          toolId: 'image',
          requestedModelId: effectiveRequestedModel,
          preferences: parsedPrefs,
          contents: `Create a layered SVG visual composition (${dims.w}x${dims.h}, viewBox="0 0 ${dims.w} ${dims.h}") depicting:\n${prompt}\n\nStyle direction: ${options.style || 'Luminous Architecture'}\n\nRequirements:\n- Rich <defs> gradients, crisp layered geometric and organic <path> silhouettes, atmospheric depth.\n- Valid self-contained <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dims.w} ${dims.h}">...</svg> markup with no external URLs and no <script> tags.`,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                artDirection: { type: Type.STRING },
                palette: { type: Type.ARRAY, items: { type: Type.STRING } },
                svgMarkup: { type: Type.STRING },
              },
              required: ['title', 'artDirection', 'palette', 'svgMarkup'],
            },
          },
        });

        const parsed = JSON.parse(exec.text || '{}');
        if (typeof parsed.svgMarkup === 'string') {
          parsed.svgMarkup = parsed.svgMarkup
            .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
            .replace(/\son\w+="[^"]*"/gi, '')
            .replace(/\son\w+='[^']*'/gi, '');
        }
        res.json({
          result: parsed,
          executionMeta: {
            requestedModelId: exec.resolution.requestedModelId,
            actualModelId: exec.resolution.model.id,
            providerName: exec.resolution.model.providerName,
            routingMode: exec.resolution.routingMode,
            roleUsed: exec.resolution.roleUsed,
            fallbackUsed: exec.resolution.fallbackUsed,
            fallbackReason: exec.resolution.fallbackReason,
            latencyMs: exec.latencyMs,
            costUsd: exec.costUsd,
          },
        });
        return;
      }

      const toolInstructions: Record<string, string> = {
        document: `You are NOVA Document Studio. Create a polished ${options.docType || 'Technical Proposal'} in ${options.tone || 'Executive'} tone. Include clear sections and actionable substance.`,
        code: `You are NOVA Code Studio. Language: ${options.language || 'TypeScript'}. Task: ${options.task || 'Generate & Architect'}. Provide clean production code in fenced blocks followed by architectural notes.`,
        translation: `You are NOVA Neural Translator. Translate the provided text into ${options.targetLang || 'Swahili'} using a ${options.register || 'Natural & Culturally Accurate'} register, followed by brief linguistic notes.`,
        writing: `You are NOVA Writing Assistant. Mode: ${options.mode || 'Draft & Refine'}. Format: ${options.format || 'Editorial Brief'}. Deliver crisp, high-clarity prose.`,
        summarizer: `You are NOVA Summarizer. Format: ${options.format || 'Executive Takeaways'}. Distill the core thesis, critical evidence, and immediate action items cleanly.`,
        file: `You are NOVA File Analyzer. Inspect all attached files and answer the user's inquiry. Highlight structure, insights, risks, and next steps.`,
      };

      const exec = await aiEngine.executeContent({
        toolId,
        requestedModelId: effectiveRequestedModel,
        preferences: parsedPrefs,
        contents: {
          parts: buildContentParts(prompt || 'Analyze the attached content.', attachments),
        },
        config: {
          systemInstruction:
            toolInstructions[toolId] || 'You are NOVA AI. Deliver structured, accurate output.',
        },
      });

      res.json({
        result: { text: exec.text },
        executionMeta: {
          requestedModelId: exec.resolution.requestedModelId,
          actualModelId: exec.resolution.model.id,
          providerName: exec.resolution.model.providerName,
          fallbackUsed: exec.resolution.fallbackUsed,
          fallbackReason: exec.resolution.fallbackReason,
          latencyMs: exec.latencyMs,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Tool execution failed.';
      res
        .status(message.includes('GEMINI_API_KEY') || message.includes('GROQ_API_KEY') ? 400 : 500)
        .json({ error: message });
    }
  });

  app.post('/api/nova/voice/tts', async (req, res) => {
    try {
      const { text, voiceName = 'Kore', style = 'Clear, warm studio narrator' } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Enter text to synthesize speech.' });
        return;
      }
      const result = await aiEngine.synthesizeSpeech({ text, voiceName, style });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Speech synthesis failed.';
      res.status(message.includes('GEMINI_API_KEY') ? 400 : 500).json({ error: message });
    }
  });

  app.post('/api/nova/voice/transcribe', async (req, res) => {
    try {
      const {
        dataBase64,
        mimeType = 'audio/mp3',
        prompt = 'Transcribe this audio accurately with punctuation.',
      } = req.body ?? {};
      if (typeof dataBase64 !== 'string' || !dataBase64) {
        res.status(400).json({ error: 'Upload an audio file to transcribe.' });
        return;
      }
      const result = await aiEngine.transcribeAudio({ dataBase64, mimeType, prompt });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Audio transcription failed.';
      res.status(message.includes('GEMINI_API_KEY') ? 400 : 500).json({ error: message });
    }
  });

  // ==========================================
  // USER AUTHENTICATION (SCOPED WORKSPACE ACCESS)
  // ==========================================
  app.post('/api/auth/register', (req, res) => {
    try {
      const { email = '', name = '', password = '' } = req.body ?? {};
      const { user, token } = userAuth.registerUser(String(email), String(name), String(password));
      recordAudit(user.name, 'Registered Workspace Account', user.email, 'Info');
      res.json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    try {
      const { email = '', password = '' } = req.body ?? {};
      const { user, token } = userAuth.loginUser(String(email), String(password));
      recordAudit(user.name, 'Workspace Sign-In', user.email, 'Info');
      res.json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (err) {
      recordSecurityEvent(String(req.body?.email || 'Unknown'), 'Failed Workspace Login', 'Invalid credentials', 'Warning');
      res.status(401).json({ error: err instanceof Error ? err.message : 'Invalid credentials.' });
    }
  });

  app.post('/api/auth/google', (req, res) => {
    try {
      const { email = '', name = '' } = req.body ?? {};
      const { user, token } = userAuth.authenticateGoogleUser(String(email), String(name));
      recordAudit(user.name, 'Google Device Sign-In / Verification', user.email, 'Info');
      res.json({
        token,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Google authentication failed.' });
    }
  });

  app.post('/api/auth/logout', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    if (req.workspaceUser?.jti) {
      userAuth.revokeToken(req.workspaceUser.jti);
    }
    res.json({ ok: true });
  });

  app.get('/api/auth/me', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    res.json({ user: req.workspaceUser });
  });

  // ==========================================
  // MODULE 3: NOVA WORKSPACE (STRICT OWNERSHIP)
  // ==========================================
  app.get('/api/workspace/projects', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const ownerId = req.workspaceUser!.sub;
    const projects = store.data.projects.filter((p) => p.ownerId === ownerId);
    res.json({ projects });
  });

  app.post('/api/workspace/projects', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const ownerId = req.workspaceUser!.sub;
    const { name, description = '' } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'Project name is required.' });
      return;
    }
    const now = new Date().toISOString();
    const project: WorkspaceProject = {
      id: `prj-${crypto.randomBytes(6).toString('hex')}`,
      ownerId,
      name: name.trim().slice(0, 80),
      description: String(description).trim().slice(0, 400),
      archived: false,
      folders: [{ id: `fld-${crypto.randomBytes(4).toString('hex')}`, name: 'General', createdAt: now }],
      files: [],
      notes: [],
      tasks: [],
      documents: [],
      conversationIds: [],
      activities: [
        {
          id: `act-${crypto.randomBytes(4).toString('hex')}`,
          actor: req.workspaceUser!.name,
          action: 'Created project',
          timestamp: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };
    store.data.projects.unshift(project);
    store.save();
    res.json({ project });
  });

  app.patch('/api/workspace/projects/:id', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      recordSecurityEvent(req.workspaceUser!.email, 'Unauthorized Project Access', String(req.params.id), 'Warning');
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const { name, description, archived } = req.body ?? {};
    const now = new Date().toISOString();
    if (typeof name === 'string' && name.trim()) project.name = name.trim().slice(0, 80);
    if (typeof description === 'string') project.description = description.trim().slice(0, 400);
    if (typeof archived === 'boolean') project.archived = archived;
    project.updatedAt = now;
    project.activities.unshift({
      id: `act-${crypto.randomBytes(4).toString('hex')}`,
      actor: req.workspaceUser!.name,
      action: typeof archived === 'boolean' ? (archived ? 'Archived project' : 'Restored project') : 'Updated project details',
      timestamp: now,
    });
    store.save();
    res.json({ project });
  });

  app.delete('/api/workspace/projects/:id', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const idx = store.data.projects.findIndex(
      (p) => p.id === String(req.params.id) && p.ownerId === req.workspaceUser!.sub
    );
    if (idx === -1) {
      recordSecurityEvent(req.workspaceUser!.email, 'Unauthorized Project Delete', String(req.params.id), 'Warning');
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    store.data.projects.splice(idx, 1);
    store.save();
    res.json({ ok: true });
  });

  app.post('/api/workspace/projects/:id/folders', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const name = String(req.body?.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Folder name is required.' });
      return;
    }
    const now = new Date().toISOString();
    project.folders.push({ id: `fld-${crypto.randomBytes(4).toString('hex')}`, name: name.slice(0, 60), createdAt: now });
    project.updatedAt = now;
    store.save();
    res.json({ project });
  });

  app.post('/api/workspace/projects/:id/files', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const { name, folderId = null, mimeType = 'text/plain', size = 0, contentPreview = '' } = req.body ?? {};
    if (typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ error: 'File name is required.' });
      return;
    }
    const now = new Date().toISOString();
    project.files.unshift({
      id: `fil-${crypto.randomBytes(5).toString('hex')}`,
      name: name.trim().slice(0, 120),
      folderId: typeof folderId === 'string' ? folderId : null,
      mimeType: String(mimeType),
      size: Number(size) || 0,
      contentPreview: String(contentPreview).slice(0, 12000),
      createdAt: now,
    });
    project.activities.unshift({
      id: `act-${crypto.randomBytes(4).toString('hex')}`,
      actor: req.workspaceUser!.name,
      action: `Uploaded file ${name.trim()}`,
      timestamp: now,
    });
    project.updatedAt = now;
    store.save();
    res.json({ project });
  });

  app.delete('/api/workspace/projects/:id/files/:fileId', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    project.files = project.files.filter((f) => f.id !== String(req.params.fileId));
    project.updatedAt = new Date().toISOString();
    store.save();
    res.json({ project });
  });

  app.post('/api/workspace/projects/:id/notes', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const { title, content = '', folderId = null } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Note title is required.' });
      return;
    }
    const now = new Date().toISOString();
    project.notes.unshift({
      id: `nte-${crypto.randomBytes(5).toString('hex')}`,
      title: title.trim().slice(0, 100),
      content: String(content).slice(0, 20000),
      folderId: typeof folderId === 'string' ? folderId : null,
      updatedAt: now,
    });
    project.activities.unshift({
      id: `act-${crypto.randomBytes(4).toString('hex')}`,
      actor: req.workspaceUser!.name,
      action: `Added note "${title.trim()}"`,
      timestamp: now,
    });
    project.updatedAt = now;
    store.save();
    res.json({ project });
  });

  app.delete('/api/workspace/projects/:id/notes/:noteId', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    project.notes = project.notes.filter((n) => n.id !== String(req.params.noteId));
    project.updatedAt = new Date().toISOString();
    store.save();
    res.json({ project });
  });

  app.post('/api/workspace/projects/:id/tasks', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const { title, priority = 'medium', status = 'todo' } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim()) {
      res.status(400).json({ error: 'Task title is required.' });
      return;
    }
    const now = new Date().toISOString();
    project.tasks.unshift({
      id: `tsk-${crypto.randomBytes(5).toString('hex')}`,
      title: title.trim().slice(0, 140),
      priority: priority === 'high' || priority === 'low' ? priority : 'medium',
      status: status === 'in_progress' || status === 'done' ? status : 'todo',
      createdAt: now,
    });
    project.activities.unshift({
      id: `act-${crypto.randomBytes(4).toString('hex')}`,
      actor: req.workspaceUser!.name,
      action: `Added task "${title.trim()}"`,
      timestamp: now,
    });
    project.updatedAt = now;
    store.save();
    res.json({ project });
  });

  app.patch('/api/workspace/projects/:id/tasks/:taskId', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const task = project.tasks.find((t) => t.id === String(req.params.taskId));
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    const { status, priority, title } = req.body ?? {};
    if (status === 'todo' || status === 'in_progress' || status === 'done') task.status = status;
    if (priority === 'low' || priority === 'medium' || priority === 'high') task.priority = priority;
    if (typeof title === 'string' && title.trim()) task.title = title.trim();
    project.updatedAt = new Date().toISOString();
    store.save();
    res.json({ project });
  });

  app.delete('/api/workspace/projects/:id/tasks/:taskId', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    project.tasks = project.tasks.filter((t) => t.id !== String(req.params.taskId));
    project.updatedAt = new Date().toISOString();
    store.save();
    res.json({ project });
  });

  app.post('/api/workspace/projects/:id/documents', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const project = getOwnedProject(String(req.params.id), req.workspaceUser!.sub);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const { title, content, sourceTool = 'studio', modelId } = req.body ?? {};
    if (typeof title !== 'string' || typeof content !== 'string' || !content.trim()) {
      res.status(400).json({ error: 'Document title and content are required.' });
      return;
    }
    const now = new Date().toISOString();
    project.documents.unshift({
      id: `doc-${crypto.randomBytes(5).toString('hex')}`,
      title: title.trim().slice(0, 120),
      content: content.slice(0, 40000),
      sourceTool: String(sourceTool),
      modelId: typeof modelId === 'string' ? modelId : undefined,
      createdAt: now,
    });
    project.activities.unshift({
      id: `act-${crypto.randomBytes(4).toString('hex')}`,
      actor: req.workspaceUser!.name,
      action: `Saved document "${title.trim()}"`,
      timestamp: now,
    });
    project.updatedAt = now;
    store.save();
    res.json({ project });
  });

  app.post('/api/workspace/projects/:id/conversations', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const ownerId = req.workspaceUser!.sub;
    const project = getOwnedProject(String(req.params.id), ownerId);
    if (!project) {
      res.status(404).json({ error: 'Project not found or access denied.' });
      return;
    }
    const { conversationId, title = 'Attached Thread', model = 'gemini-4-hydrogen', messages = [] } = req.body ?? {};
    if (typeof conversationId !== 'string' || !conversationId) {
      res.status(400).json({ error: 'conversationId is required.' });
      return;
    }
    if (!project.conversationIds.includes(conversationId)) {
      project.conversationIds.unshift(conversationId);
    }
    const now = new Date().toISOString();
    const existingConv = store.data.conversations.find(
      (c) => c.id === conversationId && c.ownerId === ownerId
    );
    if (existingConv) {
      existingConv.projectId = project.id;
      existingConv.title = String(title);
      existingConv.model = String(model);
      if (Array.isArray(messages)) existingConv.messages = messages;
      existingConv.updatedAt = now;
    } else {
      store.data.conversations.unshift({
        id: conversationId,
        ownerId,
        projectId: project.id,
        title: String(title),
        model: String(model),
        messages: Array.isArray(messages) ? messages : [],
        updatedAt: now,
      });
    }
    project.activities.unshift({
      id: `act-${crypto.randomBytes(4).toString('hex')}`,
      actor: req.workspaceUser!.name,
      action: `Attached conversation "${String(title)}"`,
      timestamp: now,
    });
    project.updatedAt = now;
    store.save();
    res.json({ project });
  });

  app.post('/api/conversations/sync', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const ownerId = req.workspaceUser!.sub;
    const incoming = Array.isArray(req.body?.conversations)
      ? req.body.conversations
      : Array.isArray(req.body?.threads)
        ? req.body.threads
        : [];
    for (const c of incoming.slice(0, 50)) {
      if (!c || typeof c.id !== 'string') continue;
      const existing = store.data.conversations.find((item) => item.id === c.id && item.ownerId === ownerId);
      if (existing) {
        existing.title = String(c.title || existing.title);
        existing.model = String(c.model || existing.model);
        existing.messages = Array.isArray(c.messages) ? c.messages : existing.messages;
        existing.updatedAt = String(c.updatedAt || new Date().toISOString());
      } else {
        store.data.conversations.unshift({
          id: c.id,
          ownerId,
          projectId: null,
          title: String(c.title || 'Conversation'),
          model: String(c.model || 'gemini-4-hydrogen'),
          messages: Array.isArray(c.messages) ? c.messages : [],
          updatedAt: String(c.updatedAt || new Date().toISOString()),
        });
      }
    }
    store.save();
    res.json({ ok: true });
  });

  // ==========================================
  // MODULE 1: NOVA AGENT MODE
  // ==========================================
  app.get('/api/agents', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    res.json({ runs: agentOrchestrator.listRunsForUser(req.workspaceUser!.sub) });
  });

  app.post('/api/agents/plan', userAuth.requireUserAuth, async (req: AuthedUserRequest, res) => {
    try {
      const { goal = '', projectId = null, preferences } = req.body ?? {};
      const run = await agentOrchestrator.planTask({
        ownerId: req.workspaceUser!.sub,
        actorName: req.workspaceUser!.name,
        goal: String(goal),
        projectId: typeof projectId === 'string' ? projectId : null,
        preferences: sanitizePreferences(preferences),
      });
      res.json({ run });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Agent planning failed.';
      res.status(msg.includes('GEMINI_API_KEY') ? 400 : 400).json({ error: msg });
    }
  });

  app.post('/api/agents/:id/step', userAuth.requireUserAuth, async (req: AuthedUserRequest, res) => {
    try {
      const run = await agentOrchestrator.executeNextStep({
        runId: String(req.params.id),
        ownerId: req.workspaceUser!.sub,
        actorName: req.workspaceUser!.name,
        preferences: sanitizePreferences(req.body?.preferences),
      });
      res.json({ run });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Agent step failed.';
      res.status(msg.includes('access denied') ? 404 : 400).json({ error: msg });
    }
  });

  app.post('/api/agents/:id/approve', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    try {
      const { stepId, approved = true } = req.body ?? {};
      const run = agentOrchestrator.approveStep({
        runId: String(req.params.id),
        ownerId: req.workspaceUser!.sub,
        stepId: String(stepId || ''),
        approved: Boolean(approved),
        actorName: req.workspaceUser!.name,
      });
      res.json({ run });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Approval failed.' });
    }
  });

  app.post('/api/agents/:id/pause', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    try {
      const run = agentOrchestrator.pauseRun(
        String(req.params.id),
        req.workspaceUser!.sub,
        req.workspaceUser!.name
      );
      res.json({ run });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Pause failed.' });
    }
  });

  app.post('/api/agents/:id/resume', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    try {
      const run = agentOrchestrator.resumeRun(
        String(req.params.id),
        req.workspaceUser!.sub,
        req.workspaceUser!.name
      );
      res.json({ run });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Resume failed.' });
    }
  });

  app.post('/api/agents/:id/cancel', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    try {
      const run = agentOrchestrator.cancelRun(
        String(req.params.id),
        req.workspaceUser!.sub,
        req.workspaceUser!.name
      );
      res.json({ run });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Cancel failed.' });
    }
  });

  app.post('/api/agents/:id/retry', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    try {
      const run = agentOrchestrator.retryFailedStep(
        String(req.params.id),
        req.workspaceUser!.sub,
        String(req.body?.stepId || ''),
        req.workspaceUser!.name
      );
      res.json({ run });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Retry failed.' });
    }
  });

  // ==========================================
  // MODULE 4: NOVA AUTOMATION STUDIO
  // ==========================================
  app.get('/api/workflows', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const ownerId = req.workspaceUser!.sub;
    res.json({
      workflows: workflowEngine.listWorkflows(ownerId),
      runs: workflowEngine.listRuns(ownerId),
    });
  });

  app.post('/api/workflows/validate', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const { nodes = [], edges = [] } = req.body ?? {};
    res.json(workflowEngine.validateWorkflow(nodes, edges));
  });

  app.post('/api/workflows', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    try {
      const { id, name = 'Untitled Workflow', description = '', nodes = [], edges = [] } = req.body ?? {};
      const workflow = workflowEngine.saveWorkflow({
        ownerId: req.workspaceUser!.sub,
        id: typeof id === 'string' ? id : undefined,
        name: String(name),
        description: String(description),
        nodes,
        edges,
      });
      res.json({ workflow });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Workflow save failed.' });
    }
  });

  app.delete('/api/workflows/:id', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    try {
      workflowEngine.deleteWorkflow(String(req.params.id), req.workspaceUser!.sub);
      res.json({ ok: true });
    } catch (err) {
      res.status(404).json({ error: err instanceof Error ? err.message : 'Workflow not found.' });
    }
  });

  app.post('/api/workflows/:id/run', userAuth.requireUserAuth, async (req: AuthedUserRequest, res) => {
    try {
      const { inputText = '', preferences, existingRunId } = req.body ?? {};
      const run = await workflowEngine.executeWorkflow({
        workflowId: String(req.params.id),
        ownerId: req.workspaceUser!.sub,
        actorName: req.workspaceUser!.name,
        inputText: String(inputText),
        preferences: sanitizePreferences(preferences),
        existingRunId: typeof existingRunId === 'string' ? existingRunId : undefined,
      });
      res.json({ run });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Workflow execution failed.' });
    }
  });

  app.post('/api/workflows/:id/runs/:runId/approve', userAuth.requireUserAuth, async (req: AuthedUserRequest, res) => {
    try {
      const { nodeId = '', preferences } = req.body ?? {};
      const run = await workflowEngine.executeWorkflow({
        workflowId: String(req.params.id),
        ownerId: req.workspaceUser!.sub,
        actorName: req.workspaceUser!.name,
        inputText: '',
        preferences: sanitizePreferences(preferences),
        existingRunId: String(req.params.runId),
        approvedNodeId: String(nodeId),
      });
      res.json({ run });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Workflow approval failed.' });
    }
  });

  // ==========================================
  // MODULE 5: NOVA UNIVERSAL SEARCH
  // ==========================================
  app.get('/api/search', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    const query = String(req.query.q || '');
    const filter = String(req.query.filter || 'all') as SearchScope;
    const recordHistory = req.query.record === '1';
    const data = searchService.search({
      ownerId: req.workspaceUser!.sub,
      query,
      filter,
      recordHistory,
    });
    res.json(data);
  });

  // ==========================================
  // MODULE 6: NOVA QUALITY EVALUATOR
  // ==========================================
  app.post('/api/quality/evaluate', async (req, res) => {
    try {
      const authHeader = req.headers.authorization || '';
      const tokenPayload = authHeader.startsWith('Bearer ')
        ? userAuth.verifyUserToken(authHeader.slice(7).trim())
        : null;

      const {
        targetLabel = 'AI Output',
        sourcePrompt = '',
        evaluatedText = '',
        generatorModelId,
        preferences,
      } = req.body ?? {};

      const evaluation = await qualityEvaluator.evaluate({
        ownerId: tokenPayload?.sub,
        targetLabel: String(targetLabel),
        sourcePrompt: String(sourcePrompt),
        evaluatedText: String(evaluatedText),
        generatorModelId: typeof generatorModelId === 'string' ? generatorModelId : undefined,
        preferences: sanitizePreferences(preferences),
      });
      res.json({ evaluation });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Quality evaluation failed.';
      res.status(msg.includes('GEMINI_API_KEY') ? 400 : 400).json({ error: msg });
    }
  });

  app.get('/api/quality/evaluations', userAuth.requireUserAuth, (req: AuthedUserRequest, res) => {
    res.json({
      evaluations: store.data.evaluations.filter((e) => e.ownerId === req.workspaceUser!.sub),
    });
  });

  // ==========================================
  // SERVER-SIDE RBAC ADMIN CONTROL PLANE
  // ==========================================
  app.get('/api/admin/status', (_req, res) => {
    const envLocked = isEnvPasscodeSet();
    res.json({
      configured: envLocked || Boolean(claimedAdminCredential),
      envLocked,
      availableRoles: adminState.roles.map((r) => r.name),
    });
  });

  app.post('/api/admin/bootstrap', (req, res) => {
    if (isEnvPasscodeSet()) {
      res.status(409).json({
        error: 'Admin passcode is managed via NOVA_ADMIN_PASSCODE environment secret.',
      });
      return;
    }
    if (claimedAdminCredential) {
      res.status(409).json({ error: 'Admin credential already claimed. Please sign in.' });
      return;
    }
    const { password, operatorName = 'Lead Admin' } = req.body ?? {};
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }
    claimedAdminCredential = hashPassword(password);
    const role = 'Super Admin';
    const token = signSessionToken(operatorName, role);
    recordAudit(operatorName, 'Claimed initial admin credential', 'Admin Control Plane', 'Info');
    res.json({
      token,
      session: {
        actor: operatorName,
        role,
        permissions: getPermissionsForRole(role),
      },
    });
  });

  app.post('/api/admin/login', (req, res) => {
    const { password, operatorName = 'Amara Okafor', role = 'Super Admin' } = req.body ?? {};
    if (typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Enter your admin passcode.' });
      return;
    }

    let valid = false;
    if (isEnvPasscodeSet()) {
      const expected = Buffer.from(process.env.NOVA_ADMIN_PASSCODE!.trim());
      const provided = Buffer.from(password);
      valid = expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
    } else if (claimedAdminCredential) {
      valid = verifyPassword(password, claimedAdminCredential);
    } else {
      res.status(409).json({ error: 'Admin access not initialized. Claim initial password first.' });
      return;
    }

    if (!valid) {
      recordAudit(String(operatorName), 'Failed admin login attempt', 'Admin Session', 'Warning');
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const validRole = adminState.roles.some((r) => r.name === role) ? role : 'Super Admin';
    const token = signSessionToken(String(operatorName), validRole);
    recordAudit(String(operatorName), `Signed in as ${validRole}`, 'Admin Session', 'Info');
    res.json({
      token,
      session: {
        actor: String(operatorName),
        role: validRole,
        permissions: getPermissionsForRole(validRole),
      },
    });
  });

  app.post('/api/admin/logout', requireAdminAuth, (req: AuthedRequest, res) => {
    if (req.adminSession?.jti) {
      revokedTokens.add(req.adminSession.jti);
      recordAudit(req.adminSession.sub, 'Signed out of admin console', 'Admin Session', 'Info');
    }
    res.json({ ok: true });
  });

  app.get(
    '/api/admin/overview',
    requireAdminAuth,
    requirePermission('analytics:read'),
    (req: AuthedRequest, res) => {
      registry.refreshKeyStatus();
      const totalEstimatedUsd = registry.models.reduce((sum, m) => sum + m.estimatedCost24hUsd, 0);
      const totalInputTokens = registry.models.reduce((sum, m) => sum + m.inputTokens24h, 0);
      const totalOutputTokens = registry.models.reduce((sum, m) => sum + m.outputTokens24h, 0);

      res.json({
        ...adminState,
        models: registry.models,
        providers: registry.providers,
        toolRoutes: registry.toolRoutes,
        errorLogs: registry.errorLogs,
        agentExecutions: store.data.agentRuns.slice(0, 30).map((r) => ({
          id: r.id,
          ownerId: r.ownerId,
          goal: r.goal,
          status: r.status,
          stepCount: r.steps.length,
          completedSteps: r.steps.filter((s) => s.status === 'completed').length,
          createdAt: r.createdAt,
          updatedAt: r.updatedAt,
        })),
        workflowRuns: store.data.workflowRuns.slice(0, 30).map((r) => ({
          id: r.id,
          workflowId: r.workflowId,
          workflowName: r.workflowName,
          ownerId: r.ownerId,
          status: r.status,
          nodeCount: r.logs.length,
          startedAt: r.startedAt,
          completedAt: r.completedAt,
        })),
        failedJobs: store.data.failedJobs.slice(0, 30),
        costSummary: {
          totalEstimatedUsd: Number(totalEstimatedUsd.toFixed(6)),
          totalInputTokens,
          totalOutputTokens,
          monthlyBudgetUsd: adminState.billing.monthlyBudgetUsd,
        },
        workspaceActivity: {
          registeredAccounts: store.data.users.length,
          totalProjects: store.data.projects.length,
          totalWorkflows: store.data.workflows.length,
          recentEvaluations: store.data.evaluations.length,
        },
        systemPerformance: {
          uptimeSec: Math.round(process.uptime()),
          memoryRssMb: Math.round(process.memoryUsage().rss / (1024 * 1024)),
          avgLatencyMs: adminState.kpis.avgLatencyMs,
          errorCount24h: registry.errorLogs.length + store.data.failedJobs.length,
        },
        currentSession: {
          actor: req.adminSession!.sub,
          role: req.adminSession!.role,
          permissions: req.adminSession!.permissions,
        },
      });
    }
  );

  app.post(
    '/api/admin/agents/:id/cancel',
    requireAdminAuth,
    requirePermission('models:manage'),
    (req: AuthedRequest, res) => {
      const run = store.data.agentRuns.find((r) => r.id === String(req.params.id));
      if (!run) {
        res.status(404).json({ error: 'Agent execution not found.' });
        return;
      }
      run.status = 'cancelled';
      run.updatedAt = new Date().toISOString();
      run.executionHistory.push({
        timestamp: run.updatedAt,
        event: 'Admin Override Cancelled',
        detail: `Terminated by admin ${req.adminSession!.sub}`,
      });
      store.save();
      recordAudit(req.adminSession!.sub, 'Admin Cancelled Agent Run', run.id, 'Warning');
      res.json({ ok: true });
    }
  );

  app.post(
    '/api/admin/users',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthedRequest, res) => {
      const { name, email, role = 'Analyst' } = req.body ?? {};
      if (typeof name !== 'string' || !name.trim() || typeof email !== 'string' || !email.includes('@')) {
        res.status(400).json({ error: 'Provide a valid user name and email.' });
        return;
      }
      const newUser = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: adminState.roles.some((r) => r.name === role) ? role : 'Analyst',
        status: 'Active' as const,
        lastActive: 'Invited now',
        requestsToday: 0,
      };
      adminState.users.unshift(newUser);
      adminState.kpis.activeUsers += 1;
      adminState.billing.seatsUsed = adminState.users.length;
      recordAudit(req.adminSession!.sub, `Added user ${newUser.email}`, newUser.role, 'Info');
      res.json({ user: newUser });
    }
  );

  app.patch(
    '/api/admin/users/:id',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthedRequest, res) => {
      const user = adminState.users.find((u) => u.id === req.params.id);
      if (!user) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const { role, status } = req.body ?? {};
      if (role && adminState.roles.some((r) => r.name === role)) user.role = role;
      if (status === 'Active' || status === 'Suspended' || status === 'Invited') user.status = status;
      recordAudit(req.adminSession!.sub, `Updated user ${user.email}`, `${user.role} · ${user.status}`, 'Info');
      res.json({ user });
    }
  );

  app.delete(
    '/api/admin/users/:id',
    requireAdminAuth,
    requirePermission('users:manage'),
    (req: AuthedRequest, res) => {
      const idx = adminState.users.findIndex((u) => u.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const [removed] = adminState.users.splice(idx, 1);
      adminState.billing.seatsUsed = adminState.users.length;
      recordAudit(req.adminSession!.sub, `Removed user ${removed.email}`, 'User Directory', 'Warning');
      res.json({ ok: true });
    }
  );

  app.patch(
    '/api/admin/roles/:id',
    requireAdminAuth,
    requirePermission('roles:manage'),
    (req: AuthedRequest, res) => {
      const role = adminState.roles.find((r) => r.id === req.params.id);
      if (!role) {
        res.status(404).json({ error: 'Role not found.' });
        return;
      }
      const { permission } = req.body ?? {};
      if (typeof permission === 'string') {
        if (role.permissions.includes(permission)) {
          if (role.name === 'Super Admin' && permission === 'roles:manage') {
            res.status(400).json({ error: 'Cannot revoke roles:manage from Super Admin.' });
            return;
          }
          role.permissions = role.permissions.filter((p) => p !== permission);
        } else {
          role.permissions.push(permission);
        }
        recordAudit(req.adminSession!.sub, `Toggled permission ${permission}`, role.name, 'Warning');
      }
      res.json({ role });
    }
  );

  app.patch(
    '/api/admin/models/:id',
    requireAdminAuth,
    requirePermission('models:manage'),
    (req: AuthedRequest, res) => {
      const model = registry.models.find((m) => m.id === req.params.id);
      if (!model) {
        res.status(404).json({ error: 'Model not found.' });
        return;
      }
      const { enabled, rateLimitRpm, isDefault } = req.body ?? {};
      if (typeof enabled === 'boolean') {
        if (enabled && model.requiresPaidKey) {
          res.status(400).json({
            error: 'Paid-tier image models require selecting a billing-enabled key via Paid Model Flow.',
          });
          return;
        }
        model.enabled = enabled;
      }
      if (typeof rateLimitRpm === 'number' && rateLimitRpm >= 10) {
        model.rateLimitRpm = rateLimitRpm;
      }
      if (isDefault === true) {
        registry.models.forEach((m) => {
          m.isDefault = m.id === model.id;
        });
      }
      recordAudit(
        req.adminSession!.sub,
        `Updated model ${model.id}`,
        `enabled=${model.enabled} rpm=${model.rateLimitRpm}`,
        'Info'
      );
      res.json({ model });
    }
  );

  app.post(
    '/api/admin/models/:id/test',
    requireAdminAuth,
    requirePermission('models:manage'),
    async (req: AuthedRequest, res) => {
      const result = await aiEngine.testModelConnection(String(req.params.id));
      recordAudit(
        req.adminSession!.sub,
        `Tested model ${req.params.id}`,
        result.ok ? `OK (${result.latencyMs}ms)` : result.message,
        result.ok ? 'Info' : 'Warning'
      );
      res.json(result);
    }
  );

  app.patch(
    '/api/admin/tool-routes/:toolId',
    requireAdminAuth,
    requirePermission('models:manage'),
    (req: AuthedRequest, res) => {
      const route = registry.toolRoutes.find((r) => r.toolId === req.params.toolId);
      if (!route) {
        res.status(404).json({ error: 'Tool route not found.' });
        return;
      }
      const { primaryModelId, fallbackModelId } = req.body ?? {};
      if (typeof primaryModelId === 'string' && registry.models.some((m) => m.id === primaryModelId)) {
        route.primaryModelId = primaryModelId;
      }
      if (fallbackModelId === null || fallbackModelId === '') {
        route.fallbackModelId = null;
      } else if (
        typeof fallbackModelId === 'string' &&
        registry.models.some((m) => m.id === fallbackModelId)
      ) {
        route.fallbackModelId = fallbackModelId;
      }
      recordAudit(
        req.adminSession!.sub,
        `Updated tool route for ${route.toolName}`,
        `primary=${route.primaryModelId}, fallback=${route.fallbackModelId ?? 'none'}`,
        'Info'
      );
      res.json({ route });
    }
  );

  app.patch(
    '/api/admin/providers/:id',
    requireAdminAuth,
    requirePermission('providers:manage'),
    (req: AuthedRequest, res) => {
      const provider = registry.providers.find((p) => p.id === req.params.id);
      if (!provider) {
        res.status(404).json({ error: 'Provider not found.' });
        return;
      }
      const { status } = req.body ?? {};
      if (status === 'Connected' || status === 'Standby' || status === 'Degraded') {
        provider.status = status;
        recordAudit(req.adminSession!.sub, `Updated provider status to ${status}`, provider.name, 'Info');
      }
      res.json({ provider });
    }
  );

  app.patch(
    '/api/admin/features/:id',
    requireAdminAuth,
    requirePermission('settings:manage'),
    (req: AuthedRequest, res) => {
      const feat = adminState.featureControls.find((f) => f.id === req.params.id);
      if (!feat) {
        res.status(404).json({ error: 'Feature not found.' });
        return;
      }
      if (typeof req.body?.enabled === 'boolean') {
        feat.enabled = req.body.enabled;
        recordAudit(req.adminSession!.sub, `${feat.enabled ? 'Enabled' : 'Disabled'} feature`, feat.name, 'Info');
      }
      res.json({ feature: feat });
    }
  );

  app.patch(
    '/api/admin/billing',
    requireAdminAuth,
    requirePermission('billing:manage'),
    (req: AuthedRequest, res) => {
      const { monthlyBudgetUsd, plan } = req.body ?? {};
      if (typeof monthlyBudgetUsd === 'number' && monthlyBudgetUsd >= 50) {
        adminState.billing.monthlyBudgetUsd = monthlyBudgetUsd;
      }
      if (typeof plan === 'string' && plan.trim()) adminState.billing.plan = plan.trim();
      recordAudit(req.adminSession!.sub, 'Updated billing allocation', `$${adminState.billing.monthlyBudgetUsd}/mo`, 'Info');
      res.json({ billing: adminState.billing });
    }
  );

  app.patch(
    '/api/admin/settings',
    requireAdminAuth,
    requirePermission('settings:manage'),
    (req: AuthedRequest, res) => {
      const { workspaceName, enforceAuditLog, allowFileUploads, maxTokensPerRequest, retentionDays } =
        req.body ?? {};
      if (typeof workspaceName === 'string' && workspaceName.trim()) {
        adminState.settings.workspaceName = workspaceName.trim();
      }
      if (typeof enforceAuditLog === 'boolean') adminState.settings.enforceAuditLog = enforceAuditLog;
      if (typeof allowFileUploads === 'boolean') adminState.settings.allowFileUploads = allowFileUploads;
      if (typeof maxTokensPerRequest === 'number' && maxTokensPerRequest >= 512) {
        adminState.settings.maxTokensPerRequest = maxTokensPerRequest;
      }
      if (typeof retentionDays === 'number' && retentionDays >= 7) {
        adminState.settings.retentionDays = retentionDays;
      }
      recordAudit(req.adminSession!.sub, 'Saved workspace governance settings', adminState.settings.workspaceName, 'Info');
      res.json({ settings: adminState.settings });
    }
  );

  app.post(
    '/api/admin/notifications/read-all',
    requireAdminAuth,
    requirePermission('analytics:read'),
    (_req, res) => {
      adminState.notifications.forEach((n) => {
        n.read = true;
      });
      res.json({ notifications: adminState.notifications });
    }
  );

  // ==========================================
  // VITE / STATIC SERVING
  // ==========================================
  async function attachFrontendMiddleware() {
    if (!options.enableVite) return;
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'custom',
      });
      app.use(vite.middlewares);

      app.use(async (req, res, next) => {
        if (req.originalUrl.startsWith('/api')) {
          next();
          return;
        }
        try {
          const templatePath = path.resolve(ROOT_DIR, 'index.html');
          let template = fs.readFileSync(templatePath, 'utf-8');
          template = await vite.transformIndexHtml(req.originalUrl, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } catch (err) {
          vite.ssrFixStacktrace(err as Error);
          next(err);
        }
      });
    } else {
      const distDir = path.resolve(ROOT_DIR, 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return {
    app,
    registry,
    aiEngine,
    store,
    agentOrchestrator,
    workflowEngine,
    searchService,
    qualityEvaluator,
    attachFrontendMiddleware,
  };
}
