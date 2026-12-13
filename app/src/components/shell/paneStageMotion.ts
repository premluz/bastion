// How a pane in the thread becomes a full screen and comes back (PaneStage, 2026-12-03): the screen's surface opens out
// of the pane's own box and closes back onto it, and whatever both show (elements carrying the same data-pane-part)
// travels between its two places, so the eye follows one object rather than a cut. Everything in a move starts and ends
// together (2026-12-03, direct feedback: one thing after another "feels off, not liquid"): closing, the screen's surface
// thins away as the pane comes forward under it, its words landing as the pane does, and the dock rises back.
// Measured first, then played. Timings are the stage's own tokens (PaneStage.module.css).
const PART = 'data-pane-part';
const TWIN = 'data-pane-twin';
/** `box` on a part: it is a shape, not words, so it lands at its twin's size by their boxes, not their type. */
const FIT = 'data-pane-fit';
/** What stands under the screen's foot (the composer) and steps down out of its way; the cube stays (DockCube.module.css). */
const LOWERS = '[data-pane-stage-lowers]';
const OPEN_CLIP = 'inset(0px 0px 0px 0px round 0px)';
/** How far down a pane to look for the element that paints its surface. */
const SURFACE_DEPTH = 4;
/** Type-size ratios closer to 1 than this are the same size: no scaling, so text stays crisp. */
const SAME_SIZE = 0.02;
/** Frames the thread is given to lay out and re-pin its scroll (its observers) before the pane is measured. */
const SETTLE_FRAMES = 2;
const fontSize = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize);
const nextFrame = () => new Promise<void>((resolve) => { requestAnimationFrame(() => resolve()); });

const isPainted = (color: string) => color !== 'transparent' && !/[,/]\s*0\)$/.test(color);
const isReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const settled = (animations: Animation[]) => Promise.allSettled(animations.map((animation) => animation.finished));

function token(stage: Element, name: string): string {
  const value = getComputedStyle(stage).getPropertyValue(name).trim();
  if (!value) throw new Error(`Pane stage is missing its ${name} token`);
  return value;
}
/** A keyframe offset token: a fraction of the move, from 0 up to (not including) 1. */
const fraction = (stage: Element, name: string) => {
  const value = Number.parseFloat(token(stage, name));
  if (!(value >= 0 && value < 1)) throw new Error(`Pane stage token ${name} is not a fraction of a move`);
  return value;
};
const milliseconds = (stage: Element, name: string) => {
  const value = Number.parseFloat(token(stage, name));
  if (!Number.isFinite(value)) throw new Error(`Pane stage token ${name} is not a duration`);
  return value;
};

/** The element that draws the pane's surface: the first one down its leading edge with a fill or a corner (a card may
 *  be all edge, its fill left to the theme). */
function surfaceOf(pane: Element): Element {
  let element: Element | null = pane;
  for (let depth = 0; element && depth < SURFACE_DEPTH; depth += 1) {
    const style = getComputedStyle(element);
    if (isPainted(style.backgroundColor) || Number.parseFloat(style.borderTopLeftRadius) > 0) return element;
    element = element.firstElementChild;
  }
  return pane;
}

/** The pane's box as a clip of the stage, in the stage's own pixels (the phone may be drawn scaled). */
function clipOf(stage: HTMLElement, pane: Element): string {
  const frame = stage.getBoundingClientRect();
  const scale = frame.width / stage.offsetWidth || 1;
  const surface = surfaceOf(pane);
  const box = surface.getBoundingClientRect();
  const corner = getComputedStyle(surface).borderTopLeftRadius;
  // A pane with no corner of its own (a line of text) opens as a pill.
  const radius = Number.parseFloat(corner) > 0 ? corner : `${box.height / scale / 2}px`;
  const inset = [box.top - frame.top, frame.right - box.right, frame.bottom - box.bottom, box.left - frame.left]
    .map((edge) => `${edge / scale}px`).join(' ');
  return `inset(${inset} round ${radius})`;
}

/** For each part the stage and the pane both show: its twin there, and the transform that puts it on top of it. */
function glides(stage: HTMLElement, pane: Element): { part: Element; twin: Element; transform: string }[] {
  const scale = stage.getBoundingClientRect().width / stage.offsetWidth || 1;
  const twins = new Map(Array.from(pane.querySelectorAll(`[${PART}]`), (element) => [element.getAttribute(PART), element]));
  const shared = Array.from(stage.querySelectorAll(`[${PART}]`)).filter((part) => twins.has(part.getAttribute(PART)));
  // A part inside another that travels is carried by it.
  return shared.filter((part) => !shared.some((other) => other !== part && other.contains(part))).flatMap((part) => {
    const twin = twins.get(part.getAttribute(PART));
    if (!twin) return [];
    const here = part.getBoundingClientRect();
    const there = twin.getBoundingClientRect();
    if (!here.height || !there.height) return [];
    // Sized by the type, not the box: the same words at two sizes land glyph on glyph, whatever their line boxes.
    const sized = part.getAttribute(FIT) === 'box' ? there.height / here.height : fontSize(twin) / fontSize(part);
    const ratio = Math.abs(sized - 1) < SAME_SIZE ? 1 : sized;
    // The two boxes may differ in width, so they meet where their text is set: on its starting edge, its ending edge,
    // or its centre.
    const align = getComputedStyle(part).textAlign;
    const half = ratio * here.width / 2;
    const centre = here.left + here.width / 2;
    const x = (align === 'start' || align === 'left' ? there.left + half - centre
      : align === 'end' || align === 'right' ? there.right - half - centre
      : there.left + there.width / 2 - centre) / scale;
    const y = (there.top + there.height / 2 - here.top - here.height / 2) / scale;
    return [{ part, twin, transform: `translate(${x}px, ${y}px) scale(${ratio})` }];
  });
}

/** Everything on the stage that is not travelling to the pane and holds nothing that is: the screen's own, which fades.
 *  A part the pane does not show is the screen's own too (2026-12-08: onto a banner the amount, the route and the details
 *  stood still and were cut by the closing surface). */
function chromeOf(root: Element, flying: readonly Element[]): Element[] {
  // A box-less wrapper (display: contents) can neither fade nor move: its children do.
  return Array.from(root.children).flatMap((child) => flying.includes(child) ? []
    : flying.some((part) => child.contains(part)) || getComputedStyle(child).display === 'contents' ? chromeOf(child, flying) : [child]);
}

/** Where a piece of the screen's chrome goes as the screen closes (2026-12-06, direct feedback: closing scales the content
 *  down, not only the surface over it): toward the pane, at the scale the surface closing over it reaches — the mean of
 *  how far it narrows and how far it shortens — so the content draws down into the pane instead of standing behind a mask. */
function sinkInto(stage: HTMLElement, pane: Element, element: Element): string {
  const frame = stage.getBoundingClientRect();
  const scale = frame.width / stage.offsetWidth || 1;
  const target = surfaceOf(pane).getBoundingClientRect();
  const box = element.getBoundingClientRect();
  const ratio = Math.sqrt((target.width / frame.width) * (target.height / frame.height));
  const centre = (rect: DOMRect) => ({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
  const [from, screen, to] = [centre(box), centre(frame), centre(target)];
  const x = (to.x + (from.x - screen.x) * ratio - from.x) / scale;
  const y = (to.y + (from.y - screen.y) * ratio - from.y) / scale;
  return `translate(${x}px, ${y}px) scale(${ratio})`;
}

/** The dock under the stage, stepped down while the screen is up; the animations holding it there, per host. */
const lowered = new WeakMap<Element, Animation[]>();
const dockOf = (stage: HTMLElement) => Array.from(stage.parentElement?.querySelectorAll(LOWERS) ?? []);
const down = (stage: HTMLElement) => ({ translate: `0 ${token(stage, '--pane-stage-lower')}`, opacity: 0 });

function raiseDock(stage: HTMLElement, move?: KeyframeAnimationOptions): Animation[] {
  const host = stage.parentElement;
  const held = host ? lowered.get(host) ?? [] : [];
  if (host) lowered.delete(host);
  const rising = move && held.length ? dockOf(stage).map((element) => element.animate([down(stage), { translate: '0 0', opacity: 1 }], move)) : [];
  held.forEach((animation) => animation.cancel());
  return rising;
}

/** The stage opens out of the pane, and the dock steps down from under it. */
export async function growFrom(stage: HTMLElement, pane: Element | null): Promise<void> {
  const fade = { duration: milliseconds(stage, '--pane-stage-fade-duration'), easing: 'linear' };
  if (!pane || isReduced()) {
    await settled([stage.animate({ opacity: [0, 1] }, fade)]);
    return;
  }
  const move = { duration: milliseconds(stage, '--pane-stage-grow-duration'), easing: token(stage, '--pane-stage-ease') };
  raiseDock(stage);
  const lowering = dockOf(stage).map((element) => element.animate(down(stage), { ...move, fill: 'forwards' }));
  if (stage.parentElement) lowered.set(stage.parentElement, lowering);
  await settled([
    stage.animate({ clipPath: [clipOf(stage, pane), OPEN_CLIP] }, move),
    stage.animate({ opacity: [0, 1] }, fade),
    ...glides(stage, pane).map(({ part, transform }) => part.animate({ transform: [transform, 'none'] }, move)),
  ]);
}

/** The stage closes back onto the pane: one move, nothing left to hand over when it ends. */
export async function shrinkInto(stage: HTMLElement, pane: Element | null): Promise<void> {
  const fade = { duration: milliseconds(stage, '--pane-stage-fade-duration'), easing: 'linear', fill: 'forwards' } as const;
  if (!pane || isReduced()) {
    raiseDock(stage);
    await settled([stage.animate({ opacity: 0 }, fade)]);
    return;
  }
  // The pane may still be arriving in the thread (it mounted under the stage): it is measured where it will rest, once
  // the thread has laid out.
  pane.closest('[data-node-type]')?.getAnimations().forEach((animation) => animation.finish());
  for (let frame = 0; frame < SETTLE_FRAMES; frame += 1) await nextFrame();
  const move = { duration: milliseconds(stage, '--pane-stage-shrink-duration'), easing: token(stage, '--pane-stage-ease'), fill: 'forwards' } as const;
  const sink = { duration: milliseconds(stage, '--pane-stage-sink-duration'), easing: 'linear', fill: 'forwards' } as const;
  const clip = clipOf(stage, pane);
  const solid = getComputedStyle(stage).backgroundColor;
  const flights = glides(stage, pane);
  // The pane comes forward under the thinning screen with only what the screen is not carrying to it; each of those
  // shows in the pane once its flight has landed on it.
  flights.forEach(({ twin }) => twin.setAttribute(TWIN, ''));
  await settled([
    stage.animate({ clipPath: [OPEN_CLIP, clip] }, move),
    // The surface thins once it is that far into its move: at once onto a card the size of a screen, late onto a banner,
    // which it must be seen to reach (2026-12-07, direct feedback: the mortgage's Done "abruptly disappears").
    stage.animate([{ backgroundColor: solid }, { backgroundColor: solid, offset: fraction(stage, '--pane-stage-thin-from') },
      { backgroundColor: 'transparent' }], move),
    surfaceOf(pane).animate({ opacity: [0, 1], scale: [token(stage, '--pane-stage-recede-scale'), '1'] }, { duration: move.duration, easing: move.easing }),
    ...flights.map(({ part, transform }) => part.animate({ transform: ['none', transform] }, move)),
    ...chromeOf(stage, flights.map(({ part }) => part)).flatMap((element) => [element.animate({ opacity: 0 }, sink),
      element.animate({ transform: ['none', sinkInto(stage, pane, element)] }, move)]),
    ...raiseDock(stage, { duration: move.duration, easing: move.easing }),
  ]);
  releasePane(pane);
}

/** A stage that goes away mid-move leaves its pane whole and the dock where it belongs. */
export function releasePane(pane: Element | null, stage?: HTMLElement | null) {
  pane?.querySelectorAll(`[${TWIN}]`).forEach((twin) => twin.removeAttribute(TWIN));
  if (stage) raiseDock(stage);
}
