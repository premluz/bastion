// The card an asset page grows from (2026-11-06, direct request with references from a trading app): the tapped row or
// card lifts a little and the page rises out of it, scaling up from where it was. Shell-level DOM work on the element
// the click landed on, by data attribute (CLAUDE.md rule 7), so no registry component knows about it.
const ATTRIBUTE = 'data-asset-launch';

let source: Element | null = null;
let origin: { x: number; y: number } | null = null;

/** Marks the element an asset page is about to open from, and remembers its centre on screen. */
export function launchFrom(element: Element) {
  releaseLaunch();
  const rect = element.getBoundingClientRect();
  origin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  source = element;
  element.setAttribute(ATTRIBUTE, 'up');
}

/** The centre of the element the open page came from, in viewport coordinates; null when it opened from no card. */
export function launchOrigin() {
  return origin;
}

/** The page is leaving: the card settles back as it shrinks into it. */
export function settleLaunch() {
  source?.setAttribute(ATTRIBUTE, 'down');
}

/** The page has gone: the card is an ordinary one again. */
export function releaseLaunch() {
  source?.removeAttribute(ATTRIBUTE);
  source = null;
  origin = null;
}
