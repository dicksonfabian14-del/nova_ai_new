import type { ActiveRoute, ThemeId } from '../types/nova';

export interface ToolThemeTokens {
  id: ThemeId;
  name: string;
  subtitle: string;
  pageBackground: string;
  surfaceBackground: string;
  panelBg: string;
  inputBg: string;
  cardBorder: string;
  cardShadow: string;
  primaryText: string;
  secondaryText: string;
  accentHex: string;
  secondaryAccentHex: string;
  ctaStyle: string;
  chipBg: string;
  chipBorder: string;
  watermarkSrc: string;
  watermarkAlt: string;
  watermarkOpacity: number;
  watermarkPosition: string;
  watermarkScale: number;
  watermarkBlendMode: 'normal' | 'multiply' | 'soft-light' | 'luminosity' | 'overlay' | 'screen';
  watermarkMask: 'radial' | 'edge' | 'bottom' | 'none';
  watermarkOverlayGradient: string;
  motif:
    | 'engineering'
    | 'orbital'
    | 'celestial'
    | 'crystalline'
    | 'aurora'
    | 'quantum'
    | 'corona'
    | 'neural';
}

export const TOOL_THEMES: Record<ThemeId, ToolThemeTokens> = {
  // 1. NYEGERE — Honey Badger (Warm Obsidian Bronze & Amber Gold)
  nyegere: {
    id: 'nyegere',
    name: 'Nyegere Savanna Obsidian',
    subtitle: 'Honey Badger · Strength & Engineering Precision',
    pageBackground:
      'radial-gradient(circle at 86% 14%, rgba(245, 158, 11, 0.16) 0%, transparent 45%), radial-gradient(circle at 12% 85%, rgba(180, 83, 9, 0.14) 0%, transparent 48%), linear-gradient(155deg, #070604 0%, #0E0B07 52%, #151009 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(18, 14, 9, 0.90) 0%, rgba(12, 9, 6, 0.84) 100%)',
    panelBg: 'rgba(20, 16, 11, 0.92)',
    inputBg: '#0B0906',
    cardBorder: 'rgba(245, 158, 11, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.72), 0 0 28px -12px rgba(245, 158, 11, 0.22)',
    primaryText: '#FFF8EB',
    secondaryText: '#C9B38C',
    accentHex: '#F59E0B',
    secondaryAccentHex: '#FBBF24',
    ctaStyle: 'linear-gradient(135deg, #F59E0B 0%, #B45309 100%)',
    chipBg: 'rgba(245, 158, 11, 0.12)',
    chipBorder: 'rgba(245, 158, 11, 0.34)',
    watermarkSrc: '/assets/themes/honey_badger_theme.webp',
    watermarkAlt: 'Honey badger wildlife photograph in warm savanna light',
    watermarkOpacity: 1.0,
    watermarkPosition: '78% center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(10, 8, 5, 0.96) 0%, rgba(10, 8, 5, 0.86) 38%, rgba(10, 8, 5, 0.34) 64%, rgba(10, 8, 5, 0.05) 100%)',
    motif: 'engineering',
  },

  // 2. SATURN — Deep Space Orbital Abyss & Ring Gold / Ice Cyan
  saturn: {
    id: 'saturn',
    name: 'Saturn Orbital Abyss',
    subtitle: 'Planetary Exploration & Deep Synthesis',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(56, 189, 248, 0.14) 0%, transparent 44%), radial-gradient(circle at 18% 82%, rgba(234, 179, 8, 0.12) 0%, transparent 45%), linear-gradient(155deg, #040711 0%, #080E1E 52%, #0D152C 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(10, 16, 33, 0.92) 0%, rgba(6, 10, 22, 0.86) 100%)',
    panelBg: 'rgba(12, 19, 39, 0.92)',
    inputBg: '#060A16',
    cardBorder: 'rgba(56, 189, 248, 0.26)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.76), 0 0 30px -12px rgba(56, 189, 248, 0.22)',
    primaryText: '#F0F6FF',
    secondaryText: '#9DB4DA',
    accentHex: '#38BDF8',
    secondaryAccentHex: '#FACC15',
    ctaStyle: 'linear-gradient(135deg, #0284C7 0%, #4F46E5 100%)',
    chipBg: 'rgba(56, 189, 248, 0.12)',
    chipBorder: 'rgba(56, 189, 248, 0.32)',
    watermarkSrc: '/assets/themes/saturn_theme.webp',
    watermarkAlt: 'Planet Saturn and its rings in deep space',
    watermarkOpacity: 1.0,
    watermarkPosition: '85% center',
    watermarkScale: 1.02,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(6, 10, 22, 0.95) 0%, rgba(6, 10, 22, 0.82) 36%, rgba(6, 10, 22, 0.20) 62%, rgba(6, 10, 22, 0.02) 100%)',
    motif: 'orbital',
  },

  // 3. MILKY WAY — Galactic Core Astrophotography & Electric Cyan
  'milky-way': {
    id: 'milky-way',
    name: 'Milky Way Galactic Core',
    subtitle: 'Cosmic Nebula · Limitless Intelligence',
    pageBackground:
      'radial-gradient(circle at 14% 12%, rgba(34, 211, 238, 0.14) 0%, transparent 42%), radial-gradient(circle at 86% 18%, rgba(167, 139, 250, 0.16) 0%, transparent 46%), linear-gradient(155deg, #050611 0%, #090C20 52%, #101330 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(12, 15, 36, 0.90) 0%, rgba(8, 10, 24, 0.84) 100%)',
    panelBg: 'rgba(13, 17, 40, 0.92)',
    inputBg: '#070917',
    cardBorder: 'rgba(34, 211, 238, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 32px -12px rgba(34, 211, 238, 0.24)',
    primaryText: '#F3F7FF',
    secondaryText: '#A8B7DF',
    accentHex: '#22D3EE',
    secondaryAccentHex: '#A78BFA',
    ctaStyle: 'linear-gradient(135deg, #06B6D4 0%, #6366F1 100%)',
    chipBg: 'rgba(34, 211, 238, 0.12)',
    chipBorder: 'rgba(34, 211, 238, 0.34)',
    watermarkSrc: '/assets/themes/milky_way_theme.webp',
    watermarkAlt: 'Milky Way galaxy astrophotography core',
    watermarkOpacity: 1.0,
    watermarkPosition: 'center center',
    watermarkScale: 1.02,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(7, 9, 23, 0.94) 0%, rgba(7, 9, 23, 0.78) 38%, rgba(7, 9, 23, 0.28) 66%, rgba(7, 9, 23, 0.08) 100%)',
    motif: 'celestial',
  },

  // 4. TANZANITE — Royal Sapphire Gemstone & Faceted Crystal Violet
  tanzanite: {
    id: 'tanzanite',
    name: 'Tanzanite Royal Obsidian',
    subtitle: 'Faceted Sapphire-Violet Precision Craft',
    pageBackground:
      'radial-gradient(circle at 85% 15%, rgba(99, 102, 241, 0.18) 0%, transparent 45%), radial-gradient(circle at 15% 85%, rgba(139, 92, 246, 0.16) 0%, transparent 46%), linear-gradient(155deg, #050714 0%, #090C24 52%, #0F1336 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(11, 15, 41, 0.92) 0%, rgba(7, 9, 26, 0.86) 100%)',
    panelBg: 'rgba(13, 17, 46, 0.92)',
    inputBg: '#060818',
    cardBorder: 'rgba(129, 140, 248, 0.32)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 32px -12px rgba(79, 70, 229, 0.34)',
    primaryText: '#F0F3FF',
    secondaryText: '#A7B1E8',
    accentHex: '#818CF8',
    secondaryAccentHex: '#3B82F6',
    ctaStyle: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
    chipBg: 'rgba(129, 140, 248, 0.14)',
    chipBorder: 'rgba(129, 140, 248, 0.36)',
    watermarkSrc: '/assets/themes/tanzanite_theme.webp',
    watermarkAlt: 'Natural blue-violet trillion-cut Tanzanite gemstone',
    watermarkOpacity: 1.0,
    watermarkPosition: '82% center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(7, 9, 26, 0.95) 0%, rgba(7, 9, 26, 0.80) 36%, rgba(7, 9, 26, 0.18) 64%, rgba(7, 9, 26, 0.02) 100%)',
    motif: 'crystalline',
  },

  // 5. PROPOSED THEME E — AURORA PULSE (Voice Studio & Translation)
  'aurora-pulse': {
    id: 'aurora-pulse',
    name: 'Aurora Borealis Pulse',
    subtitle: 'Bioluminescent Acoustic Dark',
    pageBackground:
      'radial-gradient(circle at 82% 14%, rgba(16, 185, 129, 0.18) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(6, 182, 212, 0.15) 0%, transparent 46%), linear-gradient(155deg, #030A0E 0%, #07141C 52%, #0A1D26 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(8, 22, 30, 0.92) 0%, rgba(4, 12, 18, 0.88) 100%)',
    panelBg: 'rgba(10, 26, 36, 0.92)',
    inputBg: '#040C12',
    cardBorder: 'rgba(16, 185, 129, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.76), 0 0 30px -12px rgba(16, 185, 129, 0.26)',
    primaryText: '#ECFDF5',
    secondaryText: '#94C9C2',
    accentHex: '#10B981',
    secondaryAccentHex: '#06B6D4',
    ctaStyle: 'linear-gradient(135deg, #10B981 0%, #0891B2 100%)',
    chipBg: 'rgba(16, 185, 129, 0.13)',
    chipBorder: 'rgba(16, 185, 129, 0.34)',
    watermarkSrc: '',
    watermarkAlt: 'Bioluminescent aurora wave backdrop',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(4, 12, 18, 0.92) 0%, rgba(4, 12, 18, 0.65) 48%, rgba(4, 12, 18, 0.15) 100%)',
    motif: 'aurora',
  },

  // 6. PROPOSED THEME F — QUANTUM GRID (Data Analysis, File Analyzer & Admin)
  'quantum-grid': {
    id: 'quantum-grid',
    name: 'Quantum Titanium Grid',
    subtitle: 'High-Contrast Carbon Telemetry',
    pageBackground:
      'radial-gradient(circle at 84% 16%, rgba(251, 146, 60, 0.16) 0%, transparent 44%), radial-gradient(circle at 14% 84%, rgba(245, 158, 11, 0.12) 0%, transparent 45%), linear-gradient(155deg, #06080D 0%, #0C1018 52%, #131823 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(16, 20, 30, 0.93) 0%, rgba(10, 13, 20, 0.88) 100%)',
    panelBg: 'rgba(18, 23, 34, 0.94)',
    inputBg: '#080B12',
    cardBorder: 'rgba(251, 146, 60, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 28px -12px rgba(251, 146, 60, 0.22)',
    primaryText: '#F8FAFC',
    secondaryText: '#9FB0C9',
    accentHex: '#FB923C',
    secondaryAccentHex: '#F59E0B',
    ctaStyle: 'linear-gradient(135deg, #F97316 0%, #D97706 100%)',
    chipBg: 'rgba(251, 146, 60, 0.12)',
    chipBorder: 'rgba(251, 146, 60, 0.34)',
    watermarkSrc: '',
    watermarkAlt: 'Precision quantum telemetry coordinate grid',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(8, 11, 18, 0.92) 0%, rgba(8, 11, 18, 0.62) 50%, rgba(8, 11, 18, 0.16) 100%)',
    motif: 'quantum',
  },

  // 7. PROPOSED THEME G — SOLAR CORONA (Document Studio & Summarizer)
  'solar-corona': {
    id: 'solar-corona',
    name: 'Solar Corona Eclipse',
    subtitle: 'Molten Gold Editorial Obsidian',
    pageBackground:
      'radial-gradient(circle at 82% 18%, rgba(251, 191, 36, 0.16) 0%, transparent 42%), radial-gradient(circle at 18% 82%, rgba(244, 63, 94, 0.14) 0%, transparent 45%), linear-gradient(155deg, #08060C 0%, #120D1A 52%, #191224 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(20, 15, 29, 0.92) 0%, rgba(12, 9, 18, 0.88) 100%)',
    panelBg: 'rgba(24, 18, 35, 0.94)',
    inputBg: '#0B0812',
    cardBorder: 'rgba(251, 191, 36, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(251, 191, 36, 0.24)',
    primaryText: '#FFFBEB',
    secondaryText: '#D2BED9',
    accentHex: '#FBBF24',
    secondaryAccentHex: '#FB7185',
    ctaStyle: 'linear-gradient(135deg, #F59E0B 0%, #E11D48 100%)',
    chipBg: 'rgba(251, 191, 36, 0.12)',
    chipBorder: 'rgba(251, 191, 36, 0.34)',
    watermarkSrc: '',
    watermarkAlt: 'Solar corona eclipse ring geometry',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(11, 8, 18, 0.92) 0%, rgba(11, 8, 18, 0.62) 48%, rgba(11, 8, 18, 0.14) 100%)',
    motif: 'corona',
  },

  // 8. CYBER EMERALD (Automation Studio & Universal Search)
  'cyber-emerald': {
    id: 'cyber-emerald',
    name: 'Emerald Neural Matrix',
    subtitle: 'Deep Jade Circuit & Graph Flow',
    pageBackground:
      'radial-gradient(circle at 84% 16%, rgba(52, 211, 153, 0.16) 0%, transparent 45%), radial-gradient(circle at 16% 84%, rgba(45, 212, 191, 0.14) 0%, transparent 46%), linear-gradient(155deg, #030B09 0%, #071713 52%, #0B211B 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(9, 24, 20, 0.92) 0%, rgba(5, 14, 12, 0.88) 100%)',
    panelBg: 'rgba(10, 28, 24, 0.94)',
    inputBg: '#050F0D',
    cardBorder: 'rgba(52, 211, 153, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(52, 211, 153, 0.24)',
    primaryText: '#ECFEF8',
    secondaryText: '#96CEC1',
    accentHex: '#34D399',
    secondaryAccentHex: '#2DD4BF',
    ctaStyle: 'linear-gradient(135deg, #10B981 0%, #0D9488 100%)',
    chipBg: 'rgba(52, 211, 153, 0.12)',
    chipBorder: 'rgba(52, 211, 153, 0.34)',
    watermarkSrc: '',
    watermarkAlt: 'Deep emerald neural graph geometry',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(5, 15, 13, 0.92) 0%, rgba(5, 15, 13, 0.62) 48%, rgba(5, 15, 13, 0.14) 100%)',
    motif: 'neural',
  },

  // 9. CRIMSON NEBULA
  'crimson-nebula': {
    id: 'crimson-nebula',
    name: 'Crimson Supernova',
    subtitle: 'Stellar Plasma & Ruby Horizon',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(244, 63, 94, 0.20) 0%, transparent 44%), radial-gradient(circle at 16% 84%, rgba(236, 72, 153, 0.14) 0%, transparent 46%), linear-gradient(155deg, #0D0409 0%, #190811 52%, #240B18 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(28, 10, 19, 0.92) 0%, rgba(16, 6, 12, 0.88) 100%)',
    panelBg: 'rgba(32, 12, 22, 0.94)',
    inputBg: '#12060C',
    cardBorder: 'rgba(251, 113, 133, 0.30)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 32px -12px rgba(244, 63, 94, 0.28)',
    primaryText: '#FFF1F4',
    secondaryText: '#E2A8B7',
    accentHex: '#FB7185',
    secondaryAccentHex: '#F472B6',
    ctaStyle: 'linear-gradient(135deg, #E11D48 0%, #BE185D 100%)',
    chipBg: 'rgba(251, 113, 133, 0.14)',
    chipBorder: 'rgba(251, 113, 133, 0.35)',
    watermarkSrc: '',
    watermarkAlt: 'Crimson supernova nebula wave',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(16, 6, 12, 0.92) 0%, rgba(16, 6, 12, 0.58) 48%, rgba(16, 6, 12, 0.14) 100%)',
    motif: 'corona',
  },

  // 10. KILIMANJARO FROST
  'kilimanjaro-frost': {
    id: 'kilimanjaro-frost',
    name: 'Kilimanjaro Glacier Night',
    subtitle: 'Alpine Ice & Glacial Telemetry',
    pageBackground:
      'radial-gradient(circle at 80% 15%, rgba(56, 189, 248, 0.18) 0%, transparent 45%), radial-gradient(circle at 18% 85%, rgba(14, 165, 233, 0.14) 0%, transparent 46%), linear-gradient(155deg, #040912 0%, #091526 52%, #0F2038 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(12, 24, 42, 0.92) 0%, rgba(7, 14, 26, 0.88) 100%)',
    panelBg: 'rgba(14, 27, 48, 0.94)',
    inputBg: '#060D19',
    cardBorder: 'rgba(125, 211, 252, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(56, 189, 248, 0.26)',
    primaryText: '#F0F9FF',
    secondaryText: '#9EC5E6',
    accentHex: '#38BDF8',
    secondaryAccentHex: '#BAE6FD',
    ctaStyle: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)',
    chipBg: 'rgba(56, 189, 248, 0.13)',
    chipBorder: 'rgba(125, 211, 252, 0.34)',
    watermarkSrc: '',
    watermarkAlt: 'Kilimanjaro glacier midnight peaks',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(6, 13, 25, 0.92) 0%, rgba(6, 13, 25, 0.58) 48%, rgba(6, 13, 25, 0.14) 100%)',
    motif: 'crystalline',
  },

  // 11. OBSIDIAN GOLD
  'obsidian-gold': {
    id: 'obsidian-gold',
    name: 'Sovereign Obsidian Gold',
    subtitle: 'Imperial Gilded Basalt & Quartz',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(251, 191, 36, 0.18) 0%, transparent 45%), radial-gradient(circle at 16% 84%, rgba(217, 119, 6, 0.14) 0%, transparent 46%), linear-gradient(155deg, #090704 0%, #141008 52%, #1D170B 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(24, 19, 10, 0.92) 0%, rgba(14, 11, 6, 0.88) 100%)',
    panelBg: 'rgba(28, 22, 12, 0.94)',
    inputBg: '#0E0B06',
    cardBorder: 'rgba(251, 191, 36, 0.30)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(251, 191, 36, 0.25)',
    primaryText: '#FFFBEB',
    secondaryText: '#D6C299',
    accentHex: '#FBBF24',
    secondaryAccentHex: '#F59E0B',
    ctaStyle: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)',
    chipBg: 'rgba(251, 191, 36, 0.13)',
    chipBorder: 'rgba(251, 191, 36, 0.36)',
    watermarkSrc: '',
    watermarkAlt: 'Imperial obsidian gold geometry',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(14, 11, 6, 0.92) 0%, rgba(14, 11, 6, 0.58) 48%, rgba(14, 11, 6, 0.14) 100%)',
    motif: 'engineering',
  },

  // 12. BIOLUMINESCENT ABYSS
  'bioluminescent-abyss': {
    id: 'bioluminescent-abyss',
    name: 'Bioluminescent Trench',
    subtitle: 'Deep Ocean Luminous Pulse',
    pageBackground:
      'radial-gradient(circle at 84% 16%, rgba(45, 212, 191, 0.18) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(56, 189, 248, 0.15) 0%, transparent 46%), linear-gradient(155deg, #020810 0%, #051220 52%, #081C2E 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(7, 22, 36, 0.92) 0%, rgba(4, 13, 22, 0.88) 100%)',
    panelBg: 'rgba(8, 25, 42, 0.94)',
    inputBg: '#040C16',
    cardBorder: 'rgba(45, 212, 191, 0.30)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(45, 212, 191, 0.26)',
    primaryText: '#ECFEFF',
    secondaryText: '#8ECFD4',
    accentHex: '#2DD4BF',
    secondaryAccentHex: '#38BDF8',
    ctaStyle: 'linear-gradient(135deg, #0D9488 0%, #0284C7 100%)',
    chipBg: 'rgba(45, 212, 191, 0.13)',
    chipBorder: 'rgba(45, 212, 191, 0.36)',
    watermarkSrc: '',
    watermarkAlt: 'Bioluminescent deep ocean waves',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(4, 12, 22, 0.92) 0%, rgba(4, 12, 22, 0.58) 48%, rgba(4, 12, 22, 0.14) 100%)',
    motif: 'aurora',
  },

  // 13. PLASMA HORIZON
  'plasma-horizon': {
    id: 'plasma-horizon',
    name: 'Plasma Event Horizon',
    subtitle: 'Ultraviolet Singularity Field',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(192, 132, 252, 0.20) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(244, 114, 182, 0.15) 0%, transparent 46%), linear-gradient(155deg, #070412 0%, #100926 52%, #180E38 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(20, 12, 44, 0.92) 0%, rgba(11, 7, 26, 0.88) 100%)',
    panelBg: 'rgba(23, 14, 52, 0.94)',
    inputBg: '#0B061A',
    cardBorder: 'rgba(192, 132, 252, 0.30)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 32px -12px rgba(168, 85, 247, 0.30)',
    primaryText: '#FAF5FF',
    secondaryText: '#C9B2E8',
    accentHex: '#C084FC',
    secondaryAccentHex: '#F472B6',
    ctaStyle: 'linear-gradient(135deg, #9333EA 0%, #DB2777 100%)',
    chipBg: 'rgba(192, 132, 252, 0.14)',
    chipBorder: 'rgba(192, 132, 252, 0.36)',
    watermarkSrc: '',
    watermarkAlt: 'Ultraviolet plasma singularity waves',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(11, 6, 26, 0.92) 0%, rgba(11, 6, 26, 0.58) 48%, rgba(11, 6, 26, 0.14) 100%)',
    motif: 'orbital',
  },

  // 14. ARCTIC TITANIUM
  'arctic-titanium': {
    id: 'arctic-titanium',
    name: 'Arctic Titanium Stealth',
    subtitle: 'Monolithic Alloy & Ice Cobalt',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(96, 165, 250, 0.17) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(148, 163, 184, 0.13) 0%, transparent 46%), linear-gradient(155deg, #06090F 0%, #0D131F 52%, #131C2E 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(16, 23, 36, 0.92) 0%, rgba(9, 13, 22, 0.88) 100%)',
    panelBg: 'rgba(19, 27, 42, 0.94)',
    inputBg: '#080C15',
    cardBorder: 'rgba(96, 165, 250, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(96, 165, 250, 0.24)',
    primaryText: '#F8FAFC',
    secondaryText: '#A8B9D0',
    accentHex: '#60A5FA',
    secondaryAccentHex: '#CBD5E1',
    ctaStyle: 'linear-gradient(135deg, #2563EB 0%, #475569 100%)',
    chipBg: 'rgba(96, 165, 250, 0.13)',
    chipBorder: 'rgba(96, 165, 250, 0.34)',
    watermarkSrc: '',
    watermarkAlt: 'Arctic titanium architectural grid',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(8, 12, 21, 0.92) 0%, rgba(8, 12, 21, 0.58) 48%, rgba(8, 12, 21, 0.14) 100%)',
    motif: 'quantum',
  },

  // 15. SERENGETI ECLIPSE
  'serengeti-eclipse': {
    id: 'serengeti-eclipse',
    name: 'Serengeti Dusk Eclipse',
    subtitle: 'Terracotta Ember & Horizon Gold',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(251, 146, 60, 0.18) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(234, 88, 12, 0.15) 0%, transparent 46%), linear-gradient(155deg, #0D0604 0%, #190D08 52%, #24130B 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(30, 16, 10, 0.92) 0%, rgba(18, 9, 6, 0.88) 100%)',
    panelBg: 'rgba(34, 18, 11, 0.94)',
    inputBg: '#120905',
    cardBorder: 'rgba(251, 146, 60, 0.30)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(234, 88, 12, 0.26)',
    primaryText: '#FFF7ED',
    secondaryText: '#DFB79E',
    accentHex: '#FB923C',
    secondaryAccentHex: '#FBBF24',
    ctaStyle: 'linear-gradient(135deg, #EA580C 0%, #D97706 100%)',
    chipBg: 'rgba(251, 146, 60, 0.13)',
    chipBorder: 'rgba(251, 146, 60, 0.35)',
    watermarkSrc: '',
    watermarkAlt: 'Serengeti dusk solar ring',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(18, 9, 5, 0.92) 0%, rgba(18, 9, 5, 0.58) 48%, rgba(18, 9, 5, 0.14) 100%)',
    motif: 'corona',
  },

  // 16. SYNTHWAVE NOCTURNE
  'synthwave-nocturne': {
    id: 'synthwave-nocturne',
    name: 'Neon Nocturne Horizon',
    subtitle: 'Cybernetic Laser & Midnight Violet',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(236, 72, 153, 0.19) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(34, 211, 238, 0.16) 0%, transparent 46%), linear-gradient(155deg, #080314 0%, #120728 52%, #1B0B3B 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(22, 10, 46, 0.92) 0%, rgba(12, 5, 26, 0.88) 100%)',
    panelBg: 'rgba(25, 11, 52, 0.94)',
    inputBg: '#0C051C',
    cardBorder: 'rgba(34, 211, 238, 0.30)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 32px -12px rgba(236, 72, 153, 0.28)',
    primaryText: '#F8F5FF',
    secondaryText: '#C4B3EA',
    accentHex: '#22D3EE',
    secondaryAccentHex: '#EC4899',
    ctaStyle: 'linear-gradient(135deg, #06B6D4 0%, #DB2777 100%)',
    chipBg: 'rgba(34, 211, 238, 0.13)',
    chipBorder: 'rgba(236, 72, 153, 0.36)',
    watermarkSrc: '',
    watermarkAlt: 'Cybernetic neon nocturne horizon',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(12, 5, 28, 0.92) 0%, rgba(12, 5, 28, 0.58) 48%, rgba(12, 5, 28, 0.14) 100%)',
    motif: 'neural',
  },

  // 17. EMERALD VOID
  'emerald-void': {
    id: 'emerald-void',
    name: 'Emerald Rift Reactor',
    subtitle: 'Luminous Viridian Core Energy',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(74, 222, 128, 0.18) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(16, 185, 129, 0.14) 0%, transparent 46%), linear-gradient(155deg, #020A06 0%, #05160E 52%, #092216 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(7, 25, 16, 0.92) 0%, rgba(4, 14, 9, 0.88) 100%)',
    panelBg: 'rgba(9, 29, 19, 0.94)',
    inputBg: '#040F0A',
    cardBorder: 'rgba(74, 222, 128, 0.28)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 30px -12px rgba(74, 222, 128, 0.25)',
    primaryText: '#F0FDF4',
    secondaryText: '#9BD4AF',
    accentHex: '#4ADE80',
    secondaryAccentHex: '#10B981',
    ctaStyle: 'linear-gradient(135deg, #16A34A 0%, #059669 100%)',
    chipBg: 'rgba(74, 222, 128, 0.13)',
    chipBorder: 'rgba(74, 222, 128, 0.34)',
    watermarkSrc: '',
    watermarkAlt: 'Emerald rift reactor field',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(4, 15, 10, 0.92) 0%, rgba(4, 15, 10, 0.58) 48%, rgba(4, 15, 10, 0.14) 100%)',
    motif: 'quantum',
  },

  // 18. COBALT STARLIGHT
  'cobalt-starlight': {
    id: 'cobalt-starlight',
    name: 'Cobalt Starlight Citadel',
    subtitle: 'Royal Sapphire & Celestial Horizon',
    pageBackground:
      'radial-gradient(circle at 82% 16%, rgba(59, 130, 246, 0.20) 0%, transparent 45%), radial-gradient(circle at 18% 82%, rgba(34, 211, 238, 0.14) 0%, transparent 46%), linear-gradient(155deg, #030714 0%, #08122E 52%, #0D1B44 100%)',
    surfaceBackground:
      'linear-gradient(145deg, rgba(10, 20, 50, 0.92) 0%, rgba(6, 12, 30, 0.88) 100%)',
    panelBg: 'rgba(12, 23, 56, 0.94)',
    inputBg: '#060C20',
    cardBorder: 'rgba(59, 130, 246, 0.30)',
    cardShadow: '0 24px 56px -18px rgba(0, 0, 0, 0.78), 0 0 32px -12px rgba(59, 130, 246, 0.30)',
    primaryText: '#EFF6FF',
    secondaryText: '#9EB8E8',
    accentHex: '#3B82F6',
    secondaryAccentHex: '#22D3EE',
    ctaStyle: 'linear-gradient(135deg, #2563EB 0%, #0891B2 100%)',
    chipBg: 'rgba(59, 130, 246, 0.14)',
    chipBorder: 'rgba(59, 130, 246, 0.36)',
    watermarkSrc: '',
    watermarkAlt: 'Cobalt starlight cosmic citadel',
    watermarkOpacity: 0.96,
    watermarkPosition: 'center center',
    watermarkScale: 1,
    watermarkBlendMode: 'normal',
    watermarkMask: 'none',
    watermarkOverlayGradient:
      'linear-gradient(96deg, rgba(6, 12, 32, 0.92) 0%, rgba(6, 12, 32, 0.58) 48%, rgba(6, 12, 32, 0.14) 100%)',
    motif: 'celestial',
  },
};

export const ALL_THEME_IDS = Object.keys(TOOL_THEMES) as ThemeId[];

export const ROUTE_TO_THEME: Record<ActiveRoute, ThemeId> = {
  home: 'milky-way',
  chat: 'milky-way',
  memory: 'milky-way',
  code: 'nyegere',
  workspace: 'nyegere',
  research: 'saturn',
  agent: 'saturn',
  image: 'tanzanite',
  writing: 'tanzanite',
  voice: 'aurora-pulse',
  translation: 'aurora-pulse',
  data: 'quantum-grid',
  file: 'quantum-grid',
  admin: 'quantum-grid',
  document: 'solar-corona',
  summarizer: 'solar-corona',
  automation: 'cyber-emerald',
  search: 'cyber-emerald',
  'cat-intelligence': 'milky-way',
  'cat-agents': 'saturn',
  'cat-workspace': 'nyegere',
  'cat-creative': 'tanzanite',
  'cat-developer': 'nyegere',
  'cat-automation': 'cyber-emerald',
  'cat-security': 'quantum-grid',
  'cat-connect': 'aurora-pulse',
  settings: 'milky-way',
  billing: 'solar-corona',
  help: 'saturn',
};

export function getThemeForRoute(route: ActiveRoute, overrideThemeId?: ThemeId | null): ToolThemeTokens {
  if (overrideThemeId && TOOL_THEMES[overrideThemeId]) {
    return TOOL_THEMES[overrideThemeId];
  }
  return TOOL_THEMES[ROUTE_TO_THEME[route] ?? 'milky-way'];
}
