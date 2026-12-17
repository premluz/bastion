// What the closing stage lands on (paneStageMotion.ts): the pane's shared parts, hidden while the screen travels to them,
// must be revealed exactly as the screen's copy arrives (2026-12-16, direct feedback: the check's green glow jumped as the
// chat card took over).
const PART = 'data-pane-part';

/** Finishes the finite animations still running inside the pane's twins while they are hidden, so each is revealed at
 *  rest: an entrance that replayed under the landing (the check turning in again) read as a jump. Endless ones stay. */
export function settleTwins(twins: readonly Element[]): void {
  twins.forEach((twin) => twin.getAnimations({ subtree: true })
    .filter((animation) => Number.isFinite(Number(animation.effect?.getComputedTiming().endTime)))
    .forEach((animation) => animation.finish()));
}

/** Every part the stage shares with the pane, carried ones included (the check inside the route), takes on its twin's
 *  light as it travels: the screen's wide glow and the card's tighter one are one shadow by the time they meet. */
export function matchShadows(stage: Element, pane: Element, move: KeyframeAnimationOptions): Animation[] {
  const twins = new Map(Array.from(pane.querySelectorAll(`[${PART}]`), (element) => [element.getAttribute(PART), element]));
  return Array.from(stage.querySelectorAll(`[${PART}]`)).flatMap((part) => {
    const twin = twins.get(part.getAttribute(PART));
    if (!twin) return [];
    const [from, to] = [getComputedStyle(part).boxShadow, getComputedStyle(twin).boxShadow];
    return from === to ? [] : [part.animate({ boxShadow: [from, to] }, move)];
  });
}
