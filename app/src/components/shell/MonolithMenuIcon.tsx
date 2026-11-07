import { Icon } from '@astryxdesign/core/Icon';
import type { WalletIcon } from '@heroicons/react/24/outline';
import navStyles from '../../theme/navButton.module.css';
import styles from './MonolithNavMenu.module.css';

/** 'panel': the items on a glass pane. 'stack' (2026-11-07, direct feedback): no pane, each item its own round glass
 *  button, the trigger's own (navButton), stacked over the trigger with its label beside it. */
export type MonolithMenuVariant = 'panel' | 'stack';

/** A dock menu item's icon: bare on the pane, or in its own round button when the menu is a stack. */
export function MonolithMenuIcon({ icon, variant }: { icon: typeof WalletIcon; variant: MonolithMenuVariant }) {
  const glyph = <Icon icon={icon} size="lg" />;
  return variant === 'stack' ? <span className={`${navStyles.navButton} ${styles.circle}`}>{glyph}</span> : glyph;
}
