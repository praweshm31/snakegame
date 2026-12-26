import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLE_BASE_POINTS,
  BONUS_POINTS,
  COMBO_WINDOW_MS,
  createInitialEngineState,
  getStepIntervalMs,
  queueDirection,
  stepEngine,
  tickTimers,
  computeAttractDirection,
} from './engine';

const fixedRng = () => 0;

test('initial state spawns snake safely facing right with open space ahead', () => {
  let state = createInitialEngineState('classic', fixedRng);
  assert.equal(state.snake.length, 3);
  assert.equal(state.direction, 'RIGHT');
  assert.equal(state.alive, true);
  assert.ok(state.food !== null);

  // Must survive at least 10 ticks without input (no immediate wall crash)
  for (let i = 0; i < 10; i++) {
    const res = stepEngine(state, fixedRng);
    state = res.state;
    assert.equal(state.alive, true);
  }
});

test('direction queue prevents 180-degree self reversal and buffers rapid double turns', () => {
  let state = createInitialEngineState('classic', fixedRng);
  // Trying to reverse LEFT while going RIGHT is ignored
  state = queueDirection(state, 'LEFT');
  assert.deepEqual(state.directionQueue, []);

  // Rapid UP then LEFT buffers both turns for consecutive ticks
  state = queueDirection(state, 'UP');
  state = queueDirection(state, 'LEFT');
  assert.deepEqual(state.directionQueue, ['UP', 'LEFT']);

  // First tick moves UP
  let res = stepEngine(state, fixedRng);
  assert.equal(res.state.direction, 'UP');
  assert.deepEqual(res.state.directionQueue, ['LEFT']);
  assert.equal(res.state.alive, true);

  // Second tick moves LEFT
  res = stepEngine(res.state, fixedRng);
  assert.equal(res.state.direction, 'LEFT');
  assert.deepEqual(res.state.directionQueue, []);
  assert.equal(res.state.alive, true);
});

test('eating apple grows snake, awards combo points, and levels up every 5 apples', () => {
  let state = createInitialEngineState('classic', fixedRng);
  // Place apple directly ahead of head
  state = {
    ...state,
    food: {x: state.snake[0].x + 1, y: state.snake[0].y},
  };

  let res = stepEngine(state, fixedRng);
  state = res.state;
  assert.equal(state.snake.length, 4);
  assert.equal(state.applesEaten, 1);
  assert.equal(state.score, APPLE_BASE_POINTS);
  assert.equal(state.comboCount, 1);
  assert.equal(res.events[0]?.type, 'eat_apple');

  // Eat second apple immediately inside combo window -> 2x points
  state = {
    ...state,
    food: {x: state.snake[0].x + 1, y: state.snake[0].y},
  };
  res = stepEngine(state, fixedRng);
  state = res.state;
  assert.equal(state.comboCount, 2);
  assert.equal(state.score, APPLE_BASE_POINTS + APPLE_BASE_POINTS * 2);

  // Expire combo timer
  state = tickTimers(state, COMBO_WINDOW_MS + 100);
  assert.equal(state.comboCount, 0);
  assert.equal(state.comboTimerMs, 0);

  // Eat 3 more apples to reach 5 total -> Level 2 & Bonus Berry spawns
  for (let i = 0; i < 3; i++) {
    state = {
      ...state,
      food: {x: state.snake[0].x + 1, y: state.snake[0].y},
    };
    res = stepEngine(state, fixedRng);
    state = res.state;
  }
  assert.equal(state.applesEaten, 5);
  assert.equal(state.level, 2);
  assert.ok(state.bonusFood !== null);
  assert.ok(res.events.some((e) => e.type === 'level_up' && e.level === 2));
});

test('eating bonus berry awards bonus points without wall crash', () => {
  let state = createInitialEngineState('classic', fixedRng);
  const bonusPos = {x: state.snake[0].x + 1, y: state.snake[0].y};
  state = {
    ...state,
    food: {x: 0, y: 0},
    bonusFood: {
      pos: bonusPos,
      remainingMs: 5000,
      maxMs: 8500,
      points: BONUS_POINTS,
    },
  };

  const res = stepEngine(state, fixedRng);
  assert.equal(res.state.score, BONUS_POINTS);
  assert.equal(res.state.bonusFood, null);
  assert.equal(res.events[0]?.type, 'eat_bonus');
});

test('wall collision ends game in classic mode, wraps around in wrap mode', () => {
  // Classic wall crash
  let classic = createInitialEngineState('classic', fixedRng);
  classic = {
    ...classic,
    snake: [
      {x: classic.gridSize - 1, y: 5},
      {x: classic.gridSize - 2, y: 5},
      {x: classic.gridSize - 3, y: 5},
    ],
    direction: 'RIGHT',
  };
  const classicRes = stepEngine(classic, fixedRng);
  assert.equal(classicRes.state.alive, false);
  assert.equal(classicRes.state.crashReason, 'wall');
  assert.equal(classicRes.events[0]?.type, 'crash');

  // Wrap mode teleports cleanly to x=0
  let wrap = createInitialEngineState('wrap', fixedRng);
  wrap = {
    ...wrap,
    snake: [
      {x: wrap.gridSize - 1, y: 5},
      {x: wrap.gridSize - 2, y: 5},
      {x: wrap.gridSize - 3, y: 5},
    ],
    direction: 'RIGHT',
  };
  const wrapRes = stepEngine(wrap, fixedRng);
  assert.equal(wrapRes.state.alive, true);
  assert.equal(wrapRes.state.snake[0].x, 0);
  assert.equal(wrapRes.state.snake[0].y, 5);
});

test('self collision ends game while vacating tail remains legal', () => {
  // Moving into vacated tail cell when not growing is legal
  let loopState = createInitialEngineState('classic', fixedRng);
  loopState = {
    ...loopState,
    food: {x: 0, y: 0},
    snake: [
      {x: 5, y: 5},
      {x: 6, y: 5},
      {x: 6, y: 6},
      {x: 5, y: 6},
    ],
    direction: 'DOWN',
  };
  const safeRes = stepEngine(loopState, fixedRng);
  assert.equal(safeRes.state.alive, true);

  // Moving into non-tail body segment crashes
  let crashState = createInitialEngineState('classic', fixedRng);
  crashState = {
    ...crashState,
    food: {x: 0, y: 0},
    snake: [
      {x: 5, y: 5},
      {x: 6, y: 5},
      {x: 6, y: 6},
      {x: 5, y: 6},
      {x: 4, y: 6},
    ],
    direction: 'DOWN',
  };
  const crashRes = stepEngine(crashState, fixedRng);
  assert.equal(crashRes.state.alive, false);
  assert.equal(crashRes.state.crashReason, 'self');
});

test('turbo speed is faster than classic and attract AI avoids immediate walls', () => {
  assert.ok(getStepIntervalMs('turbo', 1) < getStepIntervalMs('classic', 1));
  assert.ok(getStepIntervalMs('classic', 5) < getStepIntervalMs('classic', 1));

  let edgeState = createInitialEngineState('classic', fixedRng);
  edgeState = {
    ...edgeState,
    snake: [
      {x: edgeState.gridSize - 1, y: 10},
      {x: edgeState.gridSize - 2, y: 10},
      {x: edgeState.gridSize - 3, y: 10},
    ],
    direction: 'RIGHT',
  };
  const aiDir = computeAttractDirection(edgeState);
  assert.ok(aiDir === 'UP' || aiDir === 'DOWN');
});
