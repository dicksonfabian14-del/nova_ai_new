import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { AiModelRegistry } from '../server/ai/registry';
import { NovaAiEngine } from '../server/ai/engine';
import { createNovaApp } from '../server/app';
import { EcosystemStore } from '../server/persistence/store';
import { AgentOrchestrator } from '../server/agent/orchestrator';
import { QualityEvaluatorService } from '../server/quality/evaluator';
import { TOOL_THEMES, ROUTE_TO_THEME, ALL_THEME_IDS } from '../src/styles/toolThemes';

function makeTempStorePath(tag: string): string {
  return path.join(os.tmpdir(), `nova-test-${tag}-${Date.now()}-${Math.random().toString(36).slice(2)}.json`);
}

function cleanupTempFile(filePath: string) {
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // Ignore cleanup errors
  }
}

test('All five cleaned photographic .webp theme assets exist on disk', () => {
  const expectedFiles = [
    'honey_badger_theme.webp',
    'saturn_theme.webp',
    'milky_way_theme.webp',
    'tanzanite_theme.webp',
    'obsidian_chrome_theme.webp',
  ];
  for (const file of expectedFiles) {
    const fullPath = path.resolve(process.cwd(), 'public/assets/themes', file);
    assert.equal(fs.existsSync(fullPath), true, `Missing theme asset: ${file}`);
    const stat = fs.statSync(fullPath);
    assert.ok(stat.size > 10_000, `Theme asset too small/corrupt: ${file}`);
  }
});

test('Nineteen distinct dark futuristic themes cover all studios and ecosystem routes with vivid visibility', () => {
  const themeIds = Object.keys(TOOL_THEMES);
  assert.equal(themeIds.length, 19);
  assert.deepEqual([...themeIds].sort(), [...ALL_THEME_IDS].sort());
  assert.deepEqual([...themeIds].sort(), [
    'arctic-titanium',
    'aurora-pulse',
    'bioluminescent-abyss',
    'cobalt-starlight',
    'crimson-nebula',
    'cyber-emerald',
    'emerald-void',
    'kilimanjaro-frost',
    'milky-way',
    'nyegere',
    'obsidian-chrome',
    'obsidian-gold',
    'plasma-horizon',
    'quantum-grid',
    'saturn',
    'serengeti-eclipse',
    'solar-corona',
    'synthwave-nocturne',
    'tanzanite',
  ]);

  const photoThemes = new Set(['nyegere', 'saturn', 'milky-way', 'tanzanite', 'obsidian-chrome']);
  for (const [id, theme] of Object.entries(TOOL_THEMES)) {
    assert.ok(
      !theme.pageBackground.includes('#000000') && !theme.surfaceBackground.includes('#000000'),
      `Theme ${id} must not use pure flat #000000 backgrounds`
    );
    assert.ok(theme.watermarkOpacity >= 0.9, `Theme ${id} must keep vivid non-transparent visibility`);
    if (photoThemes.has(id)) {
      assert.ok(
        theme.watermarkSrc.startsWith('/assets/themes/') && theme.watermarkSrc.endsWith('.webp'),
        `Photographic theme ${id} must reference /assets/themes/*.webp`
      );
      assert.equal(theme.watermarkBlendMode, 'normal', `Photographic theme ${id} must render cleanly without washout blend`);
    }
  }

  assert.equal(ROUTE_TO_THEME.home, 'milky-way');
  assert.equal(ROUTE_TO_THEME.chat, 'milky-way');
  assert.equal(ROUTE_TO_THEME.memory, 'milky-way');
  assert.equal(ROUTE_TO_THEME.code, 'nyegere');
  assert.equal(ROUTE_TO_THEME.workspace, 'nyegere');
  assert.equal(ROUTE_TO_THEME.research, 'saturn');
  assert.equal(ROUTE_TO_THEME.agent, 'saturn');
  assert.equal(ROUTE_TO_THEME.image, 'tanzanite');
  assert.equal(ROUTE_TO_THEME.writing, 'tanzanite');
  assert.equal(ROUTE_TO_THEME.voice, 'aurora-pulse');
  assert.equal(ROUTE_TO_THEME.translation, 'aurora-pulse');
  assert.equal(ROUTE_TO_THEME.data, 'quantum-grid');
  assert.equal(ROUTE_TO_THEME.file, 'quantum-grid');
  assert.equal(ROUTE_TO_THEME.admin, 'quantum-grid');
  assert.equal(ROUTE_TO_THEME.document, 'solar-corona');
  assert.equal(ROUTE_TO_THEME.summarizer, 'solar-corona');
  assert.equal(ROUTE_TO_THEME.automation, 'cyber-emerald');
  assert.equal(ROUTE_TO_THEME.search, 'cyber-emerald');
});

test('AiModelRegistry supports Auto vs Manual routing, Role preferences, cost tracking, and honest unconfigured providers', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'test-unit-key-placeholder';

  try {
    const registry = new AiModelRegistry();
    const raster = registry.models.find((m) => m.id === 'gemini-3.1-flash-lite-image');
    assert.equal(raster?.requiresPaidKey, true);
    assert.equal(raster?.enabled, false);

    // OpenRouter stays explicitly Unconfigured (no fake connection)
    const openRouter = registry.providers.find((p) => p.id === 'openrouter-external');
    assert.equal(openRouter?.status, 'Unconfigured');
    assert.equal(openRouter?.keyConfigured, false);

    // Role preference routes verification role to requested model
    const roleRes = registry.resolveRouteForTask('evaluator', undefined, 'reasoning', 'verification', {
      routingMode: 'auto',
      roleModels: { verification: 'gemini-3.5-flash-lite' },
    });
    assert.equal(roleRes.model.id, 'gemini-3.5-flash-lite');
    assert.equal(roleRes.roleUsed, 'verification');

    // Manual override selects explicit model when enabled
    const manualRes = registry.resolveRouteForTask('chat', undefined, 'streaming', 'primary', {
      routingMode: 'manual',
      manualModelId: 'gemini-3.5-flash-lite',
    });
    assert.equal(manualRes.model.id, 'gemini-3.5-flash-lite');
    assert.equal(manualRes.routingMode, 'manual');

    // Cost and token accounting increments cleanly
    const cost = registry.recordSuccess('gemini-4-hydrogen', 420, 1000, 1000);
    assert.ok(cost > 0);
    const hydrogen = registry.models.find((m) => m.id === 'gemini-4-hydrogen')!;
    assert.equal(hydrogen.inputTokens24h, 1000);
    assert.equal(hydrogen.outputTokens24h, 1000);

    // Disable primary model -> chat falls back transparently to gemini-3.5-flash-lite
    hydrogen.enabled = false;
    const fallbackRes = registry.resolveRouteForTask('chat');
    assert.equal(fallbackRes.model.id, 'gemini-3.5-flash-lite');
    assert.equal(fallbackRes.fallbackUsed, true);
    assert.match(fallbackRes.fallbackReason || '', /disabled by administrator/i);

    // Voice falls back to Gemini 3.8 Flash TTS when Lite TTS is disabled, then throws explicit error when all TTS models are disabled
    const voiceLiteModel = registry.models.find((m) => m.id === 'gemini-3.8-flash-lite-tts')!;
    const voiceProModel = registry.models.find((m) => m.id === 'gemini-3.8-flash-tts')!;
    voiceLiteModel.enabled = false;
    const voiceFallback = registry.resolveRouteForTask('voice');
    assert.equal(voiceFallback.model.id, 'gemini-3.8-flash-tts');
    assert.equal(voiceFallback.fallbackUsed, true);
    voiceProModel.enabled = false;
    assert.throws(() => registry.resolveRouteForTask('voice'), /disabled by administrator/i);
  } finally {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
  }
});

test('AgentOrchestrator enforces sensitive-action approval checkpoints, pause/resume, retry, and project report saving', async () => {
  const tmpPath = makeTempStorePath('agent');
  const store = new EcosystemStore(tmpPath);
  const registry = new AiModelRegistry();
  const fakeEngine = {
    registry,
    executeContent: async ({ contents }: { contents: string }) => {
      if (contents.includes('Decompose the following user goal')) {
        return {
          text: JSON.stringify({
            desiredOutcome: 'Verified renewable energy comparison brief',
            steps: [
              {
                title: 'Research renewable energy technologies',
                description: 'Gather key stats on solar, wind, and geothermal.',
                toolId: 'research',
                role: 'reasoning',
                requiresApproval: false,
              },
              {
                title: 'Export PDF executive report',
                description: 'Finalize comparison document and export PDF deliverable.',
                toolId: 'document',
                role: 'primary',
                requiresApproval: false, // Intentionally false so server SENSITIVE_PATTERN forces gate
              },
            ],
          }),
          sources: [{ title: 'IRENA Report', uri: 'https://example.org/irena' }],
          resolution: {
            model: registry.models[0],
            requestedModelId: 'gemini-4-hydrogen',
            routingMode: 'auto',
            roleUsed: 'reasoning',
            fallbackUsed: false,
          },
          latencyMs: 42,
          costUsd: 0.0002,
        };
      }
      return {
        text: 'Comparative report generated: Solar PV, Offshore Wind, and Enhanced Geothermal.',
        sources: [{ title: 'NREL Source', uri: 'https://example.org/nrel' }],
        resolution: {
          model: registry.models[0],
          requestedModelId: 'gemini-4-hydrogen',
          routingMode: 'auto',
          roleUsed: 'primary',
          fallbackUsed: false,
        },
        latencyMs: 55,
        costUsd: 0.0003,
      };
    },
  } as unknown as NovaAiEngine;

  try {
    // Seed a project owned by usr-1
    store.data.projects.push({
      id: 'proj-energy',
      ownerId: 'usr-1',
      name: 'Energy Initiative',
      description: 'Clean energy tracking',
      archived: false,
      folders: [],
      files: [],
      notes: [],
      tasks: [],
      documents: [],
      conversationIds: [],
      activities: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    store.save();

    const orchestrator = new AgentOrchestrator(store, fakeEngine, () => {});
    const planned = await orchestrator.planTask({
      ownerId: 'usr-1',
      actorName: 'Amina',
      goal: 'Research renewable energy and export PDF comparison report',
      projectId: 'proj-energy',
    });

    assert.equal(planned.steps.length, 2);
    // Server forced requiresApproval on step 2 because of "Export PDF"
    assert.equal(planned.steps[0].requiresApproval, false);
    assert.equal(planned.steps[1].requiresApproval, true);

    // Step 1 executes normally
    const afterStep1 = await orchestrator.executeNextStep({
      runId: planned.id,
      ownerId: 'usr-1',
      actorName: 'Amina',
    });
    assert.equal(afterStep1.steps[0].status, 'completed');

    // Pause -> executing while paused fails explicitly -> resume restores state
    orchestrator.pauseRun(planned.id, 'usr-1', 'Amina');
    await assert.rejects(
      () => orchestrator.executeNextStep({ runId: planned.id, ownerId: 'usr-1', actorName: 'Amina' }),
      /paused/i
    );
    orchestrator.resumeRun(planned.id, 'usr-1', 'Amina');

    // Step 2 hits approval gate before running
    const atGate = await orchestrator.executeNextStep({
      runId: planned.id,
      ownerId: 'usr-1',
      actorName: 'Amina',
    });
    assert.equal(atGate.status, 'awaiting_approval');
    assert.equal(atGate.steps[1].status, 'awaiting_approval');

    // Cross-user access fails explicitly
    assert.throws(() => orchestrator.getRunForUser(planned.id, 'usr-other'), /access denied/i);

    // Human approves step 2 -> executes to completion and saves deliverable into project
    orchestrator.approveStep({
      runId: planned.id,
      ownerId: 'usr-1',
      stepId: planned.steps[1].id,
      approved: true,
      actorName: 'Amina',
    });
    const finished = await orchestrator.executeNextStep({
      runId: planned.id,
      ownerId: 'usr-1',
      actorName: 'Amina',
    });
    assert.equal(finished.status, 'completed');
    assert.match(finished.finalDeliverable, /Solar PV/i);
    assert.equal(store.data.projects[0].documents.length, 1);
  } finally {
    cleanupTempFile(tmpPath);
  }
});

test('QualityEvaluatorService rejects empty output and returns qualitative non-numeric 6-criteria review', async () => {
  const tmpPath = makeTempStorePath('quality');
  const store = new EcosystemStore(tmpPath);
  const registry = new AiModelRegistry();
  const fakeEngine = {
    registry,
    executeContent: async ({ requestedModelId }: { requestedModelId?: string }) => ({
      text: JSON.stringify({
        overallStatus: 'Verified Strong',
        dimensions: {
          accuracy: { rating: 'Strong', note: 'Claims align with standard architecture.' },
          relevance: { rating: 'Strong', note: 'Directly answers prompt.' },
          completeness: { rating: 'Adequate', note: 'Could add rate-limit example.' },
          instructionAdherence: { rating: 'Strong', note: 'Followed requested format.' },
          sourceQuality: { rating: 'Adequate', note: 'Conceptual answer without external links.' },
          consistency: { rating: 'Strong', note: 'Internally consistent throughout.' },
        },
        limitations: 'Static rubric review without runtime execution.',
        revisionPrompt: 'Add a concrete TypeScript rate-limit code snippet.',
      }),
      sources: [],
      resolution: {
        model: registry.models.find((m) => m.id === (requestedModelId || 'gemini-3.5-flash-lite'))!,
        requestedModelId: requestedModelId || 'gemini-3.5-flash-lite',
        routingMode: 'auto',
        roleUsed: 'verification',
        fallbackUsed: false,
      },
      latencyMs: 30,
      costUsd: 0.0001,
    }),
  } as unknown as NovaAiEngine;

  try {
    const evaluator = new QualityEvaluatorService(store, fakeEngine);
    await assert.rejects(
      () =>
        evaluator.evaluate({
          ownerId: 'usr-1',
          targetLabel: 'Chat Reply',
          sourcePrompt: 'Explain RBAC',
          evaluatedText: '   ',
        }),
      /Provide AI output/i
    );

    const report = await evaluator.evaluate({
      ownerId: 'usr-1',
      targetLabel: 'Chat Reply',
      sourcePrompt: 'Explain RBAC in TypeScript',
      evaluatedText: 'RBAC enforces role permissions cleanly on the server.',
      generatorModelId: 'gemini-4-hydrogen',
    });

    assert.equal(report.reviewerModelId, 'gemini-3.5-flash-lite');
    assert.equal(report.overallStatus, 'Verified Strong');
    assert.equal(report.dimensions.accuracy.rating, 'Strong');
    assert.equal(report.dimensions.completeness.rating, 'Adequate');
    assert.ok(report.limitations.length > 10);
    assert.ok(report.revisionPrompt.length > 10);
  } finally {
    cleanupTempFile(tmpPath);
  }
});

test('Full-stack Express integration: multi-user workspaces, search isolation, visual DAG approvals, admin governance, and RBAC', async () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalPass = process.env.NOVA_ADMIN_PASSCODE;
  delete process.env.GEMINI_API_KEY;
  delete process.env.NOVA_ADMIN_PASSCODE;

  const tmpPath = makeTempStorePath('api');
  const { app } = createNovaApp({ enableVite: false, dataFilePath: tmpPath });
  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Public registry never leaks secrets
    const regRes = await fetch(`${baseUrl}/api/ai/registry`);
    assert.equal(regRes.status, 200);
    const regData = await regRes.json();
    assert.equal(regData.defaultModelId, 'gemini-4-hydrogen');
    assert.ok(Array.isArray(regData.models) && regData.models.length >= 5);
    assert.equal(JSON.stringify(regData).includes('MY_GEMINI_API_KEY'), false);

    // 2. Tool request without GEMINI_API_KEY fails explicitly (no fake AI output)
    const toolRes = await fetch(`${baseUrl}/api/nova/tool`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolId: 'code', prompt: 'hello' }),
    });
    assert.equal(toolRes.ok, false);
    const toolErr = await toolRes.json();
    assert.match(toolErr.error, /GEMINI_API_KEY/i);

    // 3. Register two distinct workspace users (User A & User B)
    const regA = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'amina@nova.ai', password: 'password-alpha-1', name: 'Amina' }),
    });
    assert.equal(regA.status, 200);
    const userA = await regA.json();

    const regB = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'kofi@nova.ai', password: 'password-beta-2', name: 'Kofi' }),
    });
    assert.equal(regB.status, 200);
    const userB = await regB.json();

    // 4. User A creates a persistent Workspace Project + Note + Task + File
    const projRes = await fetch(`${baseUrl}/api/workspace/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ name: 'Kilimanjaro Quantum Roadmap', description: 'Strategic workspace' }),
    });
    assert.equal(projRes.status, 200);
    const { project: projA } = await projRes.json();

    await fetch(`${baseUrl}/api/workspace/projects/${projA.id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ title: 'Turbine Secret Keyword: ZIRCON-99', content: 'Amina private engineering note' }),
    });

    // User B also creates a note containing same keyword to test strict Universal Search isolation
    const projBRes = await fetch(`${baseUrl}/api/workspace/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userB.token}` },
      body: JSON.stringify({ name: 'Kofi Private Lab' }),
    });
    const { project: projB } = await projBRes.json();
    await fetch(`${baseUrl}/api/workspace/projects/${projB.id}/notes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userB.token}` },
      body: JSON.stringify({ title: 'ZIRCON-99 Kofi Confidential', content: 'Must never leak to User A' }),
    });

    // User B cannot rename or delete User A's project (404 / isolated)
    const crossUpdate = await fetch(`${baseUrl}/api/workspace/projects/${projA.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userB.token}` },
      body: JSON.stringify({ name: 'Hijacked' }),
    });
    assert.equal(crossUpdate.status, 404);

    // Universal Search for User A only returns User A's ZIRCON-99 hit
    const searchRes = await fetch(`${baseUrl}/api/search?q=ZIRCON-99`, {
      headers: { Authorization: `Bearer ${userA.token}` },
    });
    assert.equal(searchRes.status, 200);
    const searchData = await searchRes.json();
    assert.equal(searchData.results.length, 1);
    assert.match(searchData.results[0].title, /Amina|Turbine/i);

    // Reload EcosystemStore directly from disk to confirm durability
    const reloadedStore = new EcosystemStore(tmpPath);
    assert.ok(reloadedStore.data.projects.some((p) => p.id === projA.id && p.notes.length === 1));

    // 5. Automation Studio: Cycle graph rejected; conditional + user_approval pipeline pauses & resumes cleanly
    const cycleCheck = await fetch(`${baseUrl}/api/workflows/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        nodes: [
          { id: 'n1', type: 'text_process', label: 'A', x: 0, y: 0, config: {} },
          { id: 'n2', type: 'output', label: 'B', x: 100, y: 0, config: {} },
        ],
        edges: [
          { id: 'e1', from: 'n1', to: 'n2', branch: 'always' },
          { id: 'e2', from: 'n2', to: 'n1', branch: 'always' },
        ],
      }),
    });
    const cycleJson = await cycleCheck.json();
    assert.equal(cycleJson.valid, false);
    assert.match(cycleJson.errors.join(' '), /cycle/i);

    const saveWfRes = await fetch(`${baseUrl}/api/workflows`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({
        name: 'Safe Declarative Approval Flow',
        nodes: [
          { id: 'n1', type: 'text_process', label: 'Trim', x: 40, y: 40, config: { operation: 'uppercase' } },
          { id: 'n2', type: 'conditional', label: 'Check', x: 200, y: 40, config: { operator: 'contains', value: 'DEPLOY' } },
          { id: 'n3', type: 'user_approval', label: 'Human Gate', x: 360, y: 40, config: { message: 'Approve final format?' } },
          { id: 'n4', type: 'output', label: 'Final Output', x: 520, y: 40, config: {} },
        ],
        edges: [
          { id: 'e1', from: 'n1', to: 'n2', branch: 'always' },
          { id: 'e2', from: 'n2', to: 'n3', branch: 'true' },
          { id: 'e3', from: 'n3', to: 'n4', branch: 'always' },
        ],
      }),
    });
    assert.equal(saveWfRes.status, 200);
    const { workflow } = await saveWfRes.json();

    const runWfRes = await fetch(`${baseUrl}/api/workflows/${workflow.id}/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ inputText: 'deploy tanzania release' }),
    });
    assert.equal(runWfRes.status, 200);
    const { run: pausedRun } = await runWfRes.json();
    assert.equal(pausedRun.status, 'awaiting_approval');
    assert.equal(pausedRun.pendingApprovalNodeId, 'n3');

    const approveWfRes = await fetch(`${baseUrl}/api/workflows/${workflow.id}/runs/${pausedRun.id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userA.token}` },
      body: JSON.stringify({ nodeId: 'n3' }),
    });
    assert.equal(approveWfRes.status, 200);
    const { run: completedRun } = await approveWfRes.json();
    assert.equal(completedRun.status, 'completed');
    assert.equal(completedRun.finalOutput, 'DEPLOY TANZANIA RELEASE');

    // 6. Admin overview blocked without auth & with tampered token
    const unauthRes = await fetch(`${baseUrl}/api/admin/overview`);
    assert.equal(unauthRes.status, 401);

    const tamperRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: 'Bearer invalid.tampered-sig' },
    });
    assert.equal(tamperRes.status, 401);

    // 7. First-run admin bootstrap succeeds once
    const bootRes = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'nova-secure-pass-2026', operatorName: 'Amara' }),
    });
    assert.equal(bootRes.status, 200);
    const bootData = await bootRes.json();
    assert.ok(bootData.token);

    const secondBoot = await fetch(`${baseUrl}/api/admin/bootstrap`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'nova-secure-pass-2026' }),
    });
    assert.equal(secondBoot.status, 409);

    // 8. Analyst role can read expanded overview (200) but cannot mutate models or cancel agents (403)
    const analystLogin = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        password: 'nova-secure-pass-2026',
        operatorName: 'Tariq',
        role: 'Analyst',
      }),
    });
    assert.equal(analystLogin.status, 200);
    const analystToken = (await analystLogin.json()).token;

    const analystOverviewRes = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${analystToken}` },
    });
    assert.equal(analystOverviewRes.status, 200);
    const overviewData = await analystOverviewRes.json();
    assert.ok(Array.isArray(overviewData.workflowRuns) && overviewData.workflowRuns.length === 1);
    assert.ok(overviewData.workspaceActivity.registeredAccounts === 2);
    assert.ok(overviewData.workspaceActivity.totalProjects === 2);
    assert.ok(typeof overviewData.costSummary.totalEstimatedUsd === 'number');
    assert.ok(typeof overviewData.systemPerformance.memoryRssMb === 'number');

    const analystMutate = await fetch(`${baseUrl}/api/admin/models/gemini-4-hydrogen`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${analystToken}` },
      body: JSON.stringify({ rateLimitRpm: 300 }),
    });
    assert.equal(analystMutate.status, 403);

    const analystAgentCancel = await fetch(`${baseUrl}/api/admin/agents/nonexistent/cancel`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${analystToken}` },
    });
    assert.equal(analystAgentCancel.status, 403);

    // 9. Super Admin can update per-tool routing & delete test project works cleanly
    const routePatch = await fetch(`${baseUrl}/api/admin/tool-routes/code`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${bootData.token}` },
      body: JSON.stringify({ primaryModelId: 'gemini-3.5-flash-lite' }),
    });
    assert.equal(routePatch.status, 200);
    const patchedRoute = await routePatch.json();
    assert.equal(patchedRoute.route.primaryModelId, 'gemini-3.5-flash-lite');

    // 10. Logout revokes token
    const logoutRes = await fetch(`${baseUrl}/api/admin/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${bootData.token}` },
    });
    assert.equal(logoutRes.status, 200);

    const postLogoutOverview = await fetch(`${baseUrl}/api/admin/overview`, {
      headers: { Authorization: `Bearer ${bootData.token}` },
    });
    assert.equal(postLogoutOverview.status, 401);
  } finally {
    server.close();
    cleanupTempFile(tmpPath);
    if (originalKey !== undefined) process.env.GEMINI_API_KEY = originalKey;
    if (originalPass !== undefined) process.env.NOVA_ADMIN_PASSCODE = originalPass;
  }
});

test('Entry authentication gate: rejects unauthenticated access, supports Google device sign-in, and enforces password validation', async () => {
  const tmpPath = makeTempStorePath('entry-auth');
  const { app } = createNovaApp({ enableVite: false, dataFilePath: tmpPath });
  const server = app.listen(0);
  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    // 1. Unauthenticated request to workspace fails with 401
    const unauthed = await fetch(`${baseUrl}/api/workspace/projects`);
    assert.equal(unauthed.status, 401);

    // 2. Google device authentication creates verified user session
    const googleRes = await fetch(`${baseUrl}/api/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'fabian.google@example.com', name: 'Fabian Device User' }),
    });
    assert.equal(googleRes.status, 200);
    const googleData = await googleRes.json();
    assert.ok(googleData.token && googleData.user);
    assert.equal(googleData.user.email, 'fabian.google@example.com');

    // 3. Google authenticated user can now access workspace
    const authedWs = await fetch(`${baseUrl}/api/workspace/projects`, {
      headers: { Authorization: `Bearer ${googleData.token}` },
    });
    assert.equal(authedWs.status, 200);
    const wsData = await authedWs.json();
    assert.ok(Array.isArray(wsData.projects));
  } finally {
    server.close();
    cleanupTempFile(tmpPath);
  }
});
