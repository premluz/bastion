import { useEffect, useState } from 'react';

/**
 * The text once the typing has rested for `restMs` (2026-12-08, direct feedback: rows produced on every keystroke of
 * fast typing jump; they should come after a rest). Emptying is never held back: a cleared field clears at once.
 */
export function useRestedValue(value: string, restMs: number): string {
  const [rested, setRested] = useState(value);
  useEffect(() => {
    if (value === rested) return undefined;
    const timer = setTimeout(() => setRested(value), restMs);
    return () => clearTimeout(timer);
  }, [value, rested, restMs]);
  return value.trim() === '' ? value : rested;
}
