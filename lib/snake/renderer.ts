import type {Direction, EngineState, Point} from './types';

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ScorePopup {
  active: boolean;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RenderFxState {
  particles: Particle[];
  particleCursor: number;
  popups: ScorePopup[];
  popupCursor: number;
  trauma: number;
  flashAlpha: number;
  flashColor: string;
  chompPulse: number;
  elapsedSec: number;
  reducedMotion: boolean;
  bgCache: HTMLCanvasElement | null;
  bgCacheKey: string;
  crtCache: HTMLCanvasElement | null;
  crtCacheSize: number;
}

const PARTICLE_POOL_SIZE = 72;
const POPUP_POOL_SIZE = 12;

export function createRenderFxState(reducedMotion = false): RenderFxState {
  const particles: Particle[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    particles.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 0.4,
      color: '#4ADE80',
    });
  }

  const popups: ScorePopup[] = [];
  for (let i = 0; i < POPUP_POOL_SIZE; i++) {
    popups.push({
      active: false,
      x: 0,
      y: 0,
      text: '',
      color: '#ECF4E8',
      life: 0,
      maxLife: 0.75,
    });
  }

  return {
    particles,
    particleCursor: 0,
    popups,
    popupCursor: 0,
    trauma: 0,
    flashAlpha: 0,
    flashColor: '#FFFFFF',
    chompPulse: 0,
    elapsedSec: 0,
    reducedMotion,
    bgCache: null,
    bgCacheKey: '',
    crtCache: null,
    crtCacheSize: 0,
  };
}

export function resetRenderFx(fx: RenderFxState): void {
  for (let i = 0; i < fx.particles.length; i++) {
    fx.particles[i].active = false;
  }
  for (let i = 0; i < fx.popups.length; i++) {
    fx.popups[i].active = false;
  }
  fx.trauma = 0;
  fx.flashAlpha = 0;
  fx.chompPulse = 0;
}

export function spawnBurst(
  fx: RenderFxState,
  gridPos: Point,
  count: number,
  colors: string[],
  speedMin = 1.6,
  speedMax = 4.8
): void {
  if (fx.reducedMotion) return;
  const cx = gridPos.x + 0.5;
  const cy = gridPos.y + 0.5;

  for (let i = 0; i < count; i++) {
    const p = fx.particles[fx.particleCursor];
    fx.particleCursor = (fx.particleCursor + 1) % fx.particles.length;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const speed = speedMin + Math.random() * (speedMax - speedMin);

    p.active = true;
    p.x = cx;
    p.y = cy;
    p.vx = Math.cos(angle) * speed;
    p.vy = Math.sin(angle) * speed;
    p.size = 0.14 + Math.random() * 0.14;
    p.maxLife = 0.28 + Math.random() * 0.26;
    p.life = p.maxLife;
    p.color = colors[i % colors.length];
  }
}

export function spawnPopup(
  fx: RenderFxState,
  gridPos: Point,
  text: string,
  color: string
): void {
  const pop = fx.popups[fx.popupCursor];
  fx.popupCursor = (fx.popupCursor + 1) % fx.popups.length;
  pop.active = true;
  pop.x = gridPos.x + 0.5;
  pop.y = gridPos.y + 0.15;
  pop.text = text;
  pop.color = color;
  pop.maxLife = 0.78;
  pop.life = pop.maxLife;
}

export function updateRenderFx(fx: RenderFxState, dtSec: number): void {
  fx.elapsedSec += dtSec;
  fx.trauma = Math.max(0, fx.trauma - dtSec * 2.4);
  fx.flashAlpha = Math.max(0, fx.flashAlpha - dtSec * 4.2);
  fx.chompPulse = Math.max(0, fx.chompPulse - dtSec * 5.0);

  for (let i = 0; i < fx.particles.length; i++) {
    const p = fx.particles[i];
    if (!p.active) continue;
    p.life -= dtSec;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dtSec;
    p.y += p.vy * dtSec;
    p.vx *= 1 - Math.min(0.95, dtSec * 3.8);
    p.vy *= 1 - Math.min(0.95, dtSec * 3.8);
  }

  for (let i = 0; i < fx.popups.length; i++) {
    const pop = fx.popups[i];
    if (!pop.active) continue;
    pop.life -= dtSec;
    if (pop.life <= 0) {
      pop.active = false;
      continue;
    }
    pop.y -= dtSec * 1.45;
  }
}

function getOrBuildBgCache(
  fx: RenderFxState,
  size: number,
  gridSize: number,
  mode: EngineState['mode']
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${size}:${gridSize}:${mode}`;
  if (fx.bgCache && fx.bgCacheKey === key) return fx.bgCache;

  const off = fx.bgCache ?? document.createElement('canvas');
  off.width = size;
  off.height = size;
  const bctx = off.getContext('2d');
  if (!bctx) return null;

  const cell = size / gridSize;
  bctx.fillStyle = '#0D1410';
  bctx.fillRect(0, 0, size, size);

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if ((x + y) % 2 === 1) {
        bctx.fillStyle = '#121C17';
        bctx.fillRect(x * cell, y * cell, cell, cell);
      }
    }
  }

  // Subtle warm phosphor tube center bloom
  const bloom = bctx.createRadialGradient(
    size * 0.5,
    size * 0.48,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.62
  );
  if (mode === 'turbo') {
    bloom.addColorStop(0, 'rgba(244, 63, 94, 0.055)');
  } else if (mode === 'wrap') {
    bloom.addColorStop(0, 'rgba(251, 191, 36, 0.055)');
  } else {
    bloom.addColorStop(0, 'rgba(74, 222, 128, 0.06)');
  }
  bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
  bctx.fillStyle = bloom;
  bctx.fillRect(0, 0, size, size);

  bctx.fillStyle = 'rgba(134, 239, 172, 0.1)';
  const dotSize = Math.max(1, Math.round(cell * 0.06));
  for (let y = 1; y < gridSize; y++) {
    for (let x = 1; x < gridSize; x++) {
      bctx.fillRect(
        Math.round(x * cell - dotSize / 2),
        Math.round(y * cell - dotSize / 2),
        dotSize,
        dotSize
      );
    }
  }

  // Subtle arcade corner reticle brackets
  const bLen = Math.max(10, Math.round(cell * 0.62));
  const bInset = Math.max(4, Math.round(cell * 0.22));
  bctx.strokeStyle =
    mode === 'wrap'
      ? 'rgba(251, 191, 36, 0.42)'
      : mode === 'turbo'
        ? 'rgba(244, 63, 94, 0.4)'
        : 'rgba(74, 222, 128, 0.34)';
  bctx.lineWidth = Math.max(1.5, cell * 0.07);
  bctx.beginPath();
  // Top-left
  bctx.moveTo(bInset, bInset + bLen);
  bctx.lineTo(bInset, bInset);
  bctx.lineTo(bInset + bLen, bInset);
  // Top-right
  bctx.moveTo(size - bInset - bLen, bInset);
  bctx.lineTo(size - bInset, bInset);
  bctx.lineTo(size - bInset, bInset + bLen);
  // Bottom-left
  bctx.moveTo(bInset, size - bInset - bLen);
  bctx.lineTo(bInset, size - bInset);
  bctx.lineTo(bInset + bLen, size - bInset);
  // Bottom-right
  bctx.moveTo(size - bInset - bLen, size - bInset);
  bctx.lineTo(size - bInset, size - bInset);
  bctx.lineTo(size - bInset, size - bInset - bLen);
  bctx.stroke();

  if (mode === 'wrap') {
    bctx.save();
    bctx.strokeStyle = 'rgba(251, 191, 36, 0.36)';
    bctx.lineWidth = Math.max(2, cell * 0.09);
    bctx.setLineDash([cell * 0.45, cell * 0.35]);
    bctx.strokeRect(1.5, 1.5, size - 3, size - 3);
    bctx.restore();
  } else {
    bctx.strokeStyle =
      mode === 'turbo'
        ? 'rgba(244, 63, 94, 0.35)'
        : 'rgba(74, 222, 128, 0.22)';
    bctx.lineWidth = Math.max(2, cell * 0.08);
    bctx.strokeRect(1, 1, size - 2, size - 2);
  }

  fx.bgCache = off;
  fx.bgCacheKey = key;
  return off;
}

function getOrBuildCrtCache(
  fx: RenderFxState,
  size: number
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (fx.crtCache && fx.crtCacheSize === size) return fx.crtCache;

  const off = fx.crtCache ?? document.createElement('canvas');
  off.width = size;
  off.height = size;
  const cctx = off.getContext('2d');
  if (!cctx) return null;

  cctx.clearRect(0, 0, size, size);
  cctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  for (let y = 0; y < size; y += 3) {
    cctx.fillRect(0, y, size, 1);
  }

  // Subtle curved CRT top-left glass reflection sheen
  const sheen = cctx.createLinearGradient(0, 0, size * 0.45, size * 0.45);
  sheen.addColorStop(0, 'rgba(236, 244, 232, 0.045)');
  sheen.addColorStop(0.5, 'rgba(236, 244, 232, 0.01)');
  sheen.addColorStop(1, 'rgba(236, 244, 232, 0)');
  cctx.fillStyle = sheen;
  cctx.fillRect(0, 0, size, size);

  const grad = cctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.34,
    size * 0.5,
    size * 0.5,
    size * 0.74
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  cctx.fillStyle = grad;
  cctx.fillRect(0, 0, size, size);

  fx.crtCache = off;
  fx.crtCacheSize = size;
  return off;
}

function lerpSegment(
  prev: Point,
  curr: Point,
  alpha: number,
  gridSize: number
): Point {
  const dx = curr.x - prev.x;
  const dy = curr.y - prev.y;
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
    return curr;
  }
  const x = prev.x + dx * alpha;
  const y = prev.y + dy * alpha;
  return {
    x: Math.max(-0.5, Math.min(gridSize - 0.5, x)),
    y: Math.max(-0.5, Math.min(gridSize - 0.5, y)),
  };
}

function drawPixelApple(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  elapsedSec: number,
  reducedMotion: boolean
): void {
  const bob = reducedMotion ? 0 : Math.sin(elapsedSec * 5.2) * (cell * 0.06);
  const cx = (pos.x + 0.5) * cell;
  const cy = (pos.y + 0.5) * cell + bob;
  const r = cell * 0.36;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(
    (pos.x + 0.5) * cell,
    (pos.y + 0.86) * cell,
    cell * 0.28,
    cell * 0.1,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
  ctx.fillRect(
    Math.round(cx - r * 1.3),
    Math.round(cy - r * 1.1),
    Math.round(r * 2.6),
    Math.round(r * 2.4)
  );

  const u = Math.max(2, Math.round(cell * 0.095));
  const px = Math.round(cx);
  const py = Math.round(cy);

  ctx.fillStyle = '#881337';
  ctx.fillRect(px - 3 * u, py - 2 * u, 6 * u, 5 * u);
  ctx.fillRect(px - 2 * u, py + 3 * u, 4 * u, u);

  ctx.fillStyle = '#F43F5E';
  ctx.fillRect(px - 3 * u, py - 2 * u, 6 * u, 4 * u);
  ctx.fillRect(px - 2 * u, py - 3 * u, 2 * u, u);
  ctx.fillRect(px + 0 * u, py - 3 * u, 2 * u, u);
  ctx.fillRect(px - 2 * u, py + 2 * u, 4 * u, u);

  ctx.fillStyle = '#FDA4AF';
  ctx.fillRect(px - 2 * u, py - 2 * u, u, 2 * u);
  ctx.fillRect(px - 1 * u, py - 2 * u, u, u);

  ctx.fillStyle = '#B45309';
  ctx.fillRect(px - Math.floor(u * 0.4), py - 4 * u, u, 2 * u);
  ctx.fillStyle = '#4ADE80';
  ctx.fillRect(px + Math.floor(u * 0.5), py - 4 * u, 2 * u, u);
}

function drawBonusBerry(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  ratio: number,
  cell: number,
  elapsedSec: number,
  reducedMotion: boolean
): void {
  const cx = (pos.x + 0.5) * cell;
  const cy = (pos.y + 0.5) * cell;
  const pulse = reducedMotion ? 1 : 1 + Math.sin(elapsedSec * 10) * 0.08;
  const r = cell * 0.36 * pulse;

  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.beginPath();
  ctx.arc(cx, cy, cell * 0.45, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = ratio < 0.3 ? '#F43F5E' : '#FBBF24';
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    cell * 0.45,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * Math.max(0, ratio)
  );
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#B45309';
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.05);
  ctx.lineTo(r * 1.05, 0);
  ctx.lineTo(0, r * 1.05);
  ctx.lineTo(-r * 1.05, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.82);
  ctx.lineTo(r * 0.82, 0);
  ctx.lineTo(0, r * 0.82);
  ctx.lineTo(-r * 0.82, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FEF08A';
  const s = Math.max(2, Math.round(r * 0.32));
  ctx.fillRect(-s, -s, s, s);
  ctx.restore();
}

function drawSnakeHeadDetails(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cell: number,
  dir: Direction,
  alive: boolean,
  nearFood: boolean,
  elapsedSec: number
): void {
  const u = cell * 0.085;

  if (alive && nearFood && Math.sin(elapsedSec * 18) > -0.2) {
    ctx.fillStyle = '#FB7185';
    const len = cell * 0.24;
    if (dir === 'RIGHT') {
      ctx.fillRect(cx + cell * 0.42, cy - u * 0.5, len, u);
      ctx.fillRect(cx + cell * 0.42 + len, cy - u * 1.5, u, u);
      ctx.fillRect(cx + cell * 0.42 + len, cy + u * 0.5, u, u);
    } else if (dir === 'LEFT') {
      ctx.fillRect(cx - cell * 0.42 - len, cy - u * 0.5, len, u);
      ctx.fillRect(cx - cell * 0.42 - len - u, cy - u * 1.5, u, u);
      ctx.fillRect(cx - cell * 0.42 - len - u, cy + u * 0.5, u, u);
    } else if (dir === 'UP') {
      ctx.fillRect(cx - u * 0.5, cy - cell * 0.42 - len, u, len);
      ctx.fillRect(cx - u * 1.5, cy - cell * 0.42 - len - u, u, u);
      ctx.fillRect(cx + u * 0.5, cy - cell * 0.42 - len - u, u, u);
    } else {
      ctx.fillRect(cx - u * 0.5, cy + cell * 0.42, u, len);
      ctx.fillRect(cx - u * 1.5, cy + cell * 0.42 + len, u, u);
      ctx.fillRect(cx + u * 0.5, cy + cell * 0.42 + len, u, u);
    }
  }

  let eye1x = 0;
  let eye1y = 0;
  let eye2x = 0;
  let eye2y = 0;
  let pupilDx = 0;
  let pupilDy = 0;
  const fwd = cell * 0.14;
  const side = cell * 0.19;

  if (dir === 'RIGHT') {
    eye1x = fwd;
    eye1y = -side;
    eye2x = fwd;
    eye2y = side;
    pupilDx = u * 0.45;
  } else if (dir === 'LEFT') {
    eye1x = -fwd;
    eye1y = -side;
    eye2x = -fwd;
    eye2y = side;
    pupilDx = -u * 0.45;
  } else if (dir === 'UP') {
    eye1x = -side;
    eye1y = -fwd;
    eye2x = side;
    eye2y = -fwd;
    pupilDy = -u * 0.45;
  } else {
    eye1x = -side;
    eye1y = fwd;
    eye2x = side;
    eye2y = fwd;
    pupilDy = u * 0.45;
  }

  const eyeSize = Math.max(4, Math.round(cell * 0.21));
  const halfEye = eyeSize / 2;
  const eyes = [
    {x: cx + eye1x, y: cy + eye1y},
    {x: cx + eye2x, y: cy + eye2y},
  ];

  for (const eye of eyes) {
    if (alive) {
      ctx.fillStyle = '#ECF4E8';
      ctx.fillRect(
        Math.round(eye.x - halfEye),
        Math.round(eye.y - halfEye),
        eyeSize,
        eyeSize
      );
      const pupilSize = Math.max(2, Math.round(eyeSize * 0.52));
      ctx.fillStyle = '#0B0E0D';
      ctx.fillRect(
        Math.round(eye.x - pupilSize / 2 + pupilDx),
        Math.round(eye.y - pupilSize / 2 + pupilDy),
        pupilSize,
        pupilSize
      );
    } else {
      ctx.strokeStyle = '#0B0E0D';
      ctx.lineWidth = Math.max(2, cell * 0.08);
      const r = halfEye * 0.85;
      ctx.beginPath();
      ctx.moveTo(eye.x - r, eye.y - r);
      ctx.lineTo(eye.x + r, eye.y + r);
      ctx.moveTo(eye.x + r, eye.y - r);
      ctx.lineTo(eye.x - r, eye.y + r);
      ctx.stroke();
    }
  }
}

export function renderSnakeCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: EngineState,
  fx: RenderFxState,
  interpAlpha: number,
  isAttractMode: boolean
): void {
  const size = Math.min(width, height);
  const cell = size / state.gridSize;

  ctx.save();

  if (fx.trauma > 0.001 && !fx.reducedMotion) {
    const shakeMag = fx.trauma * fx.trauma * Math.max(5, cell * 0.36);
    const sx = (Math.random() * 2 - 1) * shakeMag;
    const sy = (Math.random() * 2 - 1) * shakeMag;
    ctx.translate(sx, sy);
  }

  // 1. Cached Static Arena Background (Checkerboard + Dot-Matrix + Mode Rail)
  const bgCache = getOrBuildBgCache(fx, size, state.gridSize, state.mode);
  if (bgCache) {
    ctx.drawImage(bgCache, 0, 0, size, size);
  } else {
    ctx.fillStyle = '#0E1511';
    ctx.fillRect(0, 0, size, size);
  }

  // 2. Draw Food & Bonus Berry
  if (state.food) {
    drawPixelApple(ctx, state.food, cell, fx.elapsedSec, fx.reducedMotion);
  }
  if (state.bonusFood) {
    drawBonusBerry(
      ctx,
      state.bonusFood.pos,
      state.bonusFood.remainingMs / state.bonusFood.maxMs,
      cell,
      fx.elapsedSec,
      fx.reducedMotion
    );
  }

  // 3. Draw Interpolated Retro Pixel Snake
  const alpha = state.alive ? Math.max(0, Math.min(1, interpAlpha)) : 1;
  const snakeLen = state.snake.length;
  const renderedPoints: Point[] = [];
  for (let i = 0; i < snakeLen; i++) {
    const curr = state.snake[i];
    const prev = state.prevSnake[i] ?? curr;
    renderedPoints.push(lerpSegment(prev, curr, alpha, state.gridSize));
  }

  for (let i = snakeLen - 1; i >= 0; i--) {
    const pt = renderedPoints[i];
    const cx = (pt.x + 0.5) * cell;
    const cy = (pt.y + 0.5) * cell;
    const isHead = i === 0;
    const isTail = i === snakeLen - 1 && snakeLen > 1;
    const ratio = snakeLen > 1 ? i / (snakeLen - 1) : 0;

    let segRatio = 0.86;
    if (isHead) {
      segRatio = 0.94 + fx.chompPulse * 0.14;
    } else if (isTail) {
      segRatio = 0.66;
    } else {
      segRatio = 0.86 - ratio * 0.1;
    }

    const segSize = cell * segRatio;
    const half = segSize / 2;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(
      Math.round(cx - half + 1),
      Math.round(cy - half + Math.max(2, cell * 0.1)),
      Math.round(segSize),
      Math.round(segSize)
    );

    ctx.fillStyle = !state.alive && isHead ? '#9F1239' : '#14532D';
    ctx.fillRect(
      Math.round(cx - half),
      Math.round(cy - half),
      Math.round(segSize),
      Math.round(segSize)
    );

    const inset = Math.max(1.5, cell * 0.075);
    if (!state.alive && isHead) {
      ctx.fillStyle = '#FB7185';
    } else if (isHead) {
      ctx.fillStyle = '#4ADE80';
    } else if (i % 2 === 0) {
      ctx.fillStyle = '#34D399';
    } else {
      ctx.fillStyle = '#22C55E';
    }
    ctx.fillRect(
      Math.round(cx - half + inset),
      Math.round(cy - half + inset),
      Math.round(segSize - inset * 2),
      Math.round(segSize - inset * 2)
    );

    const bevel = Math.max(2, Math.round(cell * 0.09));
    ctx.fillStyle =
      !state.alive && isHead
        ? 'rgba(255, 228, 230, 0.7)'
        : 'rgba(187, 247, 208, 0.55)';
    ctx.fillRect(
      Math.round(cx - half + inset),
      Math.round(cy - half + inset),
      Math.round(segSize - inset * 2 - bevel),
      bevel
    );

    if (!isHead && !isTail && i % 2 === 1) {
      const dot = Math.max(2, Math.round(cell * 0.14));
      ctx.fillStyle = 'rgba(20, 83, 45, 0.55)';
      ctx.fillRect(
        Math.round(cx - dot / 2),
        Math.round(cy - dot / 2),
        dot,
        dot
      );
    }

    if (isHead) {
      const distToFood = state.food
        ? Math.abs(state.snake[0].x - state.food.x) +
          Math.abs(state.snake[0].y - state.food.y)
        : 99;
      drawSnakeHeadDetails(
        ctx,
        cx,
        cy,
        cell,
        state.direction,
        state.alive,
        distToFood <= 4,
        fx.elapsedSec
      );
    }
  }

  // 4. Pooled Pixel Particles
  for (let i = 0; i < fx.particles.length; i++) {
    const p = fx.particles[i];
    if (!p.active) continue;
    const t = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = p.color;
    const ps = Math.max(2, Math.round(p.size * cell));
    ctx.fillRect(
      Math.round(p.x * cell - ps / 2),
      Math.round(p.y * cell - ps / 2),
      ps,
      ps
    );
  }
  ctx.globalAlpha = 1;

  // 5. Floating Score Popups
  if (!isAttractMode) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fontPx = Math.max(11, Math.round(cell * 0.48));
    ctx.font = `700 ${fontPx}px "Silkscreen", monospace`;
    for (let i = 0; i < fx.popups.length; i++) {
      const pop = fx.popups[i];
      if (!pop.active) continue;
      const t = Math.max(0, pop.life / pop.maxLife);
      ctx.globalAlpha = Math.min(1, t * 1.4);
      const px = Math.round(pop.x * cell);
      const py = Math.round(pop.y * cell);
      ctx.fillStyle = '#090D0B';
      ctx.fillText(pop.text, px + 1.5, py + 1.5);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, px, py);
    }
    ctx.globalAlpha = 1;
  }

  // 6. Combo Timer Strip along bottom inner edge
  if (!isAttractMode && state.comboCount >= 2 && state.comboTimerMs > 0) {
    const ratio = Math.max(0, Math.min(1, state.comboTimerMs / state.comboMaxMs));
    const barH = Math.max(3, Math.round(cell * 0.14));
    ctx.fillStyle = 'rgba(11, 14, 13, 0.72)';
    ctx.fillRect(0, size - barH, size, barH);
    ctx.fillStyle = '#FBBF24';
    ctx.fillRect(0, size - barH, Math.round(size * ratio), barH);
  }

  // 7. Impact / Level-Up Flash
  if (fx.flashAlpha > 0.01 && !fx.reducedMotion) {
    ctx.fillStyle = fx.flashColor;
    ctx.globalAlpha = fx.flashAlpha * 0.35;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // 8. Cached CRT Scanlines & Inner Tube Vignette
  const crtCache = getOrBuildCrtCache(fx, size);
  if (crtCache) {
    ctx.drawImage(crtCache, 0, 0, size, size);
  }
}
