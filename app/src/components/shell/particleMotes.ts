/** A field of motes: a current to the right ('stream') or a turn about the centre ('swirl'). */
export interface MoteField {
  mode: 'stream' | 'swirl';
  /** px a second. */
  speed: number;
  /** How far the flow bends a mote off its heading, 0 to 1. */
  turbulence: number;
  /** Size of the bends, in px. */
  eddy: number;
  /** Motes per 100 × 100 px. */
  density: number;
  /** Largest radius, in px. */
  size: number;
  /** Longest life, in seconds. */
  life: number;
}

interface Mote { x: number; y: number; vx: number; vy: number; age: number; span: number; radius: number; seed: number }

const DENSITY_AREA = 100 * 100;
const MAX_PIXEL_RATIO = 2;
/** A frame after a pause never advances the motes by more than this, so nothing leaps. */
const MAX_STEP_S = 0.05;
/** How fast a mote takes up the field's direction, per second. */
const STEER_RATE = 2.4;
const SHORTEST_LIFE = 0.5;
const SMALLEST = 0.4;
const TWINKLE = 0.8;
const TWINKLE_RATE = 0.6;
const OPACITY = 0.9;
const TURN = Math.PI * 2;

function born(field: MoteField, width: number, height: number, settled: boolean): Mote {
  const span = field.life * (SHORTEST_LIFE + (1 - SHORTEST_LIFE) * Math.random());
  return { x: Math.random() * width, y: Math.random() * height, vx: 0, vy: 0, span, age: settled ? Math.random() * span : 0,
    radius: field.size * (SMALLEST + (1 - SMALLEST) * Math.random()), seed: Math.random() };
}

/** One mote, one frame: steer to the field's heading bent by the flow, move, come back in on the far side. */
function advance(mote: Mote, field: MoteField, width: number, height: number, time: number, dt: number) {
  const fromX = mote.x - width / 2;
  const fromY = mote.y - height / 2;
  const distance = Math.hypot(fromX, fromY) || 1;
  const wantX = field.mode === 'swirl' ? (-fromY / distance) * field.speed : field.speed;
  const wantY = field.mode === 'swirl' ? (fromX / distance) * field.speed : 0;
  const scale = TURN / field.eddy;
  const bend = Math.sin(mote.x * scale + time) * Math.cos(mote.y * scale - time * 0.7) * Math.PI * field.turbulence;
  const steer = Math.min(1, STEER_RATE * dt);
  mote.vx += (wantX * Math.cos(bend) - wantY * Math.sin(bend) - mote.vx) * steer;
  mote.vy += (wantX * Math.sin(bend) + wantY * Math.cos(bend) - mote.vy) * steer;
  mote.x = (mote.x + mote.vx * dt + width) % width;
  mote.y = (mote.y + mote.vy * dt + height) % height;
  mote.age += dt;
}

// Dots of light in a flow, after Premlab's particle-flow, cut down to what the slide confirmation uses. Drawn in the
// canvas's own CSS `color`, read as it starts. Returns its stop.
export function mountMotes(canvas: HTMLCanvasElement, field: MoteField): () => void {
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('particleMotes: no 2D canvas context');
  const ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  const width = Math.max(1, canvas.clientWidth);
  const height = Math.max(1, canvas.clientHeight);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const colour = getComputedStyle(canvas).color;
  const count = Math.round((width * height * field.density) / DENSITY_AREA);
  const motes = Array.from({ length: count }, () => born(field, width, height, true));
  let previous: number | null = null;
  let frame = 0;
  const draw = (now: number) => {
    const time = now / 1000;
    const dt = previous === null ? 0 : Math.min(MAX_STEP_S, time - previous);
    previous = time;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.fillStyle = colour;
    motes.forEach((mote, index) => {
      advance(mote, field, width, height, time, dt);
      const live = mote.age < mote.span ? mote : (motes[index] = born(field, width, height, false));
      const twinkle = 1 - TWINKLE * (0.5 + 0.5 * Math.sin((time * TWINKLE_RATE + live.seed) * TURN));
      context.globalAlpha = OPACITY * Math.sin((Math.PI * live.age) / live.span) * twinkle;
      context.beginPath();
      context.arc(live.x, live.y, live.radius, 0, TURN);
      context.fill();
    });
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
