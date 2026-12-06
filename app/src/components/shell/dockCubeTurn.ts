import { cssDurationMs } from './cssDuration';
import { cubeTurnProgress } from './dockCubeTravel';

const FULL_TURN = Math.PI * 2;

// At rest the cube holds its front pose, chevron square to the camera; it only spins once it has travelled into chat
// (2026-11-16, direct feedback). The spin is shared module state so every canvas reading it stays aligned with the nav cube.
let spin = 0;
let lastNow: number | null = null;
// It also spins in the dock while the banner's mortgage is being worked on, and when that ends it turns back to its front
// pose on the turn's calm clock rather than stopping where it is (2026-12-06, direct feedback). `isWorkSpin` holds while
// that spin owns the angle: from the start of the work until the cube is home again, or until chat has taken it over.
let isWorking = false;
let isWorkSpin = false;
let settle: { from: number; clock: Animation } | null = null;

const rootToken = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** The angle nearest to the front pose, so the way back is the short one. */
function nearestFront(angle: number): number {
  const wrapped = angle % FULL_TURN;
  return wrapped > Math.PI ? wrapped - FULL_TURN : wrapped;
}

/** Its effect has no keyframes and no target: only its eased progress is read, as the turn's clock is (dockCubeTravel). */
function settleClock(): Animation {
  const clock = new Animation(new KeyframeEffect(null, null,
    { duration: cssDurationMs('--dock-cube-turn-duration'), easing: rootToken('--dock-cube-turn-ease'), fill: 'forwards' }));
  clock.play();
  return clock;
}

/** The banner's work has started or ended (useAlertTopUp). */
export function setDockCubeWorking(working: boolean) {
  isWorking = working;
  if (working) { isWorkSpin = true; settle?.clock.cancel(); settle = null; }
}

function settleHome(): number {
  settle ??= { from: nearestFront(spin), clock: settleClock() };
  const eased = settle.clock.effect?.getComputedTiming().progress ?? 1;
  if (settle.clock.playState === 'finished') { settle = null; isWorkSpin = false; return 0; }
  return settle.from * (1 - eased);
}

function advanceSpin(now: number, progress: number): number {
  const elapsed = lastNow === null ? 0 : Math.max(0, now - lastNow);
  lastNow = now;
  // Chat fully open takes the angle over as it stands: the two readings below agree there.
  if (isWorkSpin && !isWorking && progress === 1) isWorkSpin = false;
  if (isWorkSpin && !isWorking && progress <= 0) spin = settleHome();
  else if (progress <= 0 && !isWorkSpin) spin = 0;
  else spin += elapsed / cssDurationMs('--dock-cube-idle-period') * FULL_TURN * (isWorking ? 1 : progress);
  // Wrapping only where a whole turn cannot show (settled in chat, or spinning in the dock) keeps every frame continuous.
  if (progress === 1 || (isWorking && progress <= 0)) spin %= FULL_TURN;
  return spin;
}

/** Rotation follows the turn's own calm clock (dockCubeTravel), not the travel's spring. */
export function dockCubeTurn(now = performance.now()): number {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const progress = cubeTurnProgress();
  const turn = Number(rootToken('--dock-cube-turn')) * FULL_TURN;
  const angle = advanceSpin(now, progress);
  // While the work's spin owns the angle it stands whole in the dock and hands over to chat's quarter turn continuously.
  return isWorkSpin ? angle - turn * progress : (angle - turn) * progress;
}
