import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Popover } from '@astryxdesign/core/Popover';
import { useFlowStore } from '../../engine/stores/flowStore';
import { MonolithMenuIcon, type MonolithMenuVariant } from './MonolithMenuIcon';
import { PLUS_TRIGGER_ICON, QUICK_ACTIONS } from './PillNavigation';
import pillStyles from './PillNavigation.module.css';
import styles from './MonolithNavMenu.module.css';

interface MonolithActionMenuProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string | undefined;
  variant?: MonolithMenuVariant;
  /** The menu is leaving: its items play their way out (MonolithNavigation closes it once the scrim has faded). */
  isClosing?: boolean;
}

export function MonolithActionMenu({ isOpen, onOpenChange, className, variant = 'panel', isClosing = false }: MonolithActionMenuProps) {
  // Each quick action opens its journey (2026-11-06; until then each said it wasn't in the prototype).
  const openFlow = useFlowStore((state) => state.open);
  const menu = <div className={styles.menu} data-testid="monolith-action-menu" data-closing={isClosing ? '' : undefined}>
    {QUICK_ACTIONS.map(({ id, label, icon }) => <Button key={id} label={label} icon={<MonolithMenuIcon icon={icon} variant={variant} />}
      variant="ghost" className={styles.item} onClick={() => { onOpenChange(false); openFlow(id); }} />)}
  </div>;
  return <Popover label="Quick actions" placement="above" alignment="end" width="var(--pill-menu-width)"
    isOpen={isOpen} onOpenChange={onOpenChange} content={menu} className={`${styles.popover} ${styles.popoverEnd}${variant === 'stack' ? ` ${styles.stack}` : ''}`}>
    {(trigger) => <IconButton {...trigger} label={isOpen ? 'Close quick actions' : 'Open quick actions'} variant="secondary"
      className={`${pillStyles.toggle} ${styles.anchor}${className ? ` ${className}` : ''}`} icon={PLUS_TRIGGER_ICON} />}
  </Popover>;
}
