import type { ReactNode } from 'react';

// What the bottom dock offers (2026-10-30, direct feedback: the card view's way back lives at the bottom, where the
// navigation was, and the two trade places in one fluid move — "a good system", to be reused for contextual navigation).
// `root` is the app's own navigation; any other kind is a page's own controls, which take the dock's place while the
// page is open. Each dock draws the kinds it supports (MonolithNavigation draws `back`); the motion is shared
// (theme/dock-context.css).
// A page may also hand the dock its own actions (2026-11-06, the asset page's Sell / Buy more): they fill the space the
// cube and the + leave, beside the way back.
export type DockContext =
  | { kind: 'root' }
  | { kind: 'back'; label: string; onBack: () => void; actions?: ReactNode };

export const ROOT_DOCK: DockContext = { kind: 'root' };
