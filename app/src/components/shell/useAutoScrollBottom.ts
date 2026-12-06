import { useCallback, useRef } from 'react';

/** The content's own height: from the first child's top to the last child's bottom, in layout (offsets, so an entering
 *  child's transform does not count), gaps included. */
function contentHeight(element: HTMLElement) {
  const first = element.firstElementChild;
  const last = element.lastElementChild;
  if (!(first instanceof HTMLElement) || !(last instanceof HTMLElement)) return 0;
  return last.offsetTop + last.offsetHeight - first.offsetTop;
}

// Keeps a scrollable transcript pinned to its latest content (2026-09-14,
// direct feedback: a settled scene/question card rendered below the fold
// with no auto-scroll, so the user had to find it manually instead of it
// "always being fully scrolled so the user sees latest content revealed").
// justify-content: flex-end only fixes the *initial* resting position —
// it never reacts to the container growing taller once mounted, which is
// exactly when a new message/card arrives.
//
// Watches the container's own children (its content, not its box —
// .composerTranscript is position:absolute/inset:0, so its own border-box
// never resizes; only what's inside it grows) via MutationObserver,
// scrolling on every childList/subtree change rather than trying to time
// one measurement against `dep` (2026-09-14, live-reproduced: scrollHeight
// read even one rAF after `dep` changed still equalled clientHeight — the
// new content's layout was not yet committed at that point; MutationObserver
// instead fires once the DOM mutation it is reacting to has already
// landed, so scrollHeight is always current by the time it runs).
//
// A callback ref, not a mount-time effect (2026-10-09): the agent home's
// thread mounts only once there is a command, long after this hook first ran,
// so an effect reading ref.current on mount never saw it. The observer now
// attaches whenever an element arrives and detaches when it leaves.
//
// It also follows the content's own growth (2026-10-31, direct feedback: a pane makes room as it arrives, its row growing
// over half a second): a ResizeObserver on the container's children re-pins the bottom on every frame the content changes
// size, which a childList mutation alone would only see once, at the pane's first, empty, frame.
//
// It never pulls the content down (2026-11-06, direct feedback: a scenario's question pane leaving dropped the whole thread,
// then the confirmation pane arriving pushed it back up). The transcript is bottom-anchored, so content that leaves would
// let everything above it fall; instead the tallest the content has been is held as reserved space at the bottom
// (--thread-reserve, in each transcript's bottom padding). What arrives next fills that space where it stands, and only
// once it is used up does the thread grow and scroll; a pane taller than the space pushes the content up as before. An
// emptied thread starts over.
//
// It follows only while the reader is at the bottom (2026-12-01, direct feedback: scrolling up through an answer jumped
// back down). Every change used to re-pin the bottom, so a streaming line, a chart settling or a tab switch pulled the
// reader away from what they were reading. Scrolling away stops the following; coming back to the bottom, or a new
// message arriving, starts it again.
//
// A finished turn ends at its end (2026-12-03, direct feedback: "scroll right down after completing the flow or message
// generating"; supersedes 2026-12-01, which opened a finished answer at its question): once a turn is marked settled
// (data-answer-settled, set by the transcript when its scene is in or its scenario has finished), the thread glides to the
// bottom and goes on following what is still printing, unless the reader scrolls away.

/** How close to the bottom still counts as at it: a rounding pixel or a trackpad's last tick. */
const NEAR_BOTTOM_PX = 24;
const SETTLED_ATTRIBUTE = 'data-answer-settled';

/** Input that scrolls by the reader's own hand, as opposed to the thread's own scrolling. */
const READER_SCROLL_EVENTS = ['wheel', 'touchmove', 'keydown', 'pointerdown'] as const;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Glides to the end of the thread. */
function glideToEnd(element: HTMLElement) {
  element.scrollTo({ top: element.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

/** Holds the tallest the content has been as reserved space at the bottom (--thread-reserve); see above. */
function reserveSpace(element: HTMLElement) {
  let tallest = 0;
  return () => {
    const height = contentHeight(element);
    tallest = height === 0 ? 0 : Math.max(tallest, height);
    element.style.setProperty('--thread-reserve', `${tallest - height}px`);
  };
}

/** Listens for the thread's scrolling and the reader's own scroll input; returns the detach. */
function listenToScrolling(element: HTMLElement, onScroll: () => void, onReaderInput: () => void) {
  element.addEventListener('scroll', onScroll, { passive: true });
  for (const type of READER_SCROLL_EVENTS) element.addEventListener(type, onReaderInput, { passive: true });
  return () => {
    element.removeEventListener('scroll', onScroll);
    for (const type of READER_SCROLL_EVENTS) element.removeEventListener(type, onReaderInput);
  };
}

function followThread(element: HTMLDivElement) {
  let isFollowing = true;
  // Only the reader's own scroll may start following again once they have scrolled away.
  let isReaderScroll = false;
  let turnCount = element.childElementCount;
  const revealed = new WeakSet<Element>(element.querySelectorAll(`:scope > [${SETTLED_ATTRIBUTE}]`));
  const holdHeight = reserveSpace(element);
  const pin = () => { holdHeight(); if (isFollowing) element.scrollTo({ top: element.scrollHeight }); };
  const onChange = () => {
    if (element.childElementCount > turnCount) isFollowing = true;
    turnCount = element.childElementCount;
    const settled = [...element.querySelectorAll(`:scope > [${SETTLED_ATTRIBUTE}]`)].at(-1);
    if (settled && !revealed.has(settled)) {
      revealed.add(settled);
      isFollowing = true;
      // The glide's own scrolling is not the reader's: only input after it may stop the following.
      isReaderScroll = false;
      holdHeight();
      glideToEnd(element);
      return;
    }
    pin();
  };
  const onScroll = () => {
    const isAtBottom = element.scrollHeight - element.clientHeight - element.scrollTop <= NEAR_BOTTOM_PX;
    if (isAtBottom) { if (isReaderScroll) isFollowing = true; }
    else if (isReaderScroll) isFollowing = false;
  };
  const resizes = new ResizeObserver(pin);
  const watchChildren = () => {
    resizes.disconnect();
    for (const child of element.children) resizes.observe(child);
  };
  const mutations = new MutationObserver(() => { watchChildren(); onChange(); });
  watchChildren();
  pin();
  mutations.observe(element, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [SETTLED_ATTRIBUTE] });
  const stopListening = listenToScrolling(element, onScroll, () => { isReaderScroll = true; });
  return { disconnect: () => { mutations.disconnect(); resizes.disconnect(); stopListening(); } };
}

export function useAutoScrollBottom() {
  const watch = useRef<{ disconnect: () => void } | null>(null);
  return useCallback((element: HTMLDivElement | null) => {
    watch.current?.disconnect();
    watch.current = element ? followThread(element) : null;
  }, []);
}
