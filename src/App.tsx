/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { TopNav } from './components/TopNav';
import { HamburgerDrawer } from './components/HamburgerDrawer';
import { HomeCommandCenter } from './components/HomeCommandCenter';
import { ChatStudio } from './components/studios/ChatStudio';
import { ImageStudio } from './components/studios/ImageStudio';
import { VoiceStudio } from './components/studios/VoiceStudio';
import { DataFileStudio } from './components/studios/DataFileStudio';
import { ResearchCodeDocStudio } from './components/studios/ResearchCodeDocStudio';
import { MemoryStudio } from './components/studios/MemoryStudio';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AgentModeStudio } from './components/ecosystem/AgentModeStudio';
import { WorkspaceStudio } from './components/ecosystem/WorkspaceStudio';
import { AutomationStudio } from './components/ecosystem/AutomationStudio';
import { UniversalSearchView } from './components/ecosystem/UniversalSearchView';
import { Footer } from './components/Footer';
import { ROUTE_TO_THEME } from './styles/toolThemes';
import { ThemeProvider, useThemeControl } from './context/ThemeContext';
import type {
  ActiveRoute,
  AttachmentItem,
  ConversationThread,
  EcosystemRoute,
  MemoryEntry,
  ModelRegistryEntry,
  RoleModelPreferences,
  ToolId,
  WorkspaceUser,
} from './types/nova';

const THREADS_KEY = 'nova_ai_threads_v2';
const MEMORY_KEY = 'nova_ai_memory_v2';

const INITIAL_MEMORIES: MemoryEntry[] = [
  {
    id: 'mem-1',
    category: 'Style',
    title: 'Executive Clarity Standard',
    content: 'Prioritize crisp, actionable insights backed by first-principles structure.',
    pinned: true,
    updatedAt: new Date().toISOString(),
  },
];

const FALLBACK_MODEL_LIST: ModelRegistryEntry[] = [
  {
    id: 'gemini-4-hydrogen',
    displayName: 'Gemini 4 Hydrogen',
    providerId: 'google-gemini',
    providerName: 'Google Gemini API',
    capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
    availability: 'operational',
    enabled: true,
    isDefault: true,
    contextLimitTokens: 1000000,
    supportsStreaming: true,
    latencyMs: 0,
    requests24h: 0,
    rateLimitRpm: 120,
  },
  {
    id: 'gemini-3.5-flash-lite',
    displayName: 'Gemini 3.5 Flash Lite',
    providerId: 'google-gemini',
    providerName: 'Google Gemini API',
    capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
    availability: 'operational',
    enabled: true,
    isDefault: false,
    contextLimitTokens: 1000000,
    supportsStreaming: true,
    latencyMs: 0,
    requests24h: 0,
    rateLimitRpm: 240,
  },
];

export default function App() {
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('home');
  return (
    <ThemeProvider activeRoute={activeRoute}>
      <NovaShell activeRoute={activeRoute} setActiveRoute={setActiveRoute} />
    </ThemeProvider>
  );
}

function NovaShell({
  activeRoute,
  setActiveRoute,
}: {
  activeRoute: ActiveRoute;
  setActiveRoute: (route: ActiveRoute) => void;
}) {
  const { resolveTheme } = useThemeControl();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [models, setModels] = useState<ModelRegistryEntry[]>(FALLBACK_MODEL_LIST);
  const [selectedModelId, setSelectedModelId] = useState<string>('gemini-4-hydrogen');
  const [modelPreferences, setModelPreferences] = useState<RoleModelPreferences>({
    routingMode: 'auto',
    manualModelId: 'gemini-4-hydrogen',
    roleModels: {},
  });
  const [useMemory, setUseMemory] = useState(true);

  // Workspace user auth token stays strictly in React memory (never localStorage)
  const [userToken, setUserToken] = useState<string | null>(null);
  const [workspaceUser, setWorkspaceUser] = useState<WorkspaceUser | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [threads, setThreads] = useState<ConversationThread[]>(() => {
    try {
      const raw = localStorage.getItem(THREADS_KEY);
      return raw ? (JSON.parse(raw) as ConversationThread[]) : [];
    } catch {
      return [];
    }
  });
  const [activeThreadId, setActiveThreadId] = useState<string | null>(
    () => threads[0]?.id ?? null
  );

  const [memories, setMemories] = useState<MemoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(MEMORY_KEY);
      return raw ? (JSON.parse(raw) as MemoryEntry[]) : INITIAL_MEMORIES;
    } catch {
      return INITIAL_MEMORIES;
    }
  });

  const [pendingChatSeed, setPendingChatSeed] = useState<{
    prompt: string;
    attachments: AttachmentItem[];
    token: number;
  } | null>(null);

  const [toolSeed, setToolSeed] = useState<{
    prompt: string;
    attachments: AttachmentItem[];
  }>({ prompt: '', attachments: [] });

  // Fetch centralized model registry from backend on load & route changes
  useEffect(() => {
    let cancelled = false;
    fetch('/api/ai/registry')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || !Array.isArray(data.models)) return;
        setModels(data.models);
        if (data.defaultModelId) {
          setSelectedModelId((prev) =>
            data.models.some((m: ModelRegistryEntry) => m.id === prev && m.enabled)
              ? prev
              : data.defaultModelId
          );
        }
      })
      .catch(() => {
        // Retain fallback model list if offline
      });
    return () => {
      cancelled = true;
    };
  }, [activeRoute]);

  useEffect(() => {
    try {
      localStorage.setItem(THREADS_KEY, JSON.stringify(threads));
    } catch {
      // Ignore storage quota errors
    }
  }, [threads]);

  useEffect(() => {
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(memories));
    } catch {
      // Ignore storage quota errors
    }
  }, [memories]);

  // Debounced conversation indexing for authenticated Universal Search
  useEffect(() => {
    if (!userToken || threads.length === 0) return;
    const timer = window.setTimeout(() => {
      void fetch('/api/conversations/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userToken}`,
        },
        body: JSON.stringify({ conversations: threads }),
      }).catch(() => {
        // Silent best-effort search sync
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [threads, userToken]);

  const handleUserAuthenticated = (token: string, user: WorkspaceUser) => {
    setUserToken(token);
    setWorkspaceUser(user);
  };

  const handleUserSignOut = () => {
    if (userToken) {
      void fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}` },
      }).catch(() => {});
    }
    setUserToken(null);
    setWorkspaceUser(null);
  };

  const handleSelectModel = (modelId: string) => {
    setSelectedModelId(modelId);
    setModelPreferences((prev) => ({
      ...prev,
      manualModelId: modelId,
    }));
  };

  const navigate = (route: ActiveRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitFromHome = ({
    prompt,
    toolId,
    attachments,
  }: {
    prompt: string;
    toolId: ToolId;
    attachments: AttachmentItem[];
  }) => {
    if (toolId === 'chat') {
      const newThread: ConversationThread = {
        id: `thr-${Date.now()}`,
        title: prompt.slice(0, 48),
        toolId: 'chat',
        model: selectedModelId,
        messages: [],
        updatedAt: new Date().toISOString(),
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
      setPendingChatSeed({ prompt, attachments, token: Date.now() });
      navigate('chat');
      return;
    }

    setToolSeed({ prompt, attachments });
    navigate(toolId);
  };

  const handleCreateThread = () => {
    const newThread: ConversationThread = {
      id: `thr-${Date.now()}`,
      title: 'New Conversation',
      toolId: 'chat',
      model: selectedModelId,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    navigate('chat');
  };

  const handleUpdateThread = (updated: ConversationThread) => {
    setThreads((prev) => {
      const exists = prev.some((t) => t.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((t) => (t.id === updated.id ? updated : t));
    });
    setActiveThreadId(updated.id);
  };

  const handleDeleteThread = (id: string) => {
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (activeThreadId === id) {
        setActiveThreadId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const handleAddMemory = (entry: Omit<MemoryEntry, 'id' | 'updatedAt'>) => {
    const newMem: MemoryEntry = {
      ...entry,
      id: `mem-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setMemories((prev) => [newMem, ...prev]);
  };

  const handleTogglePinMemory = (id: string) => {
    setMemories((prev) =>
      prev.map((m) => (m.id === id ? { ...m, pinned: !m.pinned } : m))
    );
  };

  const handleDeleteMemory = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  const activeTheme = resolveTheme(ROUTE_TO_THEME[activeRoute] ?? 'milky-way');

  return (
    <div
      className="flex min-h-screen flex-col transition-colors duration-700"
      style={{
        background: activeTheme.pageBackground,
        color: activeTheme.primaryText,
      }}
    >
      <TopNav
        activeRoute={activeRoute}
        onOpenMenu={() => setDrawerOpen(true)}
        onNavigateHome={() => navigate('home')}
        onNewSession={handleCreateThread}
      />

      <HamburgerDrawer
        open={drawerOpen}
        activeRoute={activeRoute}
        onClose={() => setDrawerOpen(false)}
        onSelectRoute={navigate}
      />

      <main className="flex-1">
        {activeRoute === 'home' && (
          <HomeCommandCenter
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            useMemory={useMemory}
            onToggleMemory={() => setUseMemory((v) => !v)}
            memoryCount={memories.length}
            recentThreads={threads}
            onSubmitPrompt={handleSubmitFromHome}
            onSelectTool={(toolId) => {
              setToolSeed({ prompt: '', attachments: [] });
              navigate(toolId);
            }}
            onSelectEcosystem={(route: EcosystemRoute) => navigate(route)}
            onOpenThread={(id) => {
              setActiveThreadId(id);
              navigate('chat');
            }}
          />
        )}

        {activeRoute === 'agent' && (
          <AgentModeStudio
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            userToken={userToken}
            workspaceUser={workspaceUser}
            onAuthenticated={handleUserAuthenticated}
            onSignOut={handleUserSignOut}
          />
        )}

        {activeRoute === 'workspace' && (
          <WorkspaceStudio
            userToken={userToken}
            workspaceUser={workspaceUser}
            onAuthenticated={handleUserAuthenticated}
            onSignOut={handleUserSignOut}
            threads={threads}
            onOpenThread={(id) => {
              setActiveThreadId(id);
              navigate('chat');
            }}
            initialProjectId={selectedProjectId}
          />
        )}

        {activeRoute === 'automation' && (
          <AutomationStudio
            models={models}
            preferences={modelPreferences}
            userToken={userToken}
            workspaceUser={workspaceUser}
            onAuthenticated={handleUserAuthenticated}
            onSignOut={handleUserSignOut}
          />
        )}

        {activeRoute === 'search' && (
          <UniversalSearchView
            userToken={userToken}
            workspaceUser={workspaceUser}
            onAuthenticated={handleUserAuthenticated}
            onSignOut={handleUserSignOut}
            onOpenProject={(projectId) => {
              setSelectedProjectId(projectId);
              navigate('workspace');
            }}
            onOpenConversation={(conversationId) => {
              setActiveThreadId(conversationId);
              navigate('chat');
            }}
            onOpenAgent={() => navigate('agent')}
          />
        )}

        {activeRoute === 'chat' && (
          <ChatStudio
            threads={threads}
            activeThreadId={activeThreadId}
            onSelectThread={setActiveThreadId}
            onCreateThread={handleCreateThread}
            onDeleteThread={handleDeleteThread}
            onUpdateThread={handleUpdateThread}
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            userToken={userToken}
            useMemory={useMemory}
            onToggleMemory={() => setUseMemory((v) => !v)}
            memories={memories}
            pendingSeed={pendingChatSeed}
          />
        )}

        {activeRoute === 'image' && (
          <ImageStudio
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            initialPrompt={toolSeed.prompt}
          />
        )}

        {activeRoute === 'voice' && (
          <VoiceStudio
            models={models}
            initialPrompt={toolSeed.prompt}
            preferences={modelPreferences}
          />
        )}

        {(activeRoute === 'data' || activeRoute === 'file') && (
          <DataFileStudio
            mode={activeRoute}
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            initialPrompt={toolSeed.prompt}
            initialAttachments={toolSeed.attachments}
          />
        )}

        {(activeRoute === 'document' ||
          activeRoute === 'code' ||
          activeRoute === 'research' ||
          activeRoute === 'translation' ||
          activeRoute === 'writing' ||
          activeRoute === 'summarizer') && (
          <ResearchCodeDocStudio
            toolId={activeRoute}
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            userToken={userToken}
            initialPrompt={toolSeed.prompt}
            initialAttachments={toolSeed.attachments}
          />
        )}

        {activeRoute === 'memory' && (
          <MemoryStudio
            memories={memories}
            onAddMemory={handleAddMemory}
            onTogglePin={handleTogglePinMemory}
            onDeleteMemory={handleDeleteMemory}
          />
        )}

        {activeRoute === 'admin' && <AdminDashboard />}
      </main>

      <Footer onNavigate={navigate} />
    </div>
  );
}
