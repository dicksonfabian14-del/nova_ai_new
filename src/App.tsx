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
import { AdminDashboard, type AdminTab } from './components/admin/AdminDashboard';
import { AgentModeStudio } from './components/ecosystem/AgentModeStudio';
import { WorkspaceStudio } from './components/ecosystem/WorkspaceStudio';
import { AutomationStudio } from './components/ecosystem/AutomationStudio';
import { UniversalSearchView } from './components/ecosystem/UniversalSearchView';
import { CategoryView } from './components/CategoryView';
import { UtilityView } from './components/UtilityView';
import { Footer } from './components/Footer';
import { WorkspaceAuthGate } from './components/WorkspaceAuthGate';
import { EntryAuthPortal } from './components/EntryAuthPortal';
import { auth, onAuthStateChanged, resolveFirebaseUserEmail, signOutUser } from './firebase';
import { ROUTE_TO_THEME } from './styles/toolThemes';
import { getCategoryByRoute } from './data/categories';
import { ThemeProvider, useThemeControl } from './context/ThemeContext';
import { isAdminEmail } from './types/nova';
import type {
  ActiveRoute,
  AttachmentItem,
  CategoryRoute,
  ConversationThread,
  MemoryEntry,
  ModelRegistryEntry,
  RoleModelPreferences,
  ToolId,
  WorkspaceUser,
} from './types/nova';

const THREADS_KEY = 'nova_ai_threads_v2';
const MEMORY_KEY = 'nova_ai_memory_v2';
const AUTH_SESSION_KEY = 'nova_auth_session_v2';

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
    displayName: 'Gemini 4 Hydrogen (Flash Latest)',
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
    id: 'gemini-flash-latest',
    apiModelId: 'gemini-4-hydrogen',
    defaultThinkingLevel: 'MEDIUM',
    displayName: 'Gemini Flash Latest',
    providerId: 'google-gemini',
    providerName: 'Google Gemini API',
    capabilities: ['text', 'streaming', 'code', 'reasoning', 'search', 'vision', 'image-svg'],
    roles: ['primary', 'reasoning', 'creative', 'coding', 'verification'],
    availability: 'operational',
    enabled: true,
    isDefault: false,
    contextLimitTokens: 1000000,
    supportsStreaming: true,
    latencyMs: 0,
    requests24h: 0,
    rateLimitRpm: 120,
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
    availability: 'operational',
    enabled: true,
    isDefault: false,
    contextLimitTokens: 1000000,
    supportsStreaming: true,
    latencyMs: 0,
    requests24h: 0,
    rateLimitRpm: 180,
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
  {
    id: 'llama-3.3-70b-versatile',
    displayName: 'Llama 3.3 70B Versatile (Groq Free)',
    providerId: 'groq',
    providerName: 'Groq Cloud (Free Tier)',
    capabilities: ['text', 'streaming', 'code', 'reasoning', 'image-svg'],
    roles: ['primary', 'reasoning', 'coding', 'creative', 'verification'],
    availability: 'operational',
    enabled: true,
    isDefault: false,
    contextLimitTokens: 128000,
    supportsStreaming: true,
    latencyMs: 0,
    requests24h: 0,
    rateLimitRpm: 30,
  },
  {
    id: 'llama-3.1-8b-instant',
    displayName: 'Llama 3.1 8B Instant (Groq Free)',
    providerId: 'groq',
    providerName: 'Groq Cloud (Free Tier)',
    capabilities: ['text', 'streaming', 'code', 'reasoning'],
    roles: ['primary', 'coding', 'verification'],
    availability: 'operational',
    enabled: true,
    isDefault: false,
    contextLimitTokens: 128000,
    supportsStreaming: true,
    latencyMs: 0,
    requests24h: 0,
    rateLimitRpm: 30,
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

  // User session state: unauthenticated by default so all users must register or sign in before web opens
  const [userToken, setUserToken] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token && parsed.token !== 'guest-token') {
          return parsed.token;
        }
      }
    } catch {
      // Ignore parse error
    }
    return null;
  });

  const [workspaceUser, setWorkspaceUser] = useState<WorkspaceUser | null>(() => {
    try {
      const raw = localStorage.getItem(AUTH_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.user && parsed.user?.id !== 'usr-guest') {
          return parsed.user;
        }
      }
    } catch {
      // Ignore parse error
    }
    return null;
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('overview');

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

  useEffect(() => {
    const handleOpenAuth = () => setAuthModalOpen(true);
    window.addEventListener('nova-open-auth', handleOpenAuth);
    return () => window.removeEventListener('nova-open-auth', handleOpenAuth);
  }, []);

  const handleUserAuthenticated = (token: string, user: WorkspaceUser) => {
    setUserToken(token);
    setWorkspaceUser(user);
    try {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ token, user }));
    } catch {
      // Ignore quota error
    }
  };

  const handleUserSignOut = () => {
    if (userToken && userToken !== 'guest-token') {
      void fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${userToken}` },
      }).catch(() => {});
    }
    void signOutUser().catch(() => {});
    setUserToken(null);
    setWorkspaceUser(null);
    try {
      localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // Ignore error
    }
  };

  // Synchronize Google authentication state from Firebase if signed in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      const resolvedEmail = resolveFirebaseUserEmail(fbUser);
      if (fbUser && resolvedEmail && !userToken) {
        try {
          const res = await fetch('/api/auth/google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: resolvedEmail,
              name:
                fbUser.displayName ||
                fbUser.providerData?.find((p) => p?.displayName)?.displayName ||
                resolvedEmail.split('@')[0],
            }),
          });
          if (res.ok) {
            const data = await res.json();
            handleUserAuthenticated(data.token, data.user);
          }
        } catch {
          // Ignore best-effort auto-sign-in
        }
      }
    });
    return () => unsubscribe();
  }, [userToken]);

  const handleSelectModel = (modelId: string) => {
    setSelectedModelId(modelId);
    setModelPreferences((prev) => ({
      ...prev,
      manualModelId: modelId,
    }));
  };

  const navigate = (route: ActiveRoute, adminTab?: AdminTab) => {
    if (adminTab) {
      setAdminInitialTab(adminTab);
    }
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeRoute === 'admin' && !isAdminEmail(workspaceUser?.email)) {
      setActiveRoute('home');
    }
  }, [activeRoute, workspaceUser]);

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

  if (!userToken || !workspaceUser) {
    return <EntryAuthPortal onAuthenticated={handleUserAuthenticated} />;
  }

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
        onSelectRoute={navigate}
        onNewSession={handleCreateThread}
        workspaceUser={workspaceUser}
        onOpenAuth={() => setAuthModalOpen(true)}
        onSignOut={handleUserSignOut}
      />

      <HamburgerDrawer
        open={drawerOpen}
        activeRoute={activeRoute}
        onClose={() => setDrawerOpen(false)}
        onSelectRoute={navigate}
        onOpenAuth={() => setAuthModalOpen(true)}
        workspaceUser={workspaceUser}
      />

      {authModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="relative w-full max-w-[520px] my-auto">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="absolute right-4 top-4 z-20 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#10182E] text-white hover:border-[#22D3EE]"
            >
              ✕
            </button>
            <WorkspaceAuthGate
              themeId={ROUTE_TO_THEME[activeRoute] ?? 'milky-way'}
              moduleTitle="NOVA AI Account Center"
              moduleDescription="Sign in or create a secure workspace account to sync your projects, documents, and autonomous agent tasks."
              user={workspaceUser}
              onAuthenticated={(token, user) => {
                handleUserAuthenticated(token, user);
                setAuthModalOpen(false);
              }}
            />
          </div>
        </div>
      )}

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
            workspaceUser={workspaceUser}
            onSubmitPrompt={handleSubmitFromHome}
            onSelectTool={(toolId) => {
              setToolSeed({ prompt: '', attachments: [] });
              navigate(toolId);
            }}
            onSelectCategory={(route: CategoryRoute) => navigate(route)}
            onNavigate={navigate}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenThread={(id) => {
              setActiveThreadId(id);
              navigate('chat');
            }}
          />
        )}

        {getCategoryByRoute(activeRoute) && (
          <CategoryView
            category={getCategoryByRoute(activeRoute)!}
            workspaceUser={workspaceUser}
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            useMemory={useMemory}
            onToggleMemory={() => setUseMemory((v) => !v)}
            memoryCount={memories.length}
            onNavigate={navigate}
            onOpenAuth={() => setAuthModalOpen(true)}
            onSignOut={handleUserSignOut}
          />
        )}

        {(activeRoute === 'settings' || activeRoute === 'billing' || activeRoute === 'help') && (
          <UtilityView
            route={activeRoute}
            workspaceUser={workspaceUser}
            models={models}
            selectedModelId={selectedModelId}
            onSelectModel={handleSelectModel}
            preferences={modelPreferences}
            onUpdatePreferences={setModelPreferences}
            useMemory={useMemory}
            onToggleMemory={() => setUseMemory((v) => !v)}
            memoryCount={memories.length}
            onNavigate={navigate}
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

        {activeRoute === 'admin' && <AdminDashboard initialTab={adminInitialTab} />}
      </main>

      <Footer onNavigate={navigate} workspaceUser={workspaceUser} />
    </div>
  );
}
