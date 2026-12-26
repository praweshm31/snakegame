'use client';

import {useCallback, useEffect, useRef, useState} from 'react';
import {AnimatePresence} from 'motion/react';
import {
  computeAttractDirection,
  createInitialEngineState,
  getStepIntervalMs,
  queueDirection,
  stepEngine,
  tickTimers,
} from '@/lib/snake/engine';
import {
  addLeaderboardEntry,
  clearArcadeScores,
  createInitialArcadeData,
  loadArcadeData,
  qualifiesForLeaderboard,
  recordPersonalBest,
  saveArcadeData,
} from '@/lib/snake/storage';
import {
  createRenderFxState,
  renderSnakeCanvas,
  resetRenderFx,
  spawnBurst,
  spawnPopup,
  updateRenderFx,
} from '@/lib/snake/renderer';
import {retroAudio} from '@/lib/snake/audio';
import type {
  BodyDataState,
  Direction,
  EngineState,
  GameMode,
  GamePhase,
  HudSnapshot,
  RunSnapshot,
  StoredArcadeData,
} from '@/lib/snake/types';
import {GameHud} from './GameHud';
import {TitleOverlay} from './TitleOverlay';
import {GameOverModal, PauseModal} from './StatusModals';
import {HighScoresModal} from './HighScoresModal';
import {TouchControls} from './TouchControls';
import {ArcadeBackdrop} from './ArcadeBackdrop';

const HITSTOP_CRASH_SEC = 0.065;
const DEATH_BEAT_SEC = 0.48;
const ATTRACT_STEP_MS = 128;

function toBodyDataState(phase: GamePhase): BodyDataState {
  if (phase === 'dying') return 'playing';
  return phase;
}

export function SnakeArcade() {
  const [phase, setPhase] = useState<GamePhase>('title');
  const [mode, setMode] = useState<GameMode>('classic');
  const [muted, setMuted] = useState<boolean>(false);
  const [showHighScores, setShowHighScores] = useState<boolean>(false);
  const [arcadeData, setArcadeData] = useState<StoredArcadeData>(() =>
    createInitialArcadeData(true)
  );
  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    bestScore: 0,
    level: 1,
    apples: 0,
    comboCount: 0,
    mode: 'classic',
    beatingRecord: false,
  });
  const [runSnapshot, setRunSnapshot] = useState<RunSnapshot | null>(null);
  const [canvasPx, setCanvasPx] = useState<number>(560);

  // Refs for decoupled 60fps simulation loop
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const modeRef = useRef<GameMode>('classic');
  const showHighScoresRef = useRef<boolean>(false);
  const arcadeDataRef = useRef<StoredArcadeData>(arcadeData);
  const engineRef = useRef<EngineState>(createInitialEngineState('classic'));
  const fxRef = useRef(createRenderFxState(false));
  const stepAccumMsRef = useRef<number>(0);
  const hitstopSecRef = useRef<number>(0);
  const deathTimerSecRef = useRef<number>(0);
  const runStartBestRef = useRef<number>(0);
  const touchStartRef = useRef<{x: number; y: number} | null>(null);
  const canvasSizeRef = useRef<number>(560);

  const syncHudFromEngine = useCallback((eng: EngineState, bestScore: number) => {
    setHud((prev) => {
      const beatingRecord = eng.score > 0 && eng.score > runStartBestRef.current;
      if (
        prev.score === eng.score &&
        prev.bestScore === bestScore &&
        prev.level === eng.level &&
        prev.apples === eng.applesEaten &&
        prev.comboCount === eng.comboCount &&
        prev.mode === eng.mode &&
        prev.beatingRecord === beatingRecord
      ) {
        return prev;
      }
      return {
        score: eng.score,
        bestScore,
        level: eng.level,
        apples: eng.applesEaten,
        comboCount: eng.comboCount,
        mode: eng.mode,
        beatingRecord,
      };
    });
  }, []);

  const setPhaseImmediate = useCallback((next: GamePhase) => {
    phaseRef.current = next;
    setPhase(next);
    if (typeof document !== 'undefined') {
      document.body.dataset.state = toBodyDataState(next);
    }
  }, []);

  const startNewRun = useCallback(
    (targetMode?: GameMode) => {
      const activeMode = targetMode ?? modeRef.current;
      modeRef.current = activeMode;
      setMode(activeMode);

      const currentBest = arcadeDataRef.current.bestScore;
      runStartBestRef.current = currentBest;

      const fresh = createInitialEngineState(activeMode);
      engineRef.current = fresh;
      stepAccumMsRef.current = 0;
      hitstopSecRef.current = 0;
      deathTimerSecRef.current = 0;
      resetRenderFx(fxRef.current);

      setRunSnapshot(null);
      setShowHighScores(false);
      showHighScoresRef.current = false;

      if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      setPhaseImmediate('playing');
      syncHudFromEngine(fresh, currentBest);
      retroAudio.playStart();
      canvasRef.current?.focus();
    },
    [setPhaseImmediate, syncHudFromEngine]
  );

  const finalizeRun = useCallback(() => {
    const eng = engineRef.current;
    const prevBest = runStartBestRef.current;
    const {data: updatedData} = recordPersonalBest(
      arcadeDataRef.current,
      eng.score,
      eng.mode
    );
    arcadeDataRef.current = updatedData;
    setArcadeData(updatedData);
    saveArcadeData(updatedData);

    const isNewBest = eng.score > 0 && eng.score > prevBest;
    const snapshot: RunSnapshot = {
      score: eng.score,
      bestScore: updatedData.bestScore,
      isNewBest,
      apples: eng.applesEaten,
      level: eng.level,
      mode: eng.mode,
      crashReason: eng.crashReason,
      won: eng.won,
      qualifiesForBoard: qualifiesForLeaderboard(updatedData, eng.score),
    };

    setRunSnapshot(snapshot);
    syncHudFromEngine(eng, updatedData.bestScore);
    setPhaseImmediate('gameover');
  }, [setPhaseImmediate, syncHudFromEngine]);

  const handleDirectionInput = useCallback((dir: Direction) => {
    if (phaseRef.current !== 'playing') return;
    const prevQueueLen = engineRef.current.directionQueue.length;
    const nextState = queueDirection(engineRef.current, dir);
    if (nextState !== engineRef.current) {
      engineRef.current = nextState;
      if (nextState.directionQueue.length > prevQueueLen) {
        retroAudio.playTurn();
      }
    }
  }, []);

  const handleTogglePause = useCallback(() => {
    if (showHighScoresRef.current) return;
    if (phaseRef.current === 'playing') {
      setPhaseImmediate('paused');
      retroAudio.playPause();
    } else if (phaseRef.current === 'paused') {
      setPhaseImmediate('playing');
      retroAudio.playPause();
      canvasRef.current?.focus();
    }
  }, [setPhaseImmediate]);

  const handleToggleMute = useCallback(() => {
    const nextMuted = retroAudio.toggleMute();
    setMuted(nextMuted);
  }, []);

  const handleSelectMode = useCallback((nextMode: GameMode) => {
    modeRef.current = nextMode;
    setMode(nextMode);
    if (phaseRef.current === 'title') {
      engineRef.current = createInitialEngineState(nextMode);
      stepAccumMsRef.current = 0;
    }
  }, []);

  const handleReturnTitle = useCallback(() => {
    const freshAttract = createInitialEngineState(modeRef.current);
    engineRef.current = freshAttract;
    stepAccumMsRef.current = 0;
    hitstopSecRef.current = 0;
    deathTimerSecRef.current = 0;
    resetRenderFx(fxRef.current);
    setRunSnapshot(null);
    setPhaseImmediate('title');
  }, [setPhaseImmediate]);

  const handleSaveScore = useCallback((initials: string) => {
    const eng = engineRef.current;
    const res = addLeaderboardEntry(arcadeDataRef.current, {
      initials,
      score: eng.score,
      apples: eng.applesEaten,
      level: eng.level,
      mode: eng.mode,
    });
    arcadeDataRef.current = res.data;
    setArcadeData(res.data);
    saveArcadeData(res.data);
    return {saved: true, rank: res.rank};
  }, []);

  const handleClearScores = useCallback(() => {
    const empty = clearArcadeScores();
    arcadeDataRef.current = empty;
    setArcadeData(empty);
    setHud((prev) => ({...prev, bestScore: 0, beatingRecord: false}));
  }, []);

  const handleOpenHighScores = useCallback(() => {
    showHighScoresRef.current = true;
    setShowHighScores(true);
  }, []);

  const handleCloseHighScores = useCallback(() => {
    showHighScoresRef.current = false;
    setShowHighScores(false);
  }, []);

  // Hydrate persisted localStorage data, reduced motion preference, and ?autostart=1
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    fxRef.current.reducedMotion = prefersReduced;
    document.body.dataset.state = 'title';

    const raf = window.requestAnimationFrame(() => {
      const loaded = loadArcadeData();
      arcadeDataRef.current = loaded;
      setArcadeData(loaded);
      setMuted(retroAudio.isMuted());

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        startNewRun();
      } else {
        syncHudFromEngine(engineRef.current, loaded.bestScore);
      }
    });

    return () => window.cancelAnimationFrame(raf);
  }, [startNewRun, syncHudFromEngine]);

  // Keep canvas square and cleanly sized to the available viewport stage
  useEffect(() => {
    const updateSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 768;
      // Reserve vertical room for HUD (and D-pad on mobile) so bezel stays centered and compact
      const reservedH = isMobile ? 256 : 112;
      const reservedW = isMobile ? 32 : 48;
      const raw = Math.floor(Math.min(vw - reservedW, vh - reservedH));
      const clamped = Math.max(260, Math.min(700, raw));
      // Align closely to 20px grid multiple for razor-sharp pixel art
      const aligned = Math.max(260, Math.floor(clamped / 20) * 20);
      canvasSizeRef.current = aligned;
      setCanvasPx(aligned);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (stageRef.current) {
      observer.observe(stageRef.current);
    }
    window.addEventListener('resize', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Global keyboard controls + focus hygiene
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (showHighScoresRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCloseHighScores();
        }
        return;
      }

      if (isTextInput) {
        return;
      }

      const key = e.key;

      // Global mute toggle
      if (key === 'm' || key === 'M') {
        e.preventDefault();
        handleToggleMute();
        return;
      }

      if (phaseRef.current === 'title') {
        if (key === 'Enter' || key === ' ') {
          e.preventDefault();
          startNewRun();
        }
        return;
      }

      if (phaseRef.current === 'gameover') {
        if (key === 'Enter' || key === ' ' || key === 'r' || key === 'R') {
          e.preventDefault();
          startNewRun();
        }
        return;
      }

      if (key === 'p' || key === 'P' || key === 'Escape') {
        e.preventDefault();
        handleTogglePause();
        return;
      }

      if (key === 'r' || key === 'R') {
        e.preventDefault();
        startNewRun();
        return;
      }

      if (phaseRef.current !== 'playing') return;

      switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          handleDirectionInput('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          handleDirectionInput('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          handleDirectionInput('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          handleDirectionInput('RIGHT');
          break;
      }
    };

    const onBlurOrHide = () => {
      touchStartRef.current = null;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onBlurOrHide);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onBlurOrHide);
    };
  }, [
    handleCloseHighScores,
    handleDirectionInput,
    handleToggleMute,
    handleTogglePause,
    startNewRun,
  ]);

  // Dedicated 60fps requestAnimationFrame simulation & Canvas2D render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const rawDtSec = (now - lastTime) / 1000;
      lastTime = now;
      // Clamp dt <= 0.05s to prevent tunneling on tab switches
      const dtSec = Math.min(Math.max(rawDtSec, 0), 0.05);
      const dtMs = dtSec * 1000;

      const fx = fxRef.current;
      const curPhase = phaseRef.current;

      // Update visual FX in real time even during hitstop
      if (curPhase !== 'paused') {
        updateRenderFx(fx, dtSec);
      }

      let interpAlpha = 1;

      if (curPhase === 'title') {
        // Live autonomous attract-mode demo on Title Screen
        stepAccumMsRef.current += dtMs;
        while (stepAccumMsRef.current >= ATTRACT_STEP_MS) {
          stepAccumMsRef.current -= ATTRACT_STEP_MS;
          const aiDir = computeAttractDirection(engineRef.current);
          const queued = queueDirection(engineRef.current, aiDir);
          const {state: next, events} = stepEngine(queued);
          engineRef.current = next;

          for (const ev of events) {
            if (ev.type === 'eat_apple') {
              spawnBurst(fx, ev.pos, 8, ['#F43F5E', '#FDA4AF', '#4ADE80'], 1.4, 3.6);
              fx.chompPulse = 0.85;
            }
          }

          if (!next.alive || next.won || next.snake.length > 26) {
            engineRef.current = createInitialEngineState(modeRef.current);
            stepAccumMsRef.current = 0;
            break;
          }
        }
        interpAlpha = stepAccumMsRef.current / ATTRACT_STEP_MS;
      } else if (curPhase === 'playing') {
        if (hitstopSecRef.current > 0) {
          hitstopSecRef.current = Math.max(0, hitstopSecRef.current - dtSec);
          interpAlpha = 1;
        } else {
          const engBefore = tickTimers(engineRef.current, dtMs);
          engineRef.current = engBefore;

          const stepMs = getStepIntervalMs(engBefore.mode, engBefore.level);
          stepAccumMsRef.current += dtMs;

          while (stepAccumMsRef.current >= stepMs && phaseRef.current === 'playing') {
            stepAccumMsRef.current -= stepMs;
            const {state: next, events} = stepEngine(engineRef.current);
            engineRef.current = next;

            for (const ev of events) {
              if (ev.type === 'eat_apple') {
                spawnBurst(
                  fx,
                  ev.pos,
                  10,
                  ['#F43F5E', '#FDA4AF', '#4ADE80', '#FBBF24'],
                  1.8,
                  4.5
                );
                spawnPopup(
                  fx,
                  ev.pos,
                  ev.combo > 1 ? `+${ev.points} x${ev.combo}` : `+${ev.points}`,
                  ev.combo > 1 ? '#FBBF24' : '#ECF4E8'
                );
                fx.chompPulse = 1;
                fx.trauma = Math.min(1, fx.trauma + 0.16);
                retroAudio.playEat(ev.combo);
              } else if (ev.type === 'eat_bonus') {
                spawnBurst(
                  fx,
                  ev.pos,
                  18,
                  ['#FBBF24', '#FEF08A', '#F59E0B', '#ECF4E8'],
                  2.2,
                  5.6
                );
                spawnPopup(fx, ev.pos, `+${ev.points}`, '#FBBF24');
                fx.chompPulse = 1;
                fx.trauma = Math.min(1, fx.trauma + 0.3);
                fx.flashColor = '#FBBF24';
                fx.flashAlpha = 0.55;
                retroAudio.playBonus();
              } else if (ev.type === 'level_up') {
                fx.flashColor = '#4ADE80';
                fx.flashAlpha = 0.45;
                spawnPopup(
                  fx,
                  next.snake[0],
                  `LVL ${ev.level}`,
                  '#4ADE80'
                );
                retroAudio.playLevelUp();
              } else if (ev.type === 'crash') {
                spawnBurst(
                  fx,
                  ev.pos,
                  24,
                  ['#F43F5E', '#FDA4AF', '#FBBF24', '#ECF4E8'],
                  2.2,
                  6.2
                );
                fx.trauma = 0.85;
                fx.flashColor = '#F43F5E';
                fx.flashAlpha = 0.9;
                hitstopSecRef.current = HITSTOP_CRASH_SEC;
                deathTimerSecRef.current = DEATH_BEAT_SEC;
                retroAudio.playCrash();
                setPhaseImmediate('dying');
                break;
              } else if (ev.type === 'victory') {
                fx.flashColor = '#4ADE80';
                fx.flashAlpha = 0.85;
                retroAudio.playBonus();
                finalizeRun();
                break;
              }
            }

            // Persist personal best live when player passes previous record
            let liveBest = arcadeDataRef.current.bestScore;
            if (next.score > liveBest) {
              const updated = recordPersonalBest(
                arcadeDataRef.current,
                next.score,
                next.mode
              );
              arcadeDataRef.current = updated.data;
              liveBest = updated.data.bestScore;
              setArcadeData(updated.data);
              saveArcadeData(updated.data);
            }

            syncHudFromEngine(next, liveBest);
          }

          const currentStep = getStepIntervalMs(
            engineRef.current.mode,
            engineRef.current.level
          );
          interpAlpha = Math.min(1, stepAccumMsRef.current / currentStep);
        }
      } else if (curPhase === 'dying') {
        if (hitstopSecRef.current > 0) {
          hitstopSecRef.current = Math.max(0, hitstopSecRef.current - dtSec);
        } else {
          deathTimerSecRef.current -= dtSec;
          if (deathTimerSecRef.current <= 0) {
            finalizeRun();
          }
        }
        interpAlpha = 1;
      } else {
        // Paused or Game Over: freeze interpolation cleanly
        const currentStep = getStepIntervalMs(
          engineRef.current.mode,
          engineRef.current.level
        );
        interpAlpha =
          curPhase === 'paused'
            ? Math.min(1, stepAccumMsRef.current / currentStep)
            : 1;
      }

      // Draw crisp HiDPI HTML5 Canvas frame
      const canvas = canvasRef.current;
      if (canvas) {
        const cssSize = canvasSizeRef.current;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const backingSize = Math.round(cssSize * dpr);
        if (canvas.width !== backingSize || canvas.height !== backingSize) {
          canvas.width = backingSize;
          canvas.height = backingSize;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderSnakeCanvas(
            ctx,
            cssSize,
            cssSize,
            engineRef.current,
            fx,
            interpAlpha,
            curPhase === 'title'
          );
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [finalizeRun, setPhaseImmediate, syncHudFromEngine]);

  const cabinetRecord =
    arcadeData.leaderboard.length > 0
      ? Math.max(arcadeData.bestScore, arcadeData.leaderboard[0].score)
      : arcadeData.bestScore;

  return (
    <main
      className="relative h-dvh w-screen overflow-hidden bg-[#080B0A] flex flex-col items-center justify-center p-2.5 sm:p-4 select-none"
      data-testid="snake-arcade"
      data-phase={phase}
      data-score={hud.score}
      data-best={hud.bestScore}
      data-mode={mode}
    >
      <ArcadeBackdrop mode={mode} beatingRecord={hud.beatingRecord} />

      {/* Arcade Cabinet Shell */}
      <div className="relative z-10 w-full max-w-[760px] flex flex-col items-center justify-center gap-2.5 sm:gap-3">
        {/* Top Arcade HUD Strip (visible during gameplay, pause, and game over) */}
        {phase !== 'title' && (
          <div style={{width: `${canvasPx + 16}px`, maxWidth: '100%'}}>
            <GameHud
              hud={hud}
              phase={phase}
              muted={muted}
              onToggleMute={handleToggleMute}
              onTogglePause={handleTogglePause}
              onRestart={() => startNewRun()}
            />
          </div>
        )}

        {/* Central CRT Playfield Stage */}
        <div
          ref={stageRef}
          className="relative shrink-0 w-full flex items-center justify-center"
        >
          {/* Recessed CRT Cabinet Bezel */}
          <div
            className="relative rounded-sm p-1.5 sm:p-2 bg-[#171D1A] border-2 border-[#2C3A33] shadow-[0_18px_50px_rgba(0,0,0,0.75)]"
            style={{
              width: `${canvasPx + 16}px`,
              height: `${canvasPx + 16}px`,
              maxWidth: '100%',
              maxHeight: '100%',
            }}
          >
            <div className="relative w-full h-full overflow-hidden rounded-xs border border-[#070A08] bg-[#0E1511]">
              <canvas
                ref={canvasRef}
                tabIndex={0}
                data-testid="snake-canvas"
                aria-label="Retro arcade snake game canvas"
                onTouchStart={(e) => {
                  const t = e.touches[0];
                  if (t) touchStartRef.current = {x: t.clientX, y: t.clientY};
                }}
                onTouchEnd={(e) => {
                  const start = touchStartRef.current;
                  const t = e.changedTouches[0];
                  touchStartRef.current = null;
                  if (!start || !t) return;
                  const dx = t.clientX - start.x;
                  const dy = t.clientY - start.y;
                  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
                  if (Math.abs(dx) > Math.abs(dy)) {
                    handleDirectionInput(dx > 0 ? 'RIGHT' : 'LEFT');
                  } else {
                    handleDirectionInput(dy > 0 ? 'DOWN' : 'UP');
                  }
                }}
                className="block w-full h-full outline-none touch-none"
              />

              <AnimatePresence>
                {phase === 'title' && (
                  <TitleOverlay
                    mode={mode}
                    bestScore={arcadeData.bestScore}
                    cabinetRecord={cabinetRecord}
                    muted={muted}
                    onSelectMode={handleSelectMode}
                    onStart={() => startNewRun()}
                    onOpenHighScores={handleOpenHighScores}
                    onToggleMute={handleToggleMute}
                  />
                )}

                {phase === 'paused' && (
                  <PauseModal
                    hud={hud}
                    onResume={handleTogglePause}
                    onRestart={() => startNewRun()}
                    onReturnTitle={handleReturnTitle}
                  />
                )}

                {phase === 'gameover' && runSnapshot && (
                  <GameOverModal
                    snapshot={runSnapshot}
                    defaultInitials={arcadeData.lastInitials}
                    onSaveScore={handleSaveScore}
                    onPlayAgain={() => startNewRun()}
                    onOpenHighScores={handleOpenHighScores}
                    onReturnTitle={handleReturnTitle}
                  />
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Mobile D-Pad Controls (hidden on desktop) */}
        {phase !== 'title' && (
          <TouchControls
            onDirection={handleDirectionInput}
            disabled={phase !== 'playing'}
          />
        )}
      </div>

      {/* High Scores Modal */}
      <AnimatePresence>
        {showHighScores && (
          <HighScoresModal
            data={arcadeData}
            onClose={handleCloseHighScores}
            onClearScores={handleClearScores}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
