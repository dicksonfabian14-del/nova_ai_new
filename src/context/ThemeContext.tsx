import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { ALL_THEME_IDS, ROUTE_TO_THEME, TOOL_THEMES, type ToolThemeTokens } from '../styles/toolThemes';
import type { ActiveRoute, ThemeId, ThemeRotationSettings } from '../types/nova';

const STORAGE_KEY = 'nova_theme_rotation_v1';

const DEFAULT_SETTINGS: ThemeRotationSettings = {
  autoRotate: true,
  intervalMs: 5000,
  scope: 'global',
  pinnedThemeId: null,
  enabledThemeIds: ALL_THEME_IDS,
};

interface ThemeContextValue {
  settings: ThemeRotationSettings;
  currentAutoThemeId: ThemeId;
  activeRoute: ActiveRoute;
  resolveTheme: (fallbackThemeId: ThemeId) => ToolThemeTokens;
  updateSettings: (patch: Partial<ThemeRotationSettings>) => void;
  toggleThemeInCycle: (themeId: ThemeId) => void;
  resetDefaults: () => void;
  stepNextTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function loadSavedSettings(): ThemeRotationSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ThemeRotationSettings>;
    const validIds = Array.isArray(parsed.enabledThemeIds)
      ? parsed.enabledThemeIds.filter((id): id is ThemeId => id in TOOL_THEMES)
      : ALL_THEME_IDS;
    return {
      autoRotate: typeof parsed.autoRotate === 'boolean' ? parsed.autoRotate : true,
      intervalMs:
        typeof parsed.intervalMs === 'number' && parsed.intervalMs >= 2000 && parsed.intervalMs <= 30000
          ? parsed.intervalMs
          : 5000,
      scope: parsed.scope === 'home' ? 'home' : 'global',
      pinnedThemeId:
        parsed.pinnedThemeId && parsed.pinnedThemeId in TOOL_THEMES ? parsed.pinnedThemeId : null,
      enabledThemeIds: validIds.length > 0 ? validIds : ALL_THEME_IDS,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function ThemeProvider({
  activeRoute,
  children,
}: {
  activeRoute: ActiveRoute;
  children: ReactNode;
}) {
  const [settings, setSettings] = useState<ThemeRotationSettings>(loadSavedSettings);
  const [cycleIndex, setCycleIndex] = useState(0);

  const cyclePool =
    settings.enabledThemeIds.length > 0 ? settings.enabledThemeIds : ALL_THEME_IDS;
  const currentAutoThemeId = cyclePool[cycleIndex % cyclePool.length] ?? 'milky-way';

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    if (!settings.autoRotate) return;
    const timer = window.setInterval(() => {
      setCycleIndex((prev) => (prev + 1) % cyclePool.length);
    }, settings.intervalMs);
    return () => window.clearInterval(timer);
  }, [settings.autoRotate, settings.intervalMs, cyclePool.length]);

  const updateSettings = (patch: Partial<ThemeRotationSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const toggleThemeInCycle = (themeId: ThemeId) => {
    setSettings((prev) => {
      const exists = prev.enabledThemeIds.includes(themeId);
      const next = exists
        ? prev.enabledThemeIds.filter((id) => id !== themeId)
        : [...prev.enabledThemeIds, themeId];
      return {
        ...prev,
        enabledThemeIds: next.length > 0 ? next : [themeId],
      };
    });
  };

  const resetDefaults = () => {
    setSettings({
      ...DEFAULT_SETTINGS,
      autoRotate: false,
      pinnedThemeId: null,
    });
  };

  const stepNextTheme = () => {
    setCycleIndex((prev) => (prev + 1) % cyclePool.length);
  };

  const resolveTheme = (fallbackThemeId: ThemeId): ToolThemeTokens => {
    const scopeAllows = settings.scope === 'global' || activeRoute === 'home';
    if (scopeAllows && settings.autoRotate) {
      return TOOL_THEMES[currentAutoThemeId] ?? TOOL_THEMES[fallbackThemeId];
    }
    if (scopeAllows && settings.pinnedThemeId && TOOL_THEMES[settings.pinnedThemeId]) {
      return TOOL_THEMES[settings.pinnedThemeId];
    }
    return TOOL_THEMES[fallbackThemeId] ?? TOOL_THEMES[ROUTE_TO_THEME[activeRoute] ?? 'milky-way'];
  };

  return (
    <ThemeContext.Provider
      value={{
        settings,
        currentAutoThemeId,
        activeRoute,
        resolveTheme,
        updateSettings,
        toggleThemeInCycle,
        resetDefaults,
        stepNextTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeControl(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      settings: DEFAULT_SETTINGS,
      currentAutoThemeId: 'milky-way',
      activeRoute: 'home',
      resolveTheme: (fallback) => TOOL_THEMES[fallback],
      updateSettings: () => {},
      toggleThemeInCycle: () => {},
      resetDefaults: () => {},
      stepNextTheme: () => {},
    };
  }
  return ctx;
}

export function useNovaTheme(defaultThemeId: ThemeId): ToolThemeTokens {
  const { resolveTheme } = useThemeControl();
  return resolveTheme(defaultThemeId);
}
