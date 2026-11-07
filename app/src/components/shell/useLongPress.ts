import { useEffect, useRef, type MouseEvent } from 'react';

/** How long a press is held before it counts as a long press: the platforms' own context-menu delay. */
const LONG_PRESS_MS = 450;

// A long press on a control that also has its own tap (2026-11-07, direct request: holding the menu button opens the
// actions). Spread on the control itself: its capture listeners run before its own click, so a long press swallows the
// click its release would send, and the menu does not also open.
export function useLongPress(onLongPress: () => void) {
  const timer = useRef<number | undefined>(undefined);
  const fired = useRef(false);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  return {
    onPointerDownCapture: () => {
      fired.current = false;
      cancel();
      timer.current = window.setTimeout(() => { fired.current = true; onLongPress(); }, LONG_PRESS_MS);
    },
    onPointerUpCapture: cancel,
    onPointerCancelCapture: cancel,
    onPointerLeave: cancel,
    onClickCapture: (event: MouseEvent) => {
      if (!fired.current) return;
      fired.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
  };
}
