import { useLayoutEffect, useRef } from 'react';

const REACH = '--glow-composer-reach';

/** How far up the open composer reaches from the dock's foot, written on the dock (`[data-glow-dock]`) as `--glow-composer-reach`
 *  so the landing above it ends exactly there (2026-12-05, direct feedback: with the keyboard up the suggestions were cut off
 *  in a band the landing kept for the old bar, which the card does not fill). Layout boxes, not the screen: the slide-down
 *  close translates the composer and must not move the landing. */
export function useComposerReach<T extends HTMLElement>(isOpen: boolean) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const composer = ref.current;
    if (!isOpen || composer === null) return;
    const container = composer.offsetParent;
    const dock = composer.closest('[data-glow-dock]');
    if (!(container instanceof HTMLElement) || !(dock instanceof HTMLElement)) throw new Error('Composer reach needs its sheet and dock');
    const measure = () => dock.style.setProperty(REACH, `${container.clientHeight - composer.offsetTop}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(composer);
    observer.observe(container);
    // The card's margin follows the keyboard on a transition no observer sees: measure again as it settles.
    composer.addEventListener('transitionend', measure);
    return () => {
      observer.disconnect();
      composer.removeEventListener('transitionend', measure);
      dock.style.removeProperty(REACH);
    };
  }, [isOpen]);
  return ref;
}
