import type { ToolThemeTokens } from '../styles/toolThemes';

interface ThemeMotifProps {
  theme: ToolThemeTokens;
}

export function ThemeMotif({ theme }: ThemeMotifProps) {
  if (theme.motif === 'orbital') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 420 220"
        className="pointer-events-none absolute -right-12 -top-10 h-56 w-[420px] opacity-35 select-none"
      >
        <ellipse
          cx="230"
          cy="110"
          rx="170"
          ry="48"
          transform="rotate(-14 230 110)"
          fill="none"
          stroke={theme.accentHex}
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <ellipse
          cx="230"
          cy="110"
          rx="132"
          ry="34"
          transform="rotate(-14 230 110)"
          fill="none"
          stroke={theme.secondaryAccentHex}
          strokeWidth="1"
        />
      </svg>
    );
  }

  if (theme.motif === 'engineering' || theme.motif === 'quantum') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 320 140"
        className="pointer-events-none absolute right-4 top-3 h-28 w-72 opacity-30 select-none"
      >
        <path
          d="M20 20 H300 M20 20 V110"
          fill="none"
          stroke={theme.accentHex}
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        {[60, 120, 180, 240, 280].map((x) => (
          <line
            key={x}
            x1={x}
            y1="14"
            x2={x}
            y2="26"
            stroke={theme.secondaryAccentHex}
            strokeWidth="1.2"
          />
        ))}
      </svg>
    );
  }

  if (theme.motif === 'crystalline') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 280 200"
        className="pointer-events-none absolute -right-6 -top-6 h-48 w-64 opacity-30 select-none"
      >
        <polygon
          points="140,12 248,68 212,182 68,182 32,68"
          fill="none"
          stroke={theme.accentHex}
          strokeWidth="1.2"
        />
        <polygon
          points="140,12 212,182 68,182"
          fill="none"
          stroke={theme.secondaryAccentHex}
          strokeWidth="0.9"
          strokeDasharray="4 4"
        />
      </svg>
    );
  }

  if (theme.motif === 'aurora' || theme.motif === 'neural') {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 320 160"
        className="pointer-events-none absolute right-3 top-3 h-36 w-72 opacity-35 select-none"
      >
        <path
          d="M20 110 C110 40, 200 130, 300 45"
          fill="none"
          stroke={theme.accentHex}
          strokeWidth="1.4"
        />
        <path
          d="M40 130 C130 60, 210 140, 305 70"
          fill="none"
          stroke={theme.secondaryAccentHex}
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      </svg>
    );
  }

  // celestial / corona
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 160"
      className="pointer-events-none absolute right-2 top-2 h-36 w-72 opacity-40 select-none"
    >
      <circle cx="240" cy="40" r="2" fill={theme.accentHex} />
      <circle cx="282" cy="72" r="1.5" fill={theme.secondaryAccentHex} />
      <circle cx="195" cy="28" r="1.5" fill={theme.accentHex} />
      <path d="M240 31 V49 M231 40 H249" stroke={theme.accentHex} strokeWidth="1" />
    </svg>
  );
}
