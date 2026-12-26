'use client';

import {motion} from 'motion/react';
import {Play, Trophy, Volume2, VolumeX} from 'lucide-react';
import {MODE_CONFIGS} from '@/lib/snake/engine';
import type {GameMode} from '@/lib/snake/types';
import {ArcadeLogo} from './ArcadeLogo';

interface TitleOverlayProps {
  mode: GameMode;
  bestScore: number;
  cabinetRecord: number;
  muted: boolean;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onOpenHighScores: () => void;
  onToggleMute: () => void;
}

const MODES: GameMode[] = ['classic', 'turbo', 'wrap'];

export function TitleOverlay({
  mode,
  bestScore,
  cabinetRecord,
  muted,
  onSelectMode,
  onStart,
  onOpenHighScores,
  onToggleMute,
}: TitleOverlayProps) {
  const activeConfig = MODE_CONFIGS[mode];

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.18}}
      className="absolute inset-0 z-20 flex flex-col items-center justify-between p-4 sm:p-6 bg-[#0A0E0C]/80"
      data-testid="title-overlay"
    >
      {/* Top quiet utility corner (Sound toggle only) */}
      <div className="w-full flex items-center justify-between text-xs text-[#9BB2A5] tabular-nums">
        <div className="flex items-center gap-2">
          <span>
            Best <strong className="font-arcade text-[#ECF4E8]">{bestScore}</strong>
          </span>
          <span className="text-[#4B6155]" aria-hidden="true">
            ·
          </span>
          <span>
            Top <strong className="font-arcade text-[#FBBF24]">{cabinetRecord}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          className="h-9 w-9 flex items-center justify-center rounded-sm border border-[#2B3831] bg-[#141A17] text-[#CBE0D4] hover:border-[#4ADE80]/60 hover:text-[#ECF4E8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Center focal title emblem, mode selector & primary CTA */}
      <div className="flex flex-col items-center gap-5 w-full max-w-[360px] my-auto">
        <ArcadeLogo />

        {/* Mode selector segmented control */}
        <div className="w-full flex flex-col items-center gap-2">
          <div
            role="group"
            aria-label="Game mode"
            className="grid grid-cols-3 w-full p-1 bg-[#111714] border border-[#2B3831] rounded-sm gap-1"
          >
            {MODES.map((m) => {
              const cfg = MODE_CONFIGS[m];
              const active = m === mode;
              return (
                <button
                  key={m}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectMode(m)}
                  className={`py-2 px-2 text-xs font-arcade whitespace-nowrap transition-colors rounded-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80] ${
                    active
                      ? 'bg-[#213128] text-[#ECF4E8] border border-[#4ADE80]/60'
                      : 'text-[#8AA094] hover:text-[#ECF4E8] border border-transparent'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#9BB2A5] text-center">
            {activeConfig.shortDesc}
          </p>
        </div>

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col gap-2.5 w-full">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="w-full py-3.5 px-6 flex items-center justify-center gap-2.5 bg-[#4ADE80] hover:bg-[#62E894] active:translate-y-px text-[#08120C] font-arcade text-base font-bold tracking-wider rounded-sm transition-colors cursor-pointer shadow-[0_4px_0_#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECF4E8]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Game</span>
          </button>

          <button
            type="button"
            onClick={onOpenHighScores}
            className="w-full py-2.5 px-5 flex items-center justify-center gap-2 bg-[#161E1A] hover:bg-[#1E2923] border border-[#2D3C34] text-[#D7E8DE] font-arcade text-xs tracking-wider rounded-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
          >
            <Trophy className="w-3.5 h-3.5 text-[#FBBF24]" />
            <span>High Scores</span>
          </button>
        </div>
      </div>

      {/* Bottom flat borderless control hint */}
      <p className="text-[11px] sm:text-xs text-[#8AA094] text-center tracking-wide">
        Arrows / WASD Move · Enter Start · P / Esc Pause · M Mute
      </p>
    </motion.div>
  );
}
