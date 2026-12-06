/** Capture the visible cube dock before React replaces it, while the arriving composer remains interactive. */
export function prepareComposerTravel(): () => void {
  const nav = document.querySelector('[data-testid="monolith-navigation"]');
  if (!(nav instanceof HTMLElement)) throw new Error('Composer travel requires the visible monolith navigation');
  const source = nav.getBoundingClientRect();
  return () => {
    const body = document.querySelector('.astryx-chat-composer > div');
    if (!(body instanceof HTMLElement)) throw new Error('Composer travel requires its arriving surface');
    const target = body.getBoundingClientRect();
    if (target.width <= 0 || source.width <= 0) throw new Error('Composer travel has invalid surface bounds');
    body.style.setProperty('--dock-composer-from-x', `${source.x - target.x}px`);
    body.style.setProperty('--dock-composer-from-y', `${source.y - target.y}px`);
    body.style.setProperty('--dock-composer-from-scale', String(source.width / target.width));
  };
}

const RETURN_VARS = ['--dock-composer-to-x', '--dock-composer-to-y', '--dock-composer-to-scale'] as const;

/** Back to the cube, the reverse of the travel above (2026-12-03, direct feedback: it comes in nicely, so it should go back
 *  the same way). The composer unmounts, so only its snapshot can leave: measured here, before the switch, its image
 *  shrinks back onto the navigation it grew from (theme/dock-cube.css). Returns the clean-up for when the transition ends. */
export function prepareComposerReturn(): (() => void) | undefined {
  const body = document.querySelector('.astryx-chat-composer > div');
  // Leaving voice or a conversation for the cube there is no composer on screen, so nothing travels back.
  if (!(body instanceof HTMLElement)) return undefined;
  const nav = document.querySelector('[data-testid="monolith-navigation"]');
  if (!(nav instanceof HTMLElement)) throw new Error('Composer return requires the monolith navigation');
  const source = body.getBoundingClientRect();
  const target = nav.getBoundingClientRect();
  if (target.width <= 0 || source.width <= 0) throw new Error('Composer return has invalid surface bounds');
  const root = document.documentElement.style;
  root.setProperty(RETURN_VARS[0], `${target.x - source.x}px`);
  root.setProperty(RETURN_VARS[1], `${target.y - source.y}px`);
  root.setProperty(RETURN_VARS[2], String(target.width / source.width));
  return () => { for (const name of RETURN_VARS) root.removeProperty(name); };
}
