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
export function useAutoScrollBottom() {
  const watch = useRef<{ disconnect: () => void } | null>(null);
  return useCallback((element: HTMLDivElement | null) => {
    watch.current?.disconnect();
    watch.current = null;
    if (!element) return;
    let tallest = 0;
    const holdHeight = () => {
      const height = contentHeight(element);
      tallest = height === 0 ? 0 : Math.max(tallest, height);
      element.style.setProperty('--thread-reserve', `${tallest - height}px`);
    };
    const scrollToBottom = () => { holdHeight(); element.scrollTo({ top: element.scrollHeight }); };
    const resizes = new ResizeObserver(scrollToBottom);
    const watchChildren = () => {
      resizes.disconnect();
      for (const child of element.children) resizes.observe(child);
    };
    const mutations = new MutationObserver(() => { watchChildren(); scrollToBottom(); });
    watchChildren();
    scrollToBottom();
    mutations.observe(element, { childList: true, subtree: true, characterData: true });
    watch.current = { disconnect: () => { mutations.disconnect(); resizes.disconnect(); } };
  }, []);
}
