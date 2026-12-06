import { useEffect, useState } from 'react';
import { isTypingField } from './simulatedTyping';

// The attribute the shell's stylesheets read to make room for the keyboard
// (theme/shell-layout.css), as the visual viewport shrinks for a real one.
const OPEN_ATTRIBUTE = 'data-simulated-keyboard';

/** Puts the keyboard away, ours or a real one: the focused typing field lets go of focus (2026-12-05, direct feedback: the
 *  chat's hide-keyboard button, and sending, close it). */
export function dismissKeyboard(): void {
  const active = document.activeElement;
  if (active instanceof HTMLElement && isTypingField(active)) active.blur();
}

/** Holds the native keyboard back while ours is up: `inputmode="none"` is read on focus, so it is set on press too. */
function useNativeKeyboardSuppression(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const originals = new Map<HTMLElement, string | null>();
    const suppress = (event: Event) => {
      const field = event.target instanceof Element ? event.target.closest('input, textarea, [contenteditable]') : null;
      if (!isTypingField(field) || originals.has(field)) return;
      originals.set(field, field.getAttribute('inputmode'));
      field.setAttribute('inputmode', 'none');
    };
    const restoreAll = () => {
      originals.forEach((original, field) => {
        if (original === null) field.removeAttribute('inputmode');
        else field.setAttribute('inputmode', original);
      });
      originals.clear();
    };
    const options = { capture: true, passive: true } as const;
    window.addEventListener('pointerdown', suppress, options);
    window.addEventListener('focusin', suppress, options);
    return () => {
      window.removeEventListener('pointerdown', suppress, options);
      window.removeEventListener('focusin', suppress, options);
      restoreAll();
    };
  }, [enabled]);
}

/** The field the keyboard types into: the focused typing field, or null when none has focus. */
export function useSimulatedKeyboard(enabled: boolean): HTMLElement | null {
  const [field, setField] = useState<HTMLElement | null>(null);
  useNativeKeyboardSuppression(enabled);
  useEffect(() => {
    if (!enabled) return;
    const sync = () => {
      const active = document.activeElement;
      setField(isTypingField(active) ? active : null);
    };
    // focusout fires before the next field's focusin, so wait a frame rather than drop and re-raise the keyboard.
    const settle = () => { requestAnimationFrame(sync); };
    sync();
    window.addEventListener('focusin', sync);
    window.addEventListener('focusout', settle);
    return () => {
      window.removeEventListener('focusin', sync);
      window.removeEventListener('focusout', settle);
      setField(null);
    };
  }, [enabled]);
  useEffect(() => {
    const root = document.documentElement;
    if (field) root.setAttribute(OPEN_ATTRIBUTE, '');
    else root.removeAttribute(OPEN_ATTRIBUTE);
    return () => root.removeAttribute(OPEN_ATTRIBUTE);
  }, [field]);
  return field;
}
