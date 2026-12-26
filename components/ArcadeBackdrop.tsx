'use client';

import type {GameMode} from '@/lib/snake/types';

interface ArcadeBackdropProps {
  mode: GameMode;
  beatingRecord?: boolean;
}

const MODE_GLOW: Record<GameMode, {primary: string; grid: string; accent: string}> = {
  classic: {
    primary: 'rgba(74, 222, 128, 0.13)',
    grid: '#34D399',
    accent: 'rgba(251, 191, 36, 0.06)',
  },
  turbo: {
    primary: 'rgba(244, 63, 94, 0.14)',
    grid: '#FB7185',
    accent: 'rgba(251, 191, 36, 0.08)',
  },
  wrap: {
    primary: 'rgba(251, 191, 36, 0.13)',
    grid: '#FBBF24',
    accent: 'rgba(74, 222, 128, 0.07)',
  },
};

const PIXEL_STARS = [
  {x: '8%', y: '14%', size: 2, opacity: 0.35},
  {x: '16%', y: '28%', size: 3, opacity: 0.25},
  {x: '24%', y: '10%', size: 2, opacity: 0.4},
  {x: '12%', y: '44%', size: 2, opacity: 0.2},
  {x: '84%', y: '16%', size: 3, opacity: 0.32},
  {x: '91%', y: '30%', size: 2, opacity: 0.38},
  {x: '76%', y: '11%', size: 2, opacity: 0.28},
  {x: '88%', y: '46%', size: 2, opacity: 0.22},
  {x: '6%', y: '62%', size: 2, opacity: 0.24},
  {x: '94%', y: '66%', size: 2, opacity: 0.24},
];

export function ArcadeBackdrop({mode, beatingRecord = false}: ArcadeBackdropProps) {
  const palette = MODE_GLOW[mode];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#080B0A]"
      data-testid="arcade-backdrop"
    >
      {/* Ambient CRT phosphor backlight behind the cabinet */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle at 50% 48%, ${
            beatingRecord ? 'rgba(251, 191, 36, 0.16)' : palette.primary
          } 0%, ${palette.accent} 36%, rgba(8, 11, 10, 0) 70%)`,
        }}
      />

      {/* Quiet upper pixel-star atmosphere */}
      <div className="absolute inset-0">
        {PIXEL_STARS.map((star, idx) => (
          <span
            key={idx}
            className="absolute block bg-[#CBE0D4]"
            style={{
              left: star.x,
              top: star.y,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity,
            }}
          />
        ))}
      </div>

      {/* Retro 1984 perspective vector horizon grid on lower half */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-[44vh] opacity-30"
      >
        <defs>
          <linearGradient id="horizon-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.grid} stopOpacity="0" />
            <stop offset="28%" stopColor={palette.grid} stopOpacity="0.45" />
            <stop offset="100%" stopColor={palette.grid} stopOpacity="0.12" />
          </linearGradient>
          <radialGradient id="grid-mask-grad" cx="50%" cy="60%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="75%" stopColor="#FFFFFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </radialGradient>
          <mask id="grid-vignette-mask">
            <rect width="1440" height="420" fill="url(#grid-mask-grad)" />
          </mask>
        </defs>

        <g mask="url(#grid-vignette-mask)" stroke="url(#horizon-fade)" strokeWidth="1.2">
          {/* Horizon baseline */}
          <line x1="0" y1="48" x2="1440" y2="48" strokeOpacity="0.55" />

          {/* Perspective depth horizontals */}
          <line x1="0" y1="74" x2="1440" y2="74" />
          <line x1="0" y1="108" x2="1440" y2="108" />
          <line x1="0" y1="152" x2="1440" y2="152" />
          <line x1="0" y1="208" x2="1440" y2="208" />
          <line x1="0" y1="278" x2="1440" y2="278" />
          <line x1="0" y1="364" x2="1440" y2="364" />

          {/* Perspective radiating verticals from vanishing point (720, -40) */}
          {[-9, -7, -5, -3, -2, -1, 0, 1, 2, 3, 5, 7, 9].map((slot) => {
            const topX = 720 + slot * 42;
            const botX = 720 + slot * 190;
            return <line key={slot} x1={topX} y1={48} x2={botX} y2={420} />;
          })}
        </g>
      </svg>

      {/* Subtle architectural cabinet flank rails on desktop */}
      <div className="hidden lg:block absolute inset-y-0 left-[calc(50%-430px)] w-px bg-gradient-to-b from-transparent via-[#25332B]/45 to-transparent" />
      <div className="hidden lg:block absolute inset-y-0 right-[calc(50%-430px)] w-px bg-gradient-to-b from-transparent via-[#25332B]/45 to-transparent" />
    </div>
  );
}
