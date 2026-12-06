import { flushSync } from 'react-dom';
import { prepareComposerReturn, prepareComposerTravel } from './dockComposer';
import '../../theme/dock-morph.css';
import '../../theme/dock-cube.css';

// The nav dock and the assistant composer are one persistent bar: a view
// transition stretches the glass pill into the composer (and back) while
// each side's icons stagger out and in (theme/dock-morph.css). Elements opt
// in through `view-transition-name`s; without API support or with reduced
// motion the mode simply switches. `types` (e.g. 'to-orb') let a stylesheet
// tune one morph via :active-view-transition-type(); browsers that predate
// transition types still get the plain morph.
const supportsTypes = typeof ViewTransition !== 'undefined' && 'types' in ViewTransition.prototype;

/** The transition it started, if any — for a caller that measures the new state (useGlowHome.expand). */
export function morphDock(update: () => void, types: string[] = []): ViewTransition | undefined {
  if (!('startViewTransition' in document) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return undefined;
  }
  return startMorph(update, types);
}

function startMorph(update: () => void, types: string[]): ViewTransition {
  const toOrb = types.includes('to-orb');
  if (toOrb) document.documentElement.setAttribute('data-orb-morphing', 'true');
  const arrive = types.includes('cube-to-chat') && supportsTypes ? prepareComposerTravel() : undefined;
  const leave = types.includes('cube-to-nav') && supportsTypes ? prepareComposerReturn() : undefined;
  const run = () => { flushSync(update); arrive?.(); };
  let transition: ViewTransition;
  try {
    transition = types.length && supportsTypes
      ? document.startViewTransition({ update: run, types })
      : document.startViewTransition(run);
  } catch (error) {
    if (toOrb) document.documentElement.removeAttribute('data-orb-morphing');
    leave?.();
    throw error;
  }
  if (leave) {
    void transition.finished.then(leave, (error: unknown) => {
      leave();
      console.error('Composer return transition failed.', error);
    });
  }
  if (toOrb) {
    const clearMorph = () => document.documentElement.removeAttribute('data-orb-morphing');
    void transition.finished.then(clearMorph, (error: unknown) => {
      clearMorph();
      console.error('Orb view transition failed.', error);
    });
  }
  return transition;
}
