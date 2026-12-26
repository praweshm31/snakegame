'use client';

import {useState} from 'react';
import {motion} from 'motion/react';
import {Check, Play, RotateCcw, Trophy} from 'lucide-react';
import {MODE_CONFIGS} from '@/lib/snake/engine';
import {sanitizeInitials, validateInitials} from '@/lib/snake/storage';
import type {HudSnapshot, RunSnapshot} from '@/lib/snake/types';

interface PauseModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.15}}
      className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#080B0A]/82"
      data-testid="pause-modal"
    >
      <motion.div
        initial={{scale: 0.96, opacity: 0}}
        animate={{scale: 1, opacity: 1}}
        exit={{scale: 0.96, opacity: 0}}
        transition={{duration: 0.16}}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="w-full max-w-[340px] bg-[#131916] border border-[#314239] rounded-sm p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)] flex flex-col gap-5"
      >
        <div className="text-center">
          <h2
            id="pause-title"
            className="font-arcade text-2xl text-[#ECF4E8] tracking-wider"
          >
            Paused
          </h2>
          <p className="text-xs text-[#8AA094] mt-1">
            {MODE_CONFIGS[hud.mode].label} Mode · Press P or Esc to resume
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#24302A] text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8AA094]">
              Score
            </div>
            <div className="font-arcade text-lg text-[#ECF4E8] tabular-nums">
              {hud.score}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8AA094]">
              Best
            </div>
            <div className="font-arcade text-lg text-[#FBBF24] tabular-nums">
              {hud.bestScore}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8AA094]">
              Level
            </div>
            <div className="font-arcade text-lg text-[#4ADE80] tabular-nums">
              {hud.level}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 px-5 flex items-center justify-center gap-2 bg-[#4ADE80] hover:bg-[#62E894] text-[#08120C] font-arcade text-sm font-bold tracking-wider rounded-sm transition-colors cursor-pointer shadow-[0_3px_0_#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECF4E8]"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Resume</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-4 flex items-center justify-center gap-2 bg-[#1B241F] hover:bg-[#233029] border border-[#2D3C34] text-[#ECF4E8] font-arcade text-xs tracking-wider rounded-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full py-2 px-4 text-xs text-[#9BB2A5] hover:text-[#ECF4E8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
          >
            Title Screen
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface GameOverModalProps {
  snapshot: RunSnapshot;
  defaultInitials: string;
  onSaveScore: (initials: string) => {saved: boolean; rank: number};
  onPlayAgain: () => void;
  onOpenHighScores: () => void;
  onReturnTitle: () => void;
}

export function GameOverModal({
  snapshot,
  defaultInitials,
  onSaveScore,
  onPlayAgain,
  onOpenHighScores,
  onReturnTitle,
}: GameOverModalProps) {
  const [initials, setInitials] = useState(defaultInitials);
  const [error, setError] = useState<string | null>(null);
  const [savedRank, setSavedRank] = useState<number | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateInitials(initials);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError(null);
    const res = onSaveScore(check.cleaned);
    if (res.saved) {
      setSavedRank(res.rank);
    }
  };

  const subtitle = snapshot.won
    ? 'Perfect Clear · Full Arena'
    : snapshot.isNewBest
      ? 'New Personal High Score'
      : snapshot.crashReason === 'wall'
        ? 'Arena Wall Impact'
        : snapshot.crashReason === 'self'
          ? 'Tail Collision'
          : 'Run Complete';

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.16}}
      className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#080B0A]/86"
      data-testid="gameover-modal"
    >
      <motion.div
        initial={{scale: 0.96, opacity: 0}}
        animate={{scale: 1, opacity: 1}}
        exit={{scale: 0.96, opacity: 0}}
        transition={{duration: 0.18}}
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        className="w-full max-w-[360px] bg-[#131916] border border-[#314239] rounded-sm p-5 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.85)] flex flex-col gap-4"
      >
        <div className="text-center">
          <h2
            id="gameover-title"
            className={`font-arcade text-2xl sm:text-3xl tracking-wider ${
              snapshot.won
                ? 'text-[#4ADE80]'
                : snapshot.isNewBest
                  ? 'text-[#FBBF24]'
                  : 'text-[#F43F5E]'
            }`}
          >
            {snapshot.won ? 'Victory' : 'Game Over'}
          </h2>
          <p className="text-xs text-[#A7BFB2] mt-1">
            {subtitle} · {MODE_CONFIGS[snapshot.mode].label}
          </p>
        </div>

        {/* Frozen End-of-Run Metrics */}
        <div className="grid grid-cols-3 gap-2 py-3 border-y border-[#24302A] text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8AA094]">
              Score
            </div>
            <div
              className="font-arcade text-xl text-[#ECF4E8] tabular-nums"
              data-testid="final-score"
            >
              {snapshot.score}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8AA094]">
              Best
            </div>
            <div
              className="font-arcade text-xl text-[#FBBF24] tabular-nums"
              data-testid="final-best"
            >
              {snapshot.bestScore}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-[#8AA094]">
              Apples
            </div>
            <div className="font-arcade text-xl text-[#4ADE80] tabular-nums">
              {snapshot.apples}
            </div>
          </div>
        </div>

        {/* High Score Initials Entry (when score > 0 and qualifies) */}
        {snapshot.qualifiesForBoard && savedRank === null && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
            <label
              htmlFor="arcade-initials"
              className="text-xs text-[#CBE0D4] flex items-center justify-between"
            >
              <span>Record on Leaderboard</span>
              <span className="text-[11px] text-[#8AA094]">3-char tag</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="arcade-initials"
                type="text"
                inputMode="text"
                autoComplete="off"
                maxLength={3}
                value={initials}
                onChange={(e) => {
                  setInitials(sanitizeInitials(e.target.value));
                  if (error) setError(null);
                }}
                placeholder="AAA"
                className="w-24 py-2 px-3 bg-[#0C110E] border border-[#35493E] rounded-sm font-arcade text-base tracking-[0.22em] text-center uppercase text-[#ECF4E8] placeholder:text-[#4F6358] focus:outline-none focus:border-[#4ADE80]"
              />
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 bg-[#FBBF24] hover:bg-[#FCD34D] text-[#141004] font-arcade text-xs font-bold tracking-wider rounded-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#ECF4E8]"
              >
                Save Score
              </button>
            </div>
            {error && (
              <p
                role="alert"
                className="text-[11px] text-[#FDA4AF]"
                data-testid="initials-error"
              >
                {error}
              </p>
            )}
          </form>
        )}

        {savedRank !== null && (
          <div
            className="flex items-center justify-between py-2 px-3 bg-[#192820] border border-[#2F5E41] rounded-sm text-xs text-[#BBF7D0]"
            data-testid="score-saved-banner"
          >
            <span className="flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
              Saved as <strong className="font-arcade">{initials}</strong> · Rank #
              {savedRank}
            </span>
            <button
              type="button"
              onClick={onOpenHighScores}
              className="underline hover:text-white cursor-pointer whitespace-nowrap"
            >
              View
            </button>
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="w-full py-3 px-5 flex items-center justify-center gap-2 bg-[#4ADE80] hover:bg-[#62E894] text-[#08120C] font-arcade text-sm font-bold tracking-wider rounded-sm transition-colors cursor-pointer shadow-[0_3px_0_#15803D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ECF4E8]"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Play Again</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenHighScores}
              className="py-2 px-3 flex items-center justify-center gap-1.5 bg-[#1B241F] hover:bg-[#233029] border border-[#2D3C34] text-[#D7E8DE] font-arcade text-[11px] tracking-wider rounded-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            >
              <Trophy className="w-3.5 h-3.5 text-[#FBBF24]" />
              <span>High Scores</span>
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="py-2 px-3 flex items-center justify-center bg-[#1B241F] hover:bg-[#233029] border border-[#2D3C34] text-[#A7BFB2] hover:text-[#ECF4E8] font-arcade text-[11px] tracking-wider rounded-sm transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            >
              Title
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
