import type { ActiveRoute, CategoryId, CategoryRoute, ThemeId, UtilityRoute } from '../types/nova';

export type CategoryToolIconKey =
  | 'chat'
  | 'memory'
  | 'translation'
  | 'search'
  | 'agent'
  | 'research'
  | 'workspace'
  | 'document'
  | 'summarizer'
  | 'file'
  | 'image'
  | 'voice'
  | 'writing'
  | 'code'
  | 'data'
  | 'automation'
  | 'security-account'
  | 'security-center'
  | 'security-rbac'
  | 'security-audit'
  | 'security-privacy'
  | 'connect-google'
  | 'connect-router'
  | 'connect-providers'
  | 'connect-models';

export interface CategoryToolItem {
  id: string;
  name: string;
  shortDesc: string;
  keywords: string[];
  icon: CategoryToolIconKey;
  themeId: ThemeId;
  route?: ActiveRoute;
  adminTab?: string;
  actionKind?: 'route' | 'auth-modal' | 'toggle-memory' | 'model-router';
  requiresAdmin?: boolean;
}

export interface NovaCategoryDefinition {
  id: CategoryId;
  route: CategoryRoute;
  number: string;
  name: string;
  shortName: string;
  shortDesc: string;
  themeId: ThemeId;
  tools: CategoryToolItem[];
}

export interface UtilityNavItem {
  route: UtilityRoute;
  name: string;
  shortDesc: string;
}

export const NOVA_CATEGORIES: NovaCategoryDefinition[] = [
  {
    id: 'intelligence',
    route: 'cat-intelligence',
    number: '01',
    name: 'NOVA INTELLIGENCE',
    shortName: 'Intelligence',
    shortDesc:
      'Conversational multimodal AI, persistent memory rules, multilingual translation, and cross-workspace search.',
    themeId: 'milky-way',
    tools: [
      {
        id: 'chat',
        name: 'AI Chat',
        shortDesc: 'Streaming multimodal dialogue with file attachments, web search, and memory context.',
        keywords: ['ai chat', 'multimodal ai', 'conversation', 'dialogue', 'streaming', 'attachments', 'vision'],
        icon: 'chat',
        themeId: 'milky-way',
        route: 'chat',
        actionKind: 'route',
      },
      {
        id: 'memory',
        name: 'AI Memory',
        shortDesc: 'Manage persistent preferences, project context, facts, and studio rules.',
        keywords: ['ai memory', 'preferences', 'context', 'rules', 'pinned memory'],
        icon: 'memory',
        themeId: 'milky-way',
        route: 'memory',
        actionKind: 'route',
      },
      {
        id: 'translation',
        name: 'Translation',
        shortDesc: 'Nuanced multilingual translation preserving register, tone, and idioms.',
        keywords: ['translation', 'translate', 'multilingual', 'language', 'swahili', 'localization'],
        icon: 'translation',
        themeId: 'aurora-pulse',
        route: 'translation',
        actionKind: 'route',
      },
      {
        id: 'search',
        name: 'Universal Search',
        shortDesc: 'Search instantaneously across owned projects, chats, files, notes, and outputs.',
        keywords: ['universal search', 'search', 'index', 'find', 'history', 'lookup'],
        icon: 'search',
        themeId: 'cyber-emerald',
        route: 'search',
        actionKind: 'route',
      },
    ],
  },
  {
    id: 'agents',
    route: 'cat-agents',
    number: '02',
    name: 'NOVA AGENTS',
    shortName: 'Agents',
    shortDesc:
      'Autonomous multi-step goal execution with human approval checkpoints and web-grounded research.',
    themeId: 'saturn',
    tools: [
      {
        id: 'agent',
        name: 'NOVA Agent Mode',
        shortDesc: 'Decompose complex goals into multi-step plans with role routing and approval gates.',
        keywords: [
          'nova agent mode',
          'multi-agent system',
          'autonomous agent',
          'personal ai agent',
          'business ai agent',
          'planner',
          'approval',
        ],
        icon: 'agent',
        themeId: 'saturn',
        route: 'agent',
        actionKind: 'route',
      },
      {
        id: 'research',
        name: 'Deep Research',
        shortDesc: 'Web-grounded research agent with live citations, planning, and synthesis reports.',
        keywords: ['deep research', 'research agent', 'web search', 'citations', 'synthesis', 'sources'],
        icon: 'research',
        themeId: 'saturn',
        route: 'research',
        actionKind: 'route',
      },
    ],
  },
  {
    id: 'workspace-hub',
    route: 'cat-workspace',
    number: '03',
    name: 'NOVA WORKSPACE',
    shortName: 'Workspace',
    shortDesc:
      'Persistent project vaults, folder & file management, notes, tasks, documents, and executive summaries.',
    themeId: 'nyegere',
    tools: [
      {
        id: 'workspace',
        name: 'NOVA Workspace',
        shortDesc: 'Organize persistent projects, folders, files, notes, tasks, and saved documents.',
        keywords: [
          'nova workspace',
          'project management',
          'file management',
          'notes',
          'task management',
          'folders',
          'projects',
        ],
        icon: 'workspace',
        themeId: 'nyegere',
        route: 'workspace',
        actionKind: 'route',
      },
      {
        id: 'document',
        name: 'Document Studio',
        shortDesc: 'Document ingestion, structured Q&A, technical specifications, and editorial drafting.',
        keywords: ['document studio', 'documents', 'drafting', 'specifications', 'proposals', 'q&a'],
        icon: 'document',
        themeId: 'solar-corona',
        route: 'document',
        actionKind: 'route',
      },
      {
        id: 'summarizer',
        name: 'Summarizer',
        shortDesc: 'Distill dense reports, memos, and transcripts into executive takeaways.',
        keywords: ['summarizer', 'summary', 'executive', 'bullets', 'transcript', 'action items'],
        icon: 'summarizer',
        themeId: 'solar-corona',
        route: 'summarizer',
        actionKind: 'route',
      },
      {
        id: 'file',
        name: 'File Analyzer',
        shortDesc: 'Inspect uploaded documents, logs, source files, and images in depth.',
        keywords: ['file analyzer', 'file inspection', 'logs', 'attachments', 'risks', 'audit'],
        icon: 'file',
        themeId: 'quantum-grid',
        route: 'file',
        actionKind: 'route',
      },
    ],
  },
  {
    id: 'creative',
    route: 'cat-creative',
    number: '04',
    name: 'NOVA CREATIVE',
    shortName: 'Creative',
    shortDesc:
      'Visual concept generation, live voice intelligence & WAV synthesis, and editorial writing craft.',
    themeId: 'tanzanite',
    tools: [
      {
        id: 'image',
        name: 'Image Studio',
        shortDesc: 'Vector concept generation, art direction, palettes, and visual image critique.',
        keywords: ['image studio', 'svg', 'art direction', 'visual', 'image critique', 'creative content generation'],
        icon: 'image',
        themeId: 'tanzanite',
        route: 'image',
        actionKind: 'route',
      },
      {
        id: 'voice',
        name: 'Voice Studio',
        shortDesc: 'Live voice intelligence loop, neural text-to-speech WAV synthesis, and transcription.',
        keywords: [
          'voice studio',
          'voice intelligence',
          'tts',
          'speech',
          'transcription',
          'audio',
          'narration',
        ],
        icon: 'voice',
        themeId: 'aurora-pulse',
        route: 'voice',
        actionKind: 'route',
      },
      {
        id: 'writing',
        name: 'Writing Assistant',
        shortDesc: 'Creative & editorial drafting, rewriting, editing, and precision tone calibration.',
        keywords: ['writing assistant', 'creative content generation', 'editing', 'copywriting', 'tone', 'draft'],
        icon: 'writing',
        themeId: 'tanzanite',
        route: 'writing',
        actionKind: 'route',
      },
    ],
  },
  {
    id: 'developer',
    route: 'cat-developer',
    number: '05',
    name: 'NOVA DEVELOPER',
    shortName: 'Developer',
    shortDesc:
      'Production code generation, debugging, refactoring, architecture review, and quantitative telemetry.',
    themeId: 'nyegere',
    tools: [
      {
        id: 'code',
        name: 'Code Studio',
        shortDesc: 'Code generation, debugging, code refactoring, and resilient architecture review.',
        keywords: [
          'code studio',
          'code generation',
          'debugging',
          'code refactoring',
          'typescript',
          'architecture',
          'tests',
        ],
        icon: 'code',
        themeId: 'nyegere',
        route: 'code',
        actionKind: 'route',
      },
      {
        id: 'data',
        name: 'Data Analysis',
        shortDesc: 'Dataset analysis, structured KPIs, anomaly detection, and automated telemetry charts.',
        keywords: ['data analysis', 'csv', 'kpi', 'charts', 'telemetry', 'metrics', 'analytics'],
        icon: 'data',
        themeId: 'quantum-grid',
        route: 'data',
        actionKind: 'route',
      },
    ],
  },
  {
    id: 'automation-hub',
    route: 'cat-automation',
    number: '06',
    name: 'NOVA AUTOMATION',
    shortName: 'Automation',
    shortDesc:
      'Drag-and-drop visual workflow builder with conditional branching, approval gates, and execution logs.',
    themeId: 'cyber-emerald',
    tools: [
      {
        id: 'automation',
        name: 'Automation Studio',
        shortDesc: 'Visual node workflow builder, smart multi-step pipelines, and run history.',
        keywords: [
          'automation studio',
          'visual workflow builder',
          'smart automation',
          'workflow management',
          'pipelines',
          'nodes',
        ],
        icon: 'automation',
        themeId: 'cyber-emerald',
        route: 'automation',
        actionKind: 'route',
      },
    ],
  },
  {
    id: 'security',
    route: 'cat-security',
    number: '07',
    name: 'NOVA SECURITY',
    shortName: 'Security',
    shortDesc:
      'Account authentication, AI memory privacy controls, session protection, and RBAC governance.',
    themeId: 'quantum-grid',
    tools: [
      {
        id: 'account-security',
        name: 'Account & Session Security',
        shortDesc: 'Manage workspace sign-in, authenticated session state, and account switching.',
        keywords: ['account security', 'session', 'authentication', 'sign in', 'sign out', 'data protection'],
        icon: 'security-account',
        themeId: 'quantum-grid',
        actionKind: 'auth-modal',
      },
      {
        id: 'memory-privacy',
        name: 'AI Memory Privacy Control',
        shortDesc: 'Toggle persistent memory injection into chats and manage stored context rules.',
        keywords: ['privacy controls', 'memory privacy', 'data protection', 'context control'],
        icon: 'security-privacy',
        themeId: 'milky-way',
        route: 'memory',
        actionKind: 'toggle-memory',
      },
      {
        id: 'admin-security',
        name: 'Security Center & Monitoring',
        shortDesc: 'Inspect operator permissions, HMAC-SHA256 session posture, and security events.',
        keywords: ['security monitoring', 'security center', 'hmac', 'events', 'alerts'],
        icon: 'security-center',
        themeId: 'quantum-grid',
        route: 'admin',
        adminTab: 'security',
        actionKind: 'route',
        requiresAdmin: true,
      },
      {
        id: 'admin-roles',
        name: 'Permissions & RBAC Management',
        shortDesc: 'Configure role permission matrices, user directory access, and account statuses.',
        keywords: ['permissions management', 'rbac', 'roles', 'users', 'access control'],
        icon: 'security-rbac',
        themeId: 'quantum-grid',
        route: 'admin',
        adminTab: 'roles',
        actionKind: 'route',
        requiresAdmin: true,
      },
      {
        id: 'admin-audit',
        name: 'Audit & Error Trails',
        shortDesc: 'Review immutable governance audit logs and AI gateway fallback error trails.',
        keywords: ['audit logs', 'security monitoring', 'compliance', 'error trail'],
        icon: 'security-audit',
        themeId: 'quantum-grid',
        route: 'admin',
        adminTab: 'audit',
        actionKind: 'route',
        requiresAdmin: true,
      },
    ],
  },
  {
    id: 'connect',
    route: 'cat-connect',
    number: '08',
    name: 'NOVA CONNECT',
    shortName: 'Connect',
    shortDesc:
      'Google authentication integration, multi-model routing engine, and external API provider health.',
    themeId: 'aurora-pulse',
    tools: [
      {
        id: 'google-services',
        name: 'Google Services & Firebase Auth',
        shortDesc: 'Connect and verify your Google account via Firebase Authentication.',
        keywords: ['google services', 'google auth', 'firebase', 'oauth', 'account sync'],
        icon: 'connect-google',
        themeId: 'aurora-pulse',
        actionKind: 'auth-modal',
      },
      {
        id: 'model-router',
        name: 'AI Model Router & Registry',
        shortDesc: 'Inspect live model registry status and configure Auto/Manual role-based routing.',
        keywords: ['external api integrations', 'model router', 'api registry', 'gemini', 'routing'],
        icon: 'connect-router',
        themeId: 'milky-way',
        actionKind: 'model-router',
      },
      {
        id: 'admin-providers',
        name: 'API Providers & Gateways',
        shortDesc: 'Monitor connected external AI API providers, endpoints, secrets, and uptime.',
        keywords: ['external api integrations', 'api providers', 'gemini api', 'endpoints', 'uptime'],
        icon: 'connect-providers',
        themeId: 'quantum-grid',
        route: 'admin',
        adminTab: 'providers',
        actionKind: 'route',
        requiresAdmin: true,
      },
      {
        id: 'admin-models',
        name: 'AI Model Engine Control',
        shortDesc: 'Run live API connection tests, set default models, and configure fallback routes.',
        keywords: ['ai model engine', 'rate limits', 'fallback', 'connection test'],
        icon: 'connect-models',
        themeId: 'quantum-grid',
        route: 'admin',
        adminTab: 'models',
        actionKind: 'route',
        requiresAdmin: true,
      },
    ],
  },
];

export const UTILITY_ITEMS: UtilityNavItem[] = [
  {
    route: 'settings',
    name: 'Settings',
    shortDesc: 'Theme studio, 5s auto-cycle, AI memory & routing preferences',
  },
  {
    route: 'billing',
    name: 'Subscription & Billing',
    shortDesc: 'Workspace tier, model usage quotas, and billing governance',
  },
  {
    route: 'help',
    name: 'Help & Support',
    shortDesc: 'Keyboard shortcuts, category guide, and studio documentation',
  },
];

export function getCategoryByRoute(route: ActiveRoute): NovaCategoryDefinition | undefined {
  return NOVA_CATEGORIES.find((c) => c.route === route);
}

export function getCategoryForRoute(route: ActiveRoute): NovaCategoryDefinition | undefined {
  const direct = getCategoryByRoute(route);
  if (direct) return direct;
  return NOVA_CATEGORIES.find((cat) => cat.tools.some((t) => t.route === route));
}
