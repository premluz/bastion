import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { rowsFor, type KeyboardKey, type KeyboardPage } from './simulatedKeyboardLayout';

// Native keyboard timing: a held delete starts repeating after the delay, then once per interval.
const DELETE_REPEAT_DELAY_MS = 500;
const DELETE_REPEAT_INTERVAL_MS = 100;

function findKey(page: KeyboardPage, target: EventTarget): KeyboardKey | undefined {
  const id = target instanceof Element ? target.closest<HTMLElement>('[data-key]')?.dataset.key : undefined;
  return id === undefined ? undefined : rowsFor(page).flat().find((key) => key.id === id);
}

/** Delegated pointer handling for the keys: the pressed key, release-to-type, and a repeating held delete. */
export function useKeyPointer(page: KeyboardPage, activate: (key: KeyboardKey) => void) {
  const [pressed, setPressed] = useState<string | null>(null);
  const delay = useRef<number | undefined>(undefined);
  const interval = useRef<number | undefined>(undefined);
  const stopRepeat = () => {
    window.clearTimeout(delay.current);
    window.clearInterval(interval.current);
  };
  useEffect(() => () => {
    window.clearTimeout(delay.current);
    window.clearInterval(interval.current);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    // Keeps focus (and the caret) in the field, as tapping a real keyboard does.
    event.preventDefault();
    const key = findKey(page, event.target);
    if (!key) return;
    setPressed(key.id);
    if (key.action.kind !== 'delete') return;
    activate(key);
    delay.current = window.setTimeout(() => {
      interval.current = window.setInterval(() => activate(key), DELETE_REPEAT_INTERVAL_MS);
    }, DELETE_REPEAT_DELAY_MS);
  };

  // A key types when released over itself, so sliding off it cancels the press; delete already acted on press.
  const onPointerUp = (event: PointerEvent<HTMLElement>) => {
    stopRepeat();
    const key = findKey(page, event.target);
    if (key && key.id === pressed && key.action.kind !== 'delete') activate(key);
    setPressed(null);
  };

  const onPointerCancel = () => {
    stopRepeat();
    setPressed(null);
  };

  return { pressed, handlers: { onPointerDown, onPointerUp, onPointerCancel, onPointerLeave: onPointerCancel } };
}
