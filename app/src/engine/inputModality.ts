// Focus rings for the keyboard only (2026-12-06, direct feedback: orange rings stuck on the dock's Home button and other
// controls after a tap). The browser's :focus-visible also matches after a programmatic focus() that follows typing (the
// shell returns focus to the composer's trigger, for one), so a tap could leave a ring behind. The root records how the user
// last moved around: a pointer press, or a navigation key. theme/input-modality.css hides the rings for the pointer.
export type InputModality = 'pointer' | 'keyboard';

export const INPUT_MODALITY_ATTRIBUTE = 'data-input-modality';

// Keys that move focus or within a control. Typing text is not keyboard navigation.
const NAVIGATION_KEYS: ReadonlySet<string> = new Set(['Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

export function modalityForKey(key: string): InputModality | null {
  return NAVIGATION_KEYS.has(key) ? 'keyboard' : null;
}

const setModality = (modality: InputModality) => {
  document.documentElement.setAttribute(INPUT_MODALITY_ATTRIBUTE, modality);
};

/** Tracks the input modality on the root from the first pointer press or navigation key. Capture phase, so a control that
 *  stops propagation still counts. */
export function startInputModality() {
  setModality('pointer');
  document.addEventListener('pointerdown', () => setModality('pointer'), { capture: true });
  document.addEventListener('keydown', (event) => {
    const modality = modalityForKey(event.key);
    if (modality) setModality(modality);
  }, { capture: true });
}
