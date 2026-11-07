// A screen's two native gestures (2026-11-07, direct feedback): pull it down from its top to close it, and pull it right
// from the screen's left edge to go back, as iOS does (the app's web view has no such gesture of its own). Pure maths;
// useScreenGestures binds it to the pointer.

export type ScreenGesture = 'dismiss' | 'back';

/** How close to the left edge a press must start to be a back swipe (the platform's own edge zone). */
export const EDGE_ZONE_PX = 24;
/** How far the finger travels along the gesture's axis before the screen follows it (taps and scrolls stay what they are). */
export const START_PX = 8;
/** Past this share of the screen, a release completes the gesture. */
const COMMIT_FRACTION = 0.3;
/** A release this fast (px/ms, along the gesture) completes it however short the pull, as a flick does. */
const FLICK_SPEED = 0.5;

/** Which gesture a press may become: back from the left edge, dismiss from the screen's grab areas, else none. */
export function gestureAt(offsetFromLeft: number, isInGrabArea: boolean): ScreenGesture | null {
  if (offsetFromLeft <= EDGE_ZONE_PX) return 'back';
  return isInGrabArea ? 'dismiss' : null;
}

/** The finger's travel along the gesture (right for back, down for dismiss), and whether it is now the gesture's. */
export function gestureTravel(gesture: ScreenGesture, dx: number, dy: number): { travel: number; isStarted: boolean } {
  const along = gesture === 'back' ? dx : dy;
  const across = gesture === 'back' ? dy : dx;
  return { travel: Math.max(0, along), isStarted: along > START_PX && along > Math.abs(across) };
}

/** Whether letting go completes the gesture: pulled far enough, or flicked. */
export function shouldComplete(travel: number, size: number, speed: number): boolean {
  return travel > size * COMMIT_FRACTION || (travel > START_PX && speed > FLICK_SPEED);
}
