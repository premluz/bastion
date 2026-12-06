import type { ReactNode } from 'react';
import type { WalletIcon } from '@heroicons/react/24/outline';

// What the bottom dock offers (2026-10-30, direct feedback: the card view's way back lives at the bottom, where the
// navigation was, and the two trade places in one fluid move — "a good system", to be reused for contextual navigation).
// `root` is the app's own navigation; any other kind is a page's own controls, which take the dock's place while the
// page is open. Each dock draws the kinds it supports (MonolithNavigation draws `back`); the motion is shared
// (theme/dock-context.css).
// A page may also hand the dock its own actions (2026-11-06, the asset page's Sell / Buy more): they fill the space the
// cube and the + leave, beside the way back.
// A page may also keep the + and fill it with its own menu (2026-12-02, the asset page's Send / Receive / Swap).
export interface DockMenuAction {
  id: string;
  label: string;
  icon: typeof WalletIcon;
  onSelect: () => void;
}

export type DockContext =
  | { kind: 'root' }
  | { kind: 'back'; label: string; onBack: () => void; actions?: ReactNode; menuActions?: readonly DockMenuAction[] };

export const ROOT_DOCK: DockContext = { kind: 'root' };
