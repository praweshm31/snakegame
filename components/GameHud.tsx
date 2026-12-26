'use client';

import {Pause, Play, RotateCcw, Volume2, VolumeX} from 'lucide-react';
import {MODE_CONFIGS} from '@/lib/snake/engine';
import type {GamePhase, HudSnapshot} from '@/lib/snake/types';

interface GameHudProps {
  hud: HudSnapshot;
  phase: GamePhase;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

export function GameHud({
  hud,
  phase,
  muted,
  onToggleMute,
  onTogglePause,
  onRestart,
}: GameHudProps) {
  const isPaused = phase === 'paused';
  const modeLabel = MODE_CONFIGS[hud.mode].label;

  return (
    <div
      className="w-full flex items-center justify-between gap-3 px-3 sm:px-4 py-2 bg-[#141A17] border border-[#2B3831] rounded-sm"
      data-testid="game-hud"
    >
      {/* Left: Hero Score & Personal Best */}
      <div className="flex items-center gap-4 sm:gap-6 min-w-0">
        <div className="flex flex-col">
          <span className="text-[10px] sm:text-[11px] font-medium tracking-[0.14em] text-[#8AA094] uppercase leading-none">
            Score
          </span>
          <span
            className="font-arcade tabular-nums text-xl sm:text-2xl leading-tight text-[#ECF4E8]"
            data-testid="hud-score"
            aria-label={`Score ${hud.score}`}
          >
            {Math.round(hud.score)}
          </span>
        </div>

        <div className="h-7 w-px bg-[#2B3831] shrink-0" aria-hidden="true" />

        <div className="flex flex-col">
          <span className="text-[10px] sm:text-[11px] font-medium tracking-[0.14em] text-[#8AA094] uppercase leading-none">
            Best
          </span>
          <span
            className={`font-arcade tabular-nums text-xl sm:text-2xl leading-tight transition-colors duration-150 ${
              hud.beatingRecord ? 'text-[#FBBF24]' : 'text-[#A7BFB2]'
            }`}
            data-testid="hud-best"
            aria-label={`Best score ${hud.bestScore}`}
          >
            {Math.round(hud.bestScore)}
          </span>
        </div>
      </div>

      {/* Center: Level, Mode, and Live Combo Multiplier */}
      <div className="flex items-center gap-2 text-[11px] sm:text-xs text-[#A7BFB2] tabular-nums whitespace-nowrap">
        <span>
          <span className="hidden sm:inline">Level </span>
          <span className="sm:hidden">L</span>
          <strong className="font-arcade text-[#ECF4E8]" data-testid="hud-level">
            {hud.level}
          </strong>
        </span>
        <span className="hidden sm:inline text-[#4B6155]" aria-hidden="true">
          ·
        </span>
        <span className="hidden sm:inline text-[#8AA094]">{modeLabel}</span>
        {hud.comboCount >= 2 && (
          <>
            <span className="text-[#4B6155]" aria-hidden="true">
              ·
            </span>
            <span className="font-arcade text-[#FBBF24]" data-testid="hud-combo">
              {hud.comboCount}x
            </span>
          </>
        )}
      </div>

      {/* Right: Compact Utility Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          title={muted ? 'Unmute (M)' : 'Mute (M)'}
          className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-sm border border-[#2B3831] bg-[#1B241F] text-[#CBE0D4] hover:border-[#4ADE80]/60 hover:text-[#ECF4E8] active:scale-95 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onTogglePause();
          }}
          disabled={phase === 'gameover' || phase === 'dying'}
          aria-label={isPaused ? 'Resume game' : 'Pause game'}
          title={isPaused ? 'Resume (P)' : 'Pause (P)'}
          className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-sm border border-[#2B3831] bg-[#1B241F] text-[#CBE0D4] hover:border-[#4ADE80]/60 hover:text-[#ECF4E8] active:scale-95 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
        >
          {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onRestart();
          }}
          aria-label="Restart game"
          title="Restart (R)"
          className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-sm border border-[#2B3831] bg-[#1B241F] text-[#CBE0D4] hover:border-[#FBBF24]/60 hover:text-[#ECF4E8] active:scale-95 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
