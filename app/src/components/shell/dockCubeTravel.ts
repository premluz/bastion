import { cssDurationMs } from './cssDuration';

export const CUBE_TRAVEL_ID = 'dock-cube-travel';
let travel: Animation | null = null;
let from = 0;
let to = 0;

export function cubeTravelProgress(): number {
  const progress = travel?.effect?.getComputedTiming().progress ?? 1;
  return from + (to - from) * progress;
}

/** Keep the renderer mounted; only its live wrapper travels between measured slots. */
export function placeDockCube(cube: HTMLElement, slot: HTMLElement, centered: boolean, animate: boolean) {
  const source = cube.getBoundingClientRect();
  const destination = slot.getBoundingClientRect();
  const parent = cube.offsetParent;
  if (!(parent instanceof HTMLElement)) throw new Error('Live cube has no positioning layer');
  const origin = parent.getBoundingClientRect();
  // The layer's own pixels, not the screen's: the home sits scaled while the account sheet is open (AccountExperience), and
  // Settings' safe-area switch places the cube from there.
  const scale = origin.width / parent.offsetWidth || 1;
  from = cubeTravelProgress();
  to = centered ? 1 : 0;
  travel?.cancel();
  // Centre on centre: the slot stands at 0.8 about its middle while a page holds the dock (MonolithNavigation's
  // `.leaves`), so its corner is not where the full-size slot's corner will be, and nothing re-measures when it grows back.
  const centreX = (destination.x + destination.width / 2 - origin.x) / scale;
  const centreY = (destination.y + destination.height / 2 - origin.y) / scale;
  cube.style.setProperty('--dock-cube-x', `${centreX - cube.offsetWidth / 2}px`);
  cube.style.setProperty('--dock-cube-y', `${centreY - cube.offsetHeight / 2}px`);
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { from = to; travel = null; return; }
  travel = cube.animate([
    { translate: `${source.x - destination.x}px ${source.y - destination.y}px` },
    { translate: '0px 0px' },
  ], { id: CUBE_TRAVEL_ID, duration: cssDurationMs('--dock-cube-travel-duration'),
    easing: getComputedStyle(document.documentElement).getPropertyValue('--dock-cube-travel-ease').trim(), fill: 'both' });
  const animation = travel;
  const transition = document.activeViewTransition;
  if (transition === null) return;
  animation.pause();
  void transition.ready.then(() => animation.play(), (error: unknown) => {
    animation.cancel();
    console.error('Live cube transition failed.', error);
  });
}
