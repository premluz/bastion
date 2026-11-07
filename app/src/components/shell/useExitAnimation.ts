import { useEffect, useRef, type RefObject } from 'react';

// Calls onDone once the element's own exit animations settle (as AccountSheet does): a cancelled exit, or one a theme
// turns off (no animations at all), still finishes, where an animationend listener would wait forever.
export function useExitAnimation(ref: RefObject<Element | null>, isClosing: boolean, onDone: () => void) {
  const done = useRef(onDone);
  useEffect(() => { done.current = onDone; });
  useEffect(() => {
    if (!isClosing) return;
    let cancelled = false;
    const animations = ref.current?.getAnimations() ?? [];
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (!cancelled) done.current();
    });
    return () => { cancelled = true; };
  }, [ref, isClosing]);
}
