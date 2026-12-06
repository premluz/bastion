import { Icon } from '@astryxdesign/core/Icon';
import type { ActionIcon } from '../../engine/actions';
import { ACTION_ICONS, ACTION_TONES } from './actionIcons';
import historyStyles from './HistoryItem.module.css';
import styles from './ActionsFlow.module.css';

/** An action's picture in a row's circle: its icon on a tint of its tone, as a person's initials have. */
export function ActionIconMark({ icon }: { icon: ActionIcon }) {
  return <span className={`${historyStyles.asset} ${styles.mark}`} data-tone={ACTION_TONES[icon]}><Icon icon={ACTION_ICONS[icon]} size="sm" /></span>;
}
