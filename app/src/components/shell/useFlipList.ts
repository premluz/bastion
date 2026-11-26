import { useLayoutEffect, useRef, type RefObject } from 'react';

/** Reads a motion token off the list (CLAUDE.md rule 15: timing is data); a missing one is a stylesheet defect. */
function motionToken(style: CSSStyleDeclaration, name: string): string {
  const value = style.getPropertyValue(name).trim();
  if (!value) throw new Error(`useFlipList: ${name} is not set on the list.`);
  return value;
}

/**
 * Rows that stay in a list while others come and go glide to their new place instead of jumping (FLIP: measure before
 * and after the render, then play the difference back). Rows carry `data-flip-key`; the list sets `--flip-duration`
 * and `--flip-ease`. `signature` changes whenever the row set does.
 */
export function useFlipList(list: RefObject<HTMLElement | null>, signature: string) {
  const previous = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return;
    const rows = [...root.querySelectorAll<HTMLElement>('[data-flip-key]')];
    const tops = new Map(rows.map((row) => [row.dataset.flipKey ?? '', row.getBoundingClientRect().top]));
    const before = previous.current;
    previous.current = tops;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const style = getComputedStyle(root);
    const duration = Number.parseFloat(motionToken(style, '--flip-duration'));
    const easing = motionToken(style, '--flip-ease');
    for (const row of rows) {
      const from = before.get(row.dataset.flipKey ?? '');
      const to = tops.get(row.dataset.flipKey ?? '');
      if (from === undefined || to === undefined || Math.abs(from - to) < 1) continue;
      row.animate([{ translate: `0 ${from - to}px` }, { translate: '0 0' }], { duration, easing });
    }
  }, [list, signature]);
}
