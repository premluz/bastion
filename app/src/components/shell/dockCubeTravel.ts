import { cssDurationMs } from './cssDuration';

export const CUBE_TRAVEL_ID = 'dock-cube-travel';
export const CUBE_TURN_ID = 'dock-cube-turn';
let travel: Animation | null = null;
/** The turn keeps its own clock, longer and without the travel's spring (2026-12-06, direct feedback: entering the
 *  composer the cube spun "a few times, and fast"; it should turn once, calmer). Its effect has no keyframes: only its
 *  progress is read, and it sits on the cube so it can be found and driven as the travel is. */
let turn: Animation | null = null;
let from = 0;
let to = 0;
/** Counts the turn's moves, so a reader can tell a new one has begun and take its own angle from there. */
let move = 0;

export function cubeTurnProgress(): number {
  const progress = turn?.effect?.getComputedTiming().progress ?? 1;
  return from + (to - from) * progress;
}

/** Which move the turn is on and where it is heading: into chat (centred) or home to the dock. */
export function cubeTurnHeading(): { move: number; centered: boolean } {
  return { move, centered: to === 1 };
}

const rootToken = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function startTurn(cube: HTMLElement, target: number): Animation {
  from = cubeTurnProgress();
  to = target;
  move += 1;
  turn?.cancel();
  turn = new Animation(new KeyframeEffect(cube, null,
    { duration: cssDurationMs('--dock-cube-turn-duration'), easing: rootToken('--dock-cube-turn-ease'), fill: 'both' }));
  turn.id = CUBE_TURN_ID;
  turn.play();
  return turn;
}

/** Held until an active view transition has captured the page, so the moves play over it rather than under it. */
function holdForTransition(moves: Animation[]) {
  const transition = document.activeViewTransition;
  if (transition === null) return;
  moves.forEach((move) => move.pause());
  void transition.ready.then(() => moves.forEach((move) => move.play()), (error: unknown) => {
    moves.forEach((move) => move.cancel());
    console.error('Live cube transition failed.', error);
  });
}

/** Keep the renderer mounted; only its live wrapper travels between measured slots. */
export function placeDockCube(cube: HTMLElement, slot: HTMLElement, centered: boolean, animate: boolean) {
  const source = cube.getBoundingClientRect();
  const destination = slot.getBoundingClientRect();
  const parent = cube.offsetParent;
  if (!(parent instanceof HTMLElement)) {
    // Under a hidden ancestor (e.g. Storybook's #storybook-root[hidden] during mount/switch),
    // offsetParent is null even though .layer is positioned; ResizeObserver places the cube once shown.
    const layer = cube.parentElement;
    if (layer instanceof HTMLElement && getComputedStyle(layer).position !== 'static') return;
    throw new Error('Live cube has no positioning layer');
  }
  const origin = parent.getBoundingClientRect();
  // The layer's own pixels, not the screen's: the home sits scaled while the account sheet is open (AccountExperience), and
  // Settings' safe-area switch places the cube from there.
  const scale = origin.width / parent.offsetWidth || 1;
  const target = centered ? 1 : 0;
  travel?.cancel();
  // Centre on centre: the slot stands at 0.8 about its middle while a page holds the dock (MonolithNavigation's
  // `.leaves`), so its corner is not where the full-size slot's corner will be, and nothing re-measures when it grows back.
  const centreX = (destination.x + destination.width / 2 - origin.x) / scale;
  const centreY = (destination.y + destination.height / 2 - origin.y) / scale;
  cube.style.setProperty('--dock-cube-x', `${centreX - cube.offsetWidth / 2}px`);
  cube.style.setProperty('--dock-cube-y', `${centreY - cube.offsetHeight / 2}px`);
  const isReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!animate || isReduced) {
    travel = null;
    // Re-placed in the same slot (a resize settling after the travel) the turn, which outlasts the travel, carries on.
    if (isReduced || to !== target) { turn?.cancel(); turn = null; from = target; to = target; move += 1; }
    return;
  }
  travel = cube.animate([
    { translate: `${source.x - destination.x}px ${source.y - destination.y}px` },
    { translate: '0px 0px' },
  ], { id: CUBE_TRAVEL_ID, duration: cssDurationMs('--dock-cube-travel-duration'),
    easing: rootToken('--dock-cube-travel-ease'), fill: 'both' });
  holdForTransition([travel, startTurn(cube, target)]);
}
