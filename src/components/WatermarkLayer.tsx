import { useState, useEffect } from 'react';
import type { ThemeId } from '../types/nova';
import { TOOL_THEMES } from '../styles/toolThemes';

interface WatermarkLayerProps {
  themeId?: ThemeId;
  src?: string;
  alt?: string;
  opacity?: number;
  position?: string;
  scale?: number;
  blendMode?: 'normal' | 'multiply' | 'soft-light' | 'luminosity' | 'overlay' | 'screen';
  mask?: 'radial' | 'edge' | 'bottom' | 'none';
  gradientOverlay?: string;
  className?: string;
}

function ProceduralThemeBackdrop({ themeId }: { themeId: ThemeId }) {
  const theme = TOOL_THEMES[themeId];
  const uid = themeId.replace(/[^a-z0-9]/gi, '');
  const baseBg = theme.inputBg || '#070A14';
  const primary = theme.accentHex;
  const secondary = theme.secondaryAccentHex;

  if (theme.motif === 'aurora') {
    return (
      <svg
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`aur-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={primary} stopOpacity="0.62" />
            <stop offset="55%" stopColor={secondary} stopOpacity="0.48" />
            <stop offset="100%" stopColor={baseBg} stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`aurGlow-${uid}`} cx="76%" cy="38%" r="50%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.58" />
            <stop offset="50%" stopColor={secondary} stopOpacity="0.24" />
            <stop offset="100%" stopColor={baseBg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="500" fill={baseBg} />
        <rect width="1200" height="500" fill={`url(#aurGlow-${uid})`} />
        <path
          d="M340,450 C520,230 740,360 920,145 C1030,45 1120,105 1200,65 L1200,500 Z"
          fill={`url(#aur-${uid})`}
        />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`M460,${255 + i * 28} Q760,${160 + i * 20} 1185,${225 + i * 16}`}
            fill="none"
            stroke={i % 2 === 0 ? primary : secondary}
            strokeWidth={1.8 - i * 0.22}
            strokeOpacity={0.78 - i * 0.1}
          />
        ))}
      </svg>
    );
  }

  if (theme.motif === 'quantum' || theme.motif === 'engineering') {
    return (
      <svg
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <pattern id={`qGrid-${uid}`} width="44" height="44" patternUnits="userSpaceOnUse">
            <path d="M 44 0 L 0 0 0 44" fill="none" stroke={primary} strokeOpacity="0.18" strokeWidth="1" />
          </pattern>
          <radialGradient id={`qCore-${uid}`} cx="78%" cy="45%" r="46%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.48" />
            <stop offset="45%" stopColor={secondary} stopOpacity="0.20" />
            <stop offset="100%" stopColor={baseBg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="500" fill={baseBg} />
        <rect width="1200" height="500" fill={`url(#qGrid-${uid})`} />
        <rect width="1200" height="500" fill={`url(#qCore-${uid})`} />
        {[85, 145, 205].map((r, idx) => (
          <circle
            key={r}
            cx="935"
            cy="235"
            r={r}
            fill="none"
            stroke={idx === 1 ? secondary : primary}
            strokeWidth="1.6"
            strokeOpacity={0.68 - idx * 0.14}
            strokeDasharray={idx === 1 ? '6 6' : undefined}
          />
        ))}
        <path d="M680 235 H1180 M935 20 V450" stroke={secondary} strokeOpacity="0.44" strokeWidth="1" />
      </svg>
    );
  }

  if (theme.motif === 'corona' || theme.motif === 'orbital') {
    return (
      <svg
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`solRing-${uid}`} cx="76%" cy="46%" r="44%">
            <stop offset="26%" stopColor={baseBg} stopOpacity="1" />
            <stop offset="35%" stopColor={primary} stopOpacity="0.96" />
            <stop offset="50%" stopColor={secondary} stopOpacity="0.48" />
            <stop offset="100%" stopColor={baseBg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="500" fill={baseBg} />
        <rect width="1200" height="500" fill={`url(#solRing-${uid})`} />
        <circle cx="912" cy="230" r="108" fill={baseBg} stroke={primary} strokeWidth="2.6" strokeOpacity="0.90" />
        <ellipse
          cx="912"
          cy="230"
          rx="220"
          ry="68"
          transform="rotate(-14 912 230)"
          fill="none"
          stroke={secondary}
          strokeWidth="1.4"
          strokeOpacity="0.62"
          strokeDasharray="5 7"
        />
      </svg>
    );
  }

  if (theme.motif === 'crystalline') {
    return (
      <svg
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`cryGrad-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={primary} stopOpacity="0.52" />
            <stop offset="100%" stopColor={secondary} stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <rect width="1200" height="500" fill={baseBg} />
        <polygon points="880,35 1120,175 1040,420 740,420 660,175" fill={`url(#cryGrad-${uid})`} stroke={primary} strokeOpacity="0.55" strokeWidth="1.5" />
        <polygon points="880,35 1040,420 740,420" fill="none" stroke={secondary} strokeOpacity="0.45" strokeWidth="1.2" />
        <polygon points="560,290 740,145 920,330 680,470" fill={primary} fillOpacity="0.12" stroke={primary} strokeOpacity="0.32" strokeWidth="1" />
      </svg>
    );
  }

  if (theme.motif === 'celestial') {
    return (
      <svg
        viewBox="0 0 1200 500"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`celGlow-${uid}`} cx="76%" cy="42%" r="48%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.52" />
            <stop offset="50%" stopColor={secondary} stopOpacity="0.22" />
            <stop offset="100%" stopColor={baseBg} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1200" height="500" fill={baseBg} />
        <rect width="1200" height="500" fill={`url(#celGlow-${uid})`} />
        {[
          [660, 120, 2.5],
          [780, 90, 3],
          [890, 180, 3.5],
          [1020, 110, 2.5],
          [940, 310, 3],
          [1100, 260, 2.5],
          [740, 340, 2],
        ].map(([cx, cy, r], idx) => (
          <circle key={idx} cx={cx} cy={cy} r={r} fill={idx % 2 === 0 ? primary : secondary} fillOpacity="0.88" />
        ))}
        <path
          d="M660 120 L780 90 L890 180 L1020 110 M890 180 L940 310 L1100 260"
          fill="none"
          stroke={primary}
          strokeOpacity="0.42"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // neural
  return (
    <svg
      viewBox="0 0 1200 500"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`cyGlow-${uid}`} cx="78%" cy="48%" r="48%">
          <stop offset="0%" stopColor={primary} stopOpacity="0.46" />
          <stop offset="55%" stopColor={secondary} stopOpacity="0.20" />
          <stop offset="100%" stopColor={baseBg} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="500" fill={baseBg} />
      <rect width="1200" height="500" fill={`url(#cyGlow-${uid})`} />
      {[
        'M600,120 L760,120 L820,180 L1040,180',
        'M640,250 L800,250 L860,210 L1140,210',
        'M680,360 L840,360 L900,290 L1120,290',
      ].map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={i === 1 ? secondary : primary}
          strokeWidth="1.9"
          strokeOpacity="0.76"
        />
      ))}
      {[
        [820, 180],
        [1040, 180],
        [860, 210],
        [900, 290],
        [1120, 290],
      ].map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r="5"
          fill={baseBg}
          stroke={idx % 2 === 0 ? primary : secondary}
          strokeWidth="2"
        />
      ))}
    </svg>
  );
}

export function WatermarkLayer({
  themeId = 'milky-way',
  src,
  alt,
  opacity,
  position,
  scale,
  blendMode,
  mask,
  gradientOverlay,
  className = '',
}: WatermarkLayerProps) {
  const theme = TOOL_THEMES[themeId] ?? TOOL_THEMES['milky-way'];
  const resolvedSrc = src ?? theme.watermarkSrc;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  useEffect(() => {
    setFailedSrc(null);
  }, [resolvedSrc]);

  const resolvedAlt = alt ?? theme.watermarkAlt;
  const resolvedOpacity = opacity ?? theme.watermarkOpacity;
  const resolvedPosition = position ?? theme.watermarkPosition;
  const resolvedScale = scale ?? theme.watermarkScale;
  const resolvedBlend = blendMode ?? theme.watermarkBlendMode;
  const resolvedMask = mask ?? theme.watermarkMask;
  const resolvedOverlay = gradientOverlay ?? theme.watermarkOverlayGradient;

  const maskClass =
    resolvedMask === 'edge'
      ? 'watermark-mask-edge'
      : resolvedMask === 'bottom'
        ? 'watermark-mask-bottom'
        : resolvedMask === 'radial'
          ? 'watermark-mask-radial'
          : '';

  const showImg = Boolean(resolvedSrc && failedSrc !== resolvedSrc);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none transition-all duration-700 ${className}`}
    >
      {showImg ? (
        <img
          key={resolvedSrc}
          src={resolvedSrc}
          alt={resolvedAlt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailedSrc(resolvedSrc)}
          className={`h-full w-full object-cover ${maskClass} transition-all duration-700`}
          style={{
            opacity: resolvedOpacity,
            objectPosition: resolvedPosition,
            transform: `scale(${resolvedScale})`,
            mixBlendMode: resolvedBlend,
          }}
        />
      ) : (
        <div className="h-full w-full transition-opacity duration-700" style={{ opacity: resolvedOpacity }}>
          <ProceduralThemeBackdrop themeId={themeId} />
        </div>
      )}

      {resolvedOverlay && (
        <div
          className="absolute inset-0 transition-all duration-700"
          style={{
            background: resolvedOverlay,
          }}
        />
      )}
    </div>
  );
}
