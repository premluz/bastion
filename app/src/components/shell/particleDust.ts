// The dust of ParticleDissolve, ported from Premlab's particle engine (studio-ui/packages/premlab: particles/pool, field,
// draw and particle-dissolve/emit) on 2026-12-06, direct request: "adopt particles… the banner dissolves". Flat arrays,
// nothing allocated per frame; a dead particle is replaced by the last one.

export interface DustSettings {
  /** Particles per 1000 px² swept. */
  density: number;
  /** Largest particle, px. */
  size: number;
  /** Seconds a particle lives. */
  life: number;
  /** Where the dust goes, degrees: 0 right, -90 up. */
  angle: number;
  /** Px per second at release. */
  speed: number;
  /** 0 sends every particle along `angle`, 1 in every direction. */
  spread: number;
  /** How much eddies turn the dust, 0–1. */
  turbulence: number;
  opacity: number;
}

export interface Box { width: number; height: number }

export interface Pool {
  capacity: number;
  count: number;
  x: Float32Array; y: Float32Array; vx: Float32Array; vy: Float32Array;
  age: Float32Array; span: Float32Array; size: Float32Array; seed: Float32Array; tint: Uint8Array;
}

/** Never more than this many at once, however wide the element. */
export const MAX_PARTICLES = 3000;
const DENSITY_AREA = 1000;
const PERCENT = 100;
const TO_RADIANS = Math.PI / 180;
/** A particle keeps between this share and all of `life`, `speed` and `size`, so the dust is uneven. */
const LEAST = 0.45;
/** Turbulence at 1 turns a particle with this many times its speed per second; eddies are this many px wide. */
const TURN_FORCE = 3;
const EDDY = 90;
/** Air resistance per second: the dust slows as it leaves. */
const DRAG = 0.9;
const WAVES = [{ x: 1, y: 0.3, time: 0.11 }, { x: -0.4, y: 1, time: 0.07 }, { x: 0.7, y: -0.8, time: 0.05 }];
const FULL_TURN = Math.PI * 2;
/** The share of a particle's life spent fading in, and how late its fade out starts (above 1: late). */
const FADE_IN = 0.12;
const FADE_OUT_POWER = 1.5;
/** Opacity is drawn in this many steps, so a frame is a few fills per colour however many particles there are. */
const ALPHA_STEPS = 6;

export function createPool(capacity: number): Pool {
  const floats = () => new Float32Array(capacity);
  return { capacity, count: 0, x: floats(), y: floats(), vx: floats(), vy: floats(), age: floats(), span: floats(), size: floats(),
    seed: floats(), tint: new Uint8Array(capacity) };
}

/** The front's travel in px, sweeping from the left: the element's width plus the soft band that trails it. */
const travelOf = (box: Box, soft: number) => box.width * (1 + soft / PERCENT);

/** How many particles the front owes for moving by `moved` (a share of its travel). */
export function owedFor(box: Box, soft: number, density: number, moved: number): number {
  return (Math.abs(moved) * travelOf(box, soft) * box.height * density) / DENSITY_AREA;
}

/** Releases `count` particles from the soft band behind the front (0 nothing gone, 1 all gone), offset by `room`. */
export function emit(pool: Pool, settings: DustSettings, box: Box, soft: number, room: number, front: number, count: number, tints: number): void {
  const band = (box.width * soft) / PERCENT;
  for (let made = 0; made < count && pool.count < pool.capacity; made += 1) {
    const index = pool.count;
    const angle = settings.angle * TO_RADIANS + (Math.random() - 0.5) * FULL_TURN * settings.spread;
    const speed = settings.speed * (LEAST + (1 - LEAST) * Math.random());
    pool.x[index] = front * (box.width + band) - band * Math.random() + room;
    pool.y[index] = Math.random() * box.height + room;
    pool.vx[index] = Math.cos(angle) * speed;
    pool.vy[index] = Math.sin(angle) * speed;
    pool.age[index] = 0;
    pool.span[index] = settings.life * (LEAST + (1 - LEAST) * Math.random());
    pool.size[index] = settings.size * (LEAST + (1 - LEAST) * Math.random());
    pool.seed[index] = Math.random();
    pool.tint[index] = Math.floor(Math.random() * tints);
    pool.count += 1;
  }
}

function flowAngle(x: number, y: number, time: number): number {
  const scale = FULL_TURN / EDDY;
  let sum = 0;
  for (const wave of WAVES) sum += Math.sin((x * wave.x + y * wave.y) * scale + time * wave.time * FULL_TURN);
  return (sum / WAVES.length) * Math.PI;
}

function moveInto(pool: Pool, from: number, to: number) {
  for (const column of [pool.x, pool.y, pool.vx, pool.vy, pool.age, pool.span, pool.size, pool.seed, pool.tint]) column[to] = column[from] ?? 0;
}

/** Ages, turns and moves every particle by `dt` seconds; removes those past their span. */
export function step(pool: Pool, settings: DustSettings, time: number, dt: number): void {
  const push = settings.turbulence * settings.speed * TURN_FORCE;
  const slow = Math.max(0, 1 - DRAG * dt);
  let index = 0;
  while (index < pool.count) {
    const age = (pool.age[index] ?? 0) + dt;
    if (age >= (pool.span[index] ?? 0)) {
      pool.count -= 1;
      if (index < pool.count) moveInto(pool, pool.count, index);
      continue;
    }
    pool.age[index] = age;
    const x = pool.x[index] ?? 0;
    const y = pool.y[index] ?? 0;
    const bend = flowAngle(x, y, time) + (pool.seed[index] ?? 0) * Math.PI;
    const vx = ((pool.vx[index] ?? 0) + Math.cos(bend) * push * dt) * slow;
    const vy = ((pool.vy[index] ?? 0) + Math.sin(bend) * push * dt) * slow;
    pool.vx[index] = vx;
    pool.vy[index] = vy;
    pool.x[index] = x + vx * dt;
    pool.y[index] = y + vy * dt;
    index += 1;
  }
}

/** Quickly in, slowly out, through a particle's life (0 at birth, 1 at death). */
function fade(life: number): number {
  if (life < FADE_IN) return life / FADE_IN;
  return Math.max(0, 1 - ((life - FADE_IN) / (1 - FADE_IN)) ** FADE_OUT_POWER);
}

/** Clears the canvas and draws every particle as a square speck, one fill per colour and opacity step. */
export function drawPool(context: CanvasRenderingContext2D, pool: Pool, colours: readonly string[], opacity: number, ratio: number): void {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  colours.forEach((colour, tint) => {
    context.fillStyle = colour;
    for (let level = 1; level <= ALPHA_STEPS; level += 1) {
      let any = false;
      context.beginPath();
      for (let index = 0; index < pool.count; index += 1) {
        if (pool.tint[index] !== tint) continue;
        if (Math.round(fade((pool.age[index] ?? 0) / (pool.span[index] ?? 1)) * ALPHA_STEPS) !== level) continue;
        const size = (pool.size[index] ?? 1) * ratio;
        context.rect((pool.x[index] ?? 0) * ratio - size / 2, (pool.y[index] ?? 0) * ratio - size / 2, size, size);
        any = true;
      }
      if (!any) continue;
      context.globalAlpha = (opacity * level) / ALPHA_STEPS;
      context.fill();
    }
  });
  context.globalAlpha = 1;
}
