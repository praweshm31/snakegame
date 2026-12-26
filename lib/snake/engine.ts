import type {
  Direction,
  EngineState,
  GameEvent,
  GameMode,
  Point,
} from './types';

export const GRID_SIZE = 20;
export const APPLES_PER_LEVEL = 5;
export const COMBO_WINDOW_MS = 4200;
export const MAX_COMBO_MULTIPLIER = 4;
export const BONUS_DURATION_MS = 8500;
export const BONUS_POINTS = 50;
export const APPLE_BASE_POINTS = 10;

export interface ModeConfig {
  id: GameMode;
  label: string;
  shortDesc: string;
  baseStepMs: number;
  minStepMs: number;
  stepDeltaPerLevelMs: number;
  wrapWalls: boolean;
}

export const MODE_CONFIGS: Record<GameMode, ModeConfig> = {
  classic: {
    id: 'classic',
    label: 'Classic',
    shortDesc: 'Solid walls · Balanced pace',
    baseStepMs: 138,
    minStepMs: 62,
    stepDeltaPerLevelMs: 8,
    wrapWalls: false,
  },
  turbo: {
    id: 'turbo',
    label: 'Turbo',
    shortDesc: 'Solid walls · Fast speed',
    baseStepMs: 92,
    minStepMs: 46,
    stepDeltaPerLevelMs: 6,
    wrapWalls: false,
  },
  wrap: {
    id: 'wrap',
    label: 'Wrap',
    shortDesc: 'Edge portals · Endless loop',
    baseStepMs: 130,
    minStepMs: 60,
    stepDeltaPerLevelMs: 8,
    wrapWalls: true,
  },
};

const DIR_DELTAS: Record<Direction, Point> = {
  UP: {x: 0, y: -1},
  DOWN: {x: 0, y: 1},
  LEFT: {x: -1, y: 0},
  RIGHT: {x: 1, y: 0},
};

export function isOppositeDirection(a: Direction, b: Direction): boolean {
  return (
    (a === 'UP' && b === 'DOWN') ||
    (a === 'DOWN' && b === 'UP') ||
    (a === 'LEFT' && b === 'RIGHT') ||
    (a === 'RIGHT' && b === 'LEFT')
  );
}

export function pointsEqual(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

export function getStepIntervalMs(mode: GameMode, level: number): number {
  const cfg = MODE_CONFIGS[mode];
  const clampedLevel = Math.max(1, level);
  const raw = cfg.baseStepMs - (clampedLevel - 1) * cfg.stepDeltaPerLevelMs;
  return Math.max(cfg.minStepMs, raw);
}

export function spawnFreeCell(
  gridSize: number,
  occupied: Point[],
  rng: () => number = Math.random
): Point | null {
  const blocked = new Set<string>();
  for (const pt of occupied) {
    blocked.add(`${pt.x},${pt.y}`);
  }
  const free: Point[] = [];
  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if (!blocked.has(`${x},${y}`)) {
        free.push({x, y});
      }
    }
  }
  if (free.length === 0) return null;
  const idx = Math.floor(rng() * free.length) % free.length;
  return free[idx];
}

export function createInitialEngineState(
  mode: GameMode = 'classic',
  rng: () => number = Math.random,
  gridSize: number = GRID_SIZE
): EngineState {
  const startY = Math.floor(gridSize / 2);
  const startX = 4;
  const snake: Point[] = [
    {x: startX, y: startY},
    {x: startX - 1, y: startY},
    {x: startX - 2, y: startY},
  ];
  const prevSnake = snake.map((p) => ({...p}));
  // Place opening apple clearly ahead in the starting lane for an instant arcade hook
  const openingApple: Point = {
    x: Math.min(gridSize - 3, startX + 7),
    y: startY,
  };
  const food =
    openingApple.x > startX ? openingApple : spawnFreeCell(gridSize, snake, rng);

  return {
    gridSize,
    mode,
    snake,
    prevSnake,
    direction: 'RIGHT',
    directionQueue: [],
    food,
    bonusFood: null,
    score: 0,
    applesEaten: 0,
    level: 1,
    comboCount: 0,
    comboTimerMs: 0,
    comboMaxMs: COMBO_WINDOW_MS,
    alive: true,
    won: false,
    crashReason: null,
    tickCount: 0,
  };
}

export function queueDirection(state: EngineState, nextDir: Direction): EngineState {
  if (!state.alive || state.won) return state;

  const queue = state.directionQueue;
  if (queue.length >= 2) return state;

  const referenceDir = queue.length > 0 ? queue[queue.length - 1] : state.direction;
  if (nextDir === referenceDir || isOppositeDirection(referenceDir, nextDir)) {
    return state;
  }

  return {
    ...state,
    directionQueue: [...queue, nextDir],
  };
}

export function tickTimers(state: EngineState, dtMs: number): EngineState {
  if (!state.alive || state.won || dtMs <= 0) return state;

  let comboTimerMs = state.comboTimerMs;
  let comboCount = state.comboCount;
  let bonusFood = state.bonusFood;
  let changed = false;

  if (comboTimerMs > 0) {
    comboTimerMs = Math.max(0, comboTimerMs - dtMs);
    if (comboTimerMs === 0) {
      comboCount = 0;
    }
    changed = true;
  }

  if (bonusFood) {
    const remainingMs = bonusFood.remainingMs - dtMs;
    if (remainingMs <= 0) {
      bonusFood = null;
    } else {
      bonusFood = {
        ...bonusFood,
        remainingMs,
      };
    }
    changed = true;
  }

  if (!changed) return state;
  return {
    ...state,
    comboTimerMs,
    comboCount,
    bonusFood,
  };
}

export function stepEngine(
  state: EngineState,
  rng: () => number = Math.random
): {state: EngineState; events: GameEvent[]} {
  if (!state.alive || state.won) {
    return {state, events: []};
  }

  const events: GameEvent[] = [];
  const cfg = MODE_CONFIGS[state.mode];

  let nextDirection = state.direction;
  let nextQueue = state.directionQueue;
  if (nextQueue.length > 0) {
    nextDirection = nextQueue[0];
    nextQueue = nextQueue.slice(1);
  }

  const delta = DIR_DELTAS[nextDirection];
  const head = state.snake[0];
  let nextX = head.x + delta.x;
  let nextY = head.y + delta.y;

  // Wall collision or wrap-around
  if (nextX < 0 || nextX >= state.gridSize || nextY < 0 || nextY >= state.gridSize) {
    if (cfg.wrapWalls) {
      nextX = (nextX + state.gridSize) % state.gridSize;
      nextY = (nextY + state.gridSize) % state.gridSize;
    } else {
      const deadState: EngineState = {
        ...state,
        direction: nextDirection,
        directionQueue: [],
        alive: false,
        crashReason: 'wall',
      };
      events.push({type: 'crash', pos: head, reason: 'wall'});
      return {state: deadState, events};
    }
  }

  const nextHead: Point = {x: nextX, y: nextY};
  const eatsApple = state.food !== null && pointsEqual(nextHead, state.food);
  const eatsBonus =
    state.bonusFood !== null && pointsEqual(nextHead, state.bonusFood.pos);
  const willGrow = eatsApple;

  // Check self-collision (tail vacates its cell unless the snake grows this tick)
  const checkLength = willGrow ? state.snake.length : state.snake.length - 1;
  for (let i = 0; i < checkLength; i++) {
    if (pointsEqual(nextHead, state.snake[i])) {
      const deadState: EngineState = {
        ...state,
        direction: nextDirection,
        directionQueue: [],
        alive: false,
        crashReason: 'self',
      };
      events.push({type: 'crash', pos: nextHead, reason: 'self'});
      return {state: deadState, events};
    }
  }

  const prevSnake = state.snake.map((p) => ({...p}));
  const nextSnake = [nextHead, ...state.snake];
  if (!willGrow) {
    nextSnake.pop();
  }

  let score = state.score;
  let applesEaten = state.applesEaten;
  let level = state.level;
  let comboCount = state.comboCount;
  let comboTimerMs = state.comboTimerMs;
  let food = state.food;
  let bonusFood = state.bonusFood;
  let won = false;

  if (eatsBonus && bonusFood) {
    score += bonusFood.points;
    events.push({
      type: 'eat_bonus',
      pos: nextHead,
      points: bonusFood.points,
    });
    bonusFood = null;
  }

  if (eatsApple) {
    applesEaten += 1;
    comboCount =
      state.comboTimerMs > 0
        ? Math.min(MAX_COMBO_MULTIPLIER, state.comboCount + 1)
        : 1;
    comboTimerMs = COMBO_WINDOW_MS;
    const points = APPLE_BASE_POINTS * comboCount;
    score += points;
    events.push({
      type: 'eat_apple',
      pos: nextHead,
      points,
      combo: comboCount,
    });

    const newLevel = Math.floor(applesEaten / APPLES_PER_LEVEL) + 1;
    if (newLevel > level) {
      level = newLevel;
      events.push({type: 'level_up', level});
    }

    const occupiedForFood = bonusFood ? [...nextSnake, bonusFood.pos] : nextSnake;
    food = spawnFreeCell(state.gridSize, occupiedForFood, rng);

    if (food === null) {
      won = true;
      events.push({type: 'victory'});
    } else if (applesEaten % APPLES_PER_LEVEL === 0 && bonusFood === null) {
      const bonusCell = spawnFreeCell(
        state.gridSize,
        [...nextSnake, food],
        rng
      );
      if (bonusCell) {
        bonusFood = {
          pos: bonusCell,
          remainingMs: BONUS_DURATION_MS,
          maxMs: BONUS_DURATION_MS,
          points: BONUS_POINTS,
        };
      }
    }
  }

  const nextState: EngineState = {
    ...state,
    snake: nextSnake,
    prevSnake,
    direction: nextDirection,
    directionQueue: nextQueue,
    food,
    bonusFood,
    score,
    applesEaten,
    level,
    comboCount,
    comboTimerMs,
    won,
    tickCount: state.tickCount + 1,
  };

  return {state: nextState, events};
}

/**
 * Lightweight autonomous direction selector for Title Screen attract mode.
 * Picks a safe direction minimizing distance to food while avoiding dead ends.
 */
export function computeAttractDirection(state: EngineState): Direction {
  const target = state.bonusFood?.pos ?? state.food;
  const head = state.snake[0];
  const cfg = MODE_CONFIGS[state.mode];
  const candidates: Direction[] = ['UP', 'RIGHT', 'DOWN', 'LEFT'].filter(
    (d) => !isOppositeDirection(state.direction, d as Direction)
  ) as Direction[];

  const occupied = new Set<string>();
  for (let i = 0; i < state.snake.length - 1; i++) {
    occupied.add(`${state.snake[i].x},${state.snake[i].y}`);
  }

  let bestDir = state.direction;
  let bestScore = -Infinity;

  for (const dir of candidates) {
    const delta = DIR_DELTAS[dir];
    let nx = head.x + delta.x;
    let ny = head.y + delta.y;

    if (nx < 0 || nx >= state.gridSize || ny < 0 || ny >= state.gridSize) {
      if (cfg.wrapWalls) {
        nx = (nx + state.gridSize) % state.gridSize;
        ny = (ny + state.gridSize) % state.gridSize;
      } else {
        continue;
      }
    }

    if (occupied.has(`${nx},${ny}`)) continue;

    // Count free immediate neighbors for basic space safety
    let exits = 0;
    for (const checkDir of ['UP', 'DOWN', 'LEFT', 'RIGHT'] as Direction[]) {
      const cd = DIR_DELTAS[checkDir];
      let cx = nx + cd.x;
      let cy = ny + cd.y;
      if (cx < 0 || cx >= state.gridSize || cy < 0 || cy >= state.gridSize) {
        if (!cfg.wrapWalls) continue;
        cx = (cx + state.gridSize) % state.gridSize;
        cy = (cy + state.gridSize) % state.gridSize;
      }
      if (!occupied.has(`${cx},${cy}`)) exits += 1;
    }

    let distScore = 0;
    if (target) {
      const dist = Math.abs(target.x - nx) + Math.abs(target.y - ny);
      distScore = -dist * 2;
    }
    const continuityBonus = dir === state.direction ? 0.4 : 0;
    const score = exits * 6 + distScore + continuityBonus;

    if (score > bestScore) {
      bestScore = score;
      bestDir = dir;
    }
  }

  return bestDir;
}
