export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameMode = 'classic' | 'turbo' | 'wrap';

export type GamePhase = 'title' | 'playing' | 'paused' | 'dying' | 'gameover';

export type BodyDataState = 'title' | 'playing' | 'paused' | 'gameover';

export interface Point {
  x: number;
  y: number;
}

export interface BonusFood {
  pos: Point;
  remainingMs: number;
  maxMs: number;
  points: number;
}

export type CrashReason = 'wall' | 'self' | null;

export type GameEvent =
  | {
      type: 'eat_apple';
      pos: Point;
      points: number;
      combo: number;
    }
  | {
      type: 'eat_bonus';
      pos: Point;
      points: number;
    }
  | {
      type: 'level_up';
      level: number;
    }
  | {
      type: 'crash';
      pos: Point;
      reason: 'wall' | 'self';
    }
  | {
      type: 'victory';
    };

export interface EngineState {
  gridSize: number;
  mode: GameMode;
  snake: Point[];
  prevSnake: Point[];
  direction: Direction;
  directionQueue: Direction[];
  food: Point | null;
  bonusFood: BonusFood | null;
  score: number;
  applesEaten: number;
  level: number;
  comboCount: number;
  comboTimerMs: number;
  comboMaxMs: number;
  alive: boolean;
  won: boolean;
  crashReason: CrashReason;
  tickCount: number;
}

export interface HighScoreEntry {
  id: string;
  initials: string;
  score: number;
  apples: number;
  level: number;
  mode: GameMode;
  createdAt: string;
  isDefault?: boolean;
}

export interface StoredArcadeData {
  bestScore: number;
  bestByMode: Record<GameMode, number>;
  lastInitials: string;
  leaderboard: HighScoreEntry[];
}

export interface RunSnapshot {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  apples: number;
  level: number;
  mode: GameMode;
  crashReason: CrashReason;
  won: boolean;
  qualifiesForBoard: boolean;
}

export interface HudSnapshot {
  score: number;
  bestScore: number;
  level: number;
  apples: number;
  comboCount: number;
  mode: GameMode;
  beatingRecord: boolean;
}
