import { useEffect, useRef, useState } from 'react';
import {
  applyShift, isPeriodShortcut, nextShiftOnTap, pageAfterChar, shouldAutoCapitalize,
  type KeyboardKey, type KeyboardPage, type ShiftState,
} from './simulatedKeyboardLayout';
import { deleteBackward, pressReturn, textBeforeCaret, typeText } from './simulatedTyping';

// Native keyboard timing: a second shift tap inside this window locks caps.
const SHIFT_DOUBLE_TAP_MS = 300;

const sentenceShift = (field: HTMLElement, shift: ShiftState): ShiftState =>
  shift === 'lock' ? 'lock' : shouldAutoCapitalize(textBeforeCaret(field)) ? 'once' : 'off';

/** The keyboard's page and shift, and what each key does to `field`. */
export function useKeyboardInput(field: HTMLElement | null) {
  const [page, setPage] = useState<KeyboardPage>('letters');
  const [shift, setShift] = useState<ShiftState>('off');
  const lastShiftTap = useRef(0);

  // Every new field starts on the letters, capitalised if it is empty.
  useEffect(() => {
    if (!field) return;
    setPage('letters');
    setShift(sentenceShift(field, 'off'));
  }, [field]);

  const typeChar = (target: HTMLElement, char: string) => {
    const isSpace = char === ' ';
    if (isSpace && page === 'letters' && isPeriodShortcut(textBeforeCaret(target))) {
      deleteBackward();
      typeText('. ');
    } else typeText(isSpace ? char : applyShift(char, shift));
    setPage(pageAfterChar(page, char));
    setShift(sentenceShift(target, shift));
  };

  const tapShift = () => {
    const now = performance.now();
    setShift(nextShiftOnTap(shift, now - lastShiftTap.current < SHIFT_DOUBLE_TAP_MS));
    lastShiftTap.current = now;
  };

  const activate = (target: HTMLElement, key: KeyboardKey) => {
    const action = key.action;
    if (action.kind === 'char') typeChar(target, action.char);
    else if (action.kind === 'space') typeChar(target, ' ');
    else if (action.kind === 'page') setPage(action.page);
    else if (action.kind === 'shift') tapShift();
    else if (action.kind === 'delete') {
      deleteBackward();
      setShift((current) => sentenceShift(target, current));
    } else {
      pressReturn(target);
      setShift((current) => sentenceShift(target, current));
    }
  };

  return { page, shift, activate };
}
