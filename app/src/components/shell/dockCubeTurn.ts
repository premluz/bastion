import { cssDurationMs } from './cssDuration';
import { cubeTravelProgress } from './dockCubeTravel';

const FULL_TURN = Math.PI * 2;

// At rest the cube holds its front pose, chevron square to the camera; it only spins once it has travelled into chat
// (2026-11-16, direct feedback). The spin is shared module state so every canvas reading it stays aligned with the nav cube.
let spin = 0;
let lastNow: number | null = null;

function advanceSpin(now: number, progress: number): number {
  const elapsed = lastNow === null ? 0 : Math.max(0, now - lastNow);
  lastNow = now;
  if (progress <= 0) spin = 0;
  else spin += elapsed / cssDurationMs('--dock-cube-idle-period') * FULL_TURN * progress;
  // Wrapping only once settled in chat (not mid-travel or in the spring's overshoot) keeps every frame continuous.
  if (progress === 1) spin %= FULL_TURN;
  return spin;
}

/** Rotation follows translation's spring progress, including overshoot, without a second easing stage. */
export function dockCubeTurn(now = performance.now()): number {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const progress = cubeTravelProgress();
  const turn = Number(getComputedStyle(document.documentElement).getPropertyValue('--dock-cube-turn').trim()) * FULL_TURN;
  return (advanceSpin(now, progress) - turn) * progress;
}
