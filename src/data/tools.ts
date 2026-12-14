import type { ToolDefinition } from '../types/nova';

export const AI_TOOLS: ToolDefinition[] = [
  {
    id: 'chat',
    name: 'AI Chat',
    shortDesc: 'Streaming multimodal dialogue with attachments and memory context',
    category: 'Core',
    themeId: 'milky-way',
    requiredCapability: 'streaming',
    samplePrompt:
      'Design a resilient launch architecture for a mobile-first fintech platform serving East African SMEs.',
  },
  {
    id: 'code',
    name: 'Code Studio',
    shortDesc: 'Code generation, debugging, refactoring, and architecture review',
    category: 'Create',
    themeId: 'nyegere',
    requiredCapability: 'code',
    samplePrompt:
      'Write a TypeScript sliding-window rate limiter middleware for Express with clean unit tests.',
  },
  {
    id: 'research',
    name: 'Deep Research',
    shortDesc: 'Web-grounded research planning, citations, and synthesis reports',
    category: 'Analyze',
    themeId: 'saturn',
    requiredCapability: 'search',
    samplePrompt:
      'Analyze the current trajectory of solar microgrids and battery storage economics across East Africa.',
  },
  {
    id: 'image',
    name: 'Image Studio',
    shortDesc: 'Visual concept generation, art direction, and image critique',
    category: 'Create',
    themeId: 'tanzanite',
    requiredCapability: 'image-svg',
    samplePrompt:
      'Create a luminous geometric architectural pavilion beside coastal cliffs at dawn with glass cantilevers.',
  },
  {
    id: 'document',
    name: 'Document Studio',
    shortDesc: 'Document ingestion, summarization, Q&A, and structured drafting',
    category: 'Create',
    themeId: 'solar-corona',
    requiredCapability: 'text',
    samplePrompt:
      'Draft a formal 2027 technical specification for a distributed cold-chain IoT monitoring platform.',
  },
  {
    id: 'voice',
    name: 'Voice Studio',
    shortDesc: 'Neural text-to-speech WAV synthesis and audio transcription',
    category: 'Create',
    themeId: 'aurora-pulse',
    requiredCapability: 'audio-tts',
    samplePrompt:
      'Welcome to NOVA AI. Your morning intelligence brief is calibrated and ready for review.',
  },
  {
    id: 'translation',
    name: 'Translation',
    shortDesc: 'Nuanced multilingual translation preserving register and idioms',
    category: 'Core',
    themeId: 'aurora-pulse',
    requiredCapability: 'text',
    samplePrompt:
      'Technology should amplify human dignity, preserve clarity, and endure under real-world pressure.',
  },
  {
    id: 'writing',
    name: 'Writing Assistant',
    shortDesc: 'Drafting, rewriting, editing, and precision tone calibration',
    category: 'Create',
    themeId: 'tanzanite',
    requiredCapability: 'text',
    samplePrompt:
      'Write a crisp, persuasive product launch letter announcing our next-generation energy analytics platform.',
  },
  {
    id: 'summarizer',
    name: 'Summarizer',
    shortDesc: 'Distill dense reports and transcripts into executive takeaways',
    category: 'Analyze',
    themeId: 'solar-corona',
    requiredCapability: 'text',
    samplePrompt:
      'Paste a dense quarterly memo, meeting transcript, or article here to extract executive bullets and action items.',
  },
  {
    id: 'data',
    name: 'Data Analysis',
    shortDesc: 'Dataset analysis, structured KPIs, and automated telemetry charts',
    category: 'Analyze',
    themeId: 'quantum-grid',
    requiredCapability: 'reasoning',
    samplePrompt:
      'Month,Revenue,ActiveUsers,ChurnRate\nJan,42000,1250,3.1\nFeb,48500,1480,2.8\nMar,54200,1710,2.4\nApr,63900,2040,2.1\nMay,71400,2390,1.9\nJun,84600,2810,1.7',
  },
  {
    id: 'file',
    name: 'File Analyzer',
    shortDesc: 'Inspect uploaded documents, logs, code, and images in depth',
    category: 'Analyze',
    themeId: 'quantum-grid',
    requiredCapability: 'vision',
    samplePrompt:
      'Inspect the attached file for structural issues, key insights, risks, and immediate next actions.',
  },
  {
    id: 'memory',
    name: 'AI Memory',
    shortDesc: 'Manage persistent preferences, project context, and studio rules',
    category: 'Memory',
    themeId: 'milky-way',
    requiredCapability: 'text',
    samplePrompt: '',
  },
];

export const RECOMMENDED_CAPABILITIES = [
  {
    title: 'Web-Grounded Market Synthesis',
    description: 'Investigate live industry trends with verifiable citations and source links.',
    toolId: 'research' as const,
    prompt:
      'Compare emerging battery chemistry breakthroughs and grid-scale storage deployment trends in 2026.',
  },
  {
    title: 'Automated CSV & Metric Telemetry',
    description: 'Transform raw tabular figures into plotted charts and strategic anomalies.',
    toolId: 'data' as const,
    prompt:
      'Quarter,Adoption,Retention,NetMargin\nQ1,18,84,12\nQ2,26,87,15\nQ3,39,90,19\nQ4,52,93,24',
  },
  {
    title: 'Resilient Code Architecture Review',
    description: 'Generate production modules or audit existing code for failure modes.',
    toolId: 'code' as const,
    prompt:
      'Design a resilient retry queue with exponential backoff and circuit breaking in TypeScript.',
  },
  {
    title: 'Studio Voice Narration',
    description: 'Convert executive briefs into natural studio-grade WAV audio playback.',
    toolId: 'voice' as const,
    prompt:
      'Good morning. Today we examine three structural shifts shaping autonomous logistics and clean energy.',
  },
];

export function getToolById(id: string): ToolDefinition {
  return AI_TOOLS.find((t) => t.id === id) ?? AI_TOOLS[0];
}
