'use client';

import {useState} from 'react';
import {motion} from 'motion/react';
import {Trash2, Trophy, X} from 'lucide-react';
import {MODE_CONFIGS} from '@/lib/snake/engine';
import type {StoredArcadeData} from '@/lib/snake/types';

interface HighScoresModalProps {
  data: StoredArcadeData;
  onClose: () => void;
  onClearScores: () => void;
}

export function HighScoresModal({
  data,
  onClose,
  onClearScores,
}: HighScoresModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      transition={{duration: 0.15}}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#070A09]/88"
      data-testid="highscores-modal"
    >
      <motion.div
        initial={{scale: 0.96, opacity: 0}}
        animate={{scale: 1, opacity: 1}}
        exit={{scale: 0.96, opacity: 0}}
        transition={{duration: 0.16}}
        role="dialog"
        aria-modal="true"
        aria-labelledby="highscores-title"
        className="w-full max-w-[460px] max-h-[86dvh] flex flex-col bg-[#131916] border border-[#314239] rounded-sm shadow-[0_24px_60px_rgba(0,0,0,0.85)] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#24302A]">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-4 h-4 text-[#FBBF24]" />
            <h2
              id="highscores-title"
              className="font-arcade text-lg text-[#ECF4E8] tracking-wider"
            >
              High Scores
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close high scores"
            className="h-9 w-9 flex items-center justify-center rounded-sm border border-[#2B3831] bg-[#1B241F] text-[#CBE0D4] hover:border-[#4ADE80]/60 hover:text-[#ECF4E8] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Personal Best Summary Bar */}
        <div className="px-5 py-3 bg-[#101613] border-b border-[#24302A] flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
          <span className="text-[#9BB2A5]">
            Personal Best:{' '}
            <strong className="font-arcade text-sm text-[#FBBF24]">
              {data.bestScore}
            </strong>
          </span>
          <div className="flex items-center gap-2 text-[11px] text-[#8AA094]">
            <span>Classic {data.bestByMode.classic}</span>
            <span aria-hidden="true">·</span>
            <span>Turbo {data.bestByMode.turbo}</span>
            <span aria-hidden="true">·</span>
            <span>Wrap {data.bestByMode.wrap}</span>
          </div>
        </div>

        {/* Leaderboard Table or Empty State */}
        <div className="flex-1 overflow-y-auto px-5 py-3">
          {data.leaderboard.length === 0 ? (
            <div
              className="py-10 text-center flex flex-col items-center gap-2"
              data-testid="highscores-empty"
            >
              <p className="font-arcade text-sm text-[#CBE0D4]">
                No Saved Scores
              </p>
              <p className="text-xs text-[#8AA094] max-w-[260px]">
                Complete a run and enter your 3-letter arcade tag to record a
                score in this browser.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse tabular-nums">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-[#8AA094] border-b border-[#24302A]">
                  <th className="py-2 pr-2 font-medium w-10">#</th>
                  <th className="py-2 pr-2 font-medium">Tag</th>
                  <th className="py-2 pr-2 font-medium text-right">Score</th>
                  <th className="py-2 pr-2 font-medium text-right">Apples</th>
                  <th className="py-2 font-medium text-right">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2823] text-xs">
                {data.leaderboard.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className={
                      idx === 0 ? 'text-[#FBBF24]' : 'text-[#DCEBE2]'
                    }
                  >
                    <td className="py-2.5 pr-2 font-arcade text-[#8AA094]">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 pr-2 font-arcade tracking-widest">
                      {entry.initials}
                    </td>
                    <td className="py-2.5 pr-2 text-right font-arcade">
                      {entry.score}
                    </td>
                    <td className="py-2.5 pr-2 text-right text-[#A7BFB2]">
                      {entry.apples}
                    </td>
                    <td className="py-2.5 text-right text-[#8AA094]">
                      {MODE_CONFIGS[entry.mode].label}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 border-t border-[#24302A] bg-[#101613] flex items-center justify-between gap-3">
          {!confirmClear ? (
            <button
              type="button"
              disabled={data.leaderboard.length === 0 && data.bestScore === 0}
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1.5 text-xs text-[#9BB2A5] hover:text-[#FDA4AF] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Scores</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearScores();
                  setConfirmClear(false);
                }}
                className="py-1.5 px-3 bg-[#F43F5E] hover:bg-[#FB7185] text-white font-arcade text-[11px] rounded-sm transition-colors cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="py-1.5 px-2 text-xs text-[#9BB2A5] hover:text-[#ECF4E8] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="py-2 px-4 bg-[#1E2A23] hover:bg-[#28382F] border border-[#314239] text-[#ECF4E8] font-arcade text-xs rounded-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4ADE80]"
          >
            Done
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
