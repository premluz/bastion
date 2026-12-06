import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Popover } from '@astryxdesign/core/Popover';
import { ArrowTrendingUpIcon, Bars3Icon, GlobeAltIcon, HomeIcon, MagnifyingGlassIcon, WalletIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useFlowStore } from '../../engine/stores/flowStore';
import type { TabDestination } from './TabBar';
import type { WalletTab } from './MoneyPage';
import { useLongPress } from './useLongPress';
import { MonolithMenuIcon, type MonolithMenuVariant } from './MonolithMenuIcon';
import pillStyles from './PillNavigation.module.css';
import styles from './MonolithNavMenu.module.css';

interface MonolithNavMenuProps {
  activeTab: TabDestination;
  walletTab: WalletTab;
  onNavigate: (tab: TabDestination) => void;
  onMoney: () => void;
  onInvestments: () => void;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string | undefined;
  variant?: MonolithMenuVariant;
  /** The menu is leaving: its items play their way out (MonolithNavigation closes it once the scrim has faded). */
  isClosing?: boolean;
}

export function MonolithNavMenu({ activeTab, walletTab, onNavigate, onMoney, onInvestments, isOpen, onOpenChange, className, variant = 'panel', isClosing = false }: MonolithNavMenuProps) {
  const navigate = (tab: TabDestination) => { onOpenChange(false); onNavigate(tab); };
  const openMoney = () => { onOpenChange(false); onMoney(); };
  const openInvestments = () => { onOpenChange(false); onInvestments(); };
  const search = () => { onOpenChange(false); useFlowStore.getState().open('search'); };
  // Holding the button opens the actions instead of the menu (2026-11-07, direct request).
  const longPress = useLongPress(() => { onOpenChange(false); useFlowStore.getState().open('actions'); });
  const menu = <div className={styles.menu} data-testid="monolith-nav-menu" data-closing={isClosing ? '' : undefined}>
    <Button label="Search" icon={<MonolithMenuIcon icon={MagnifyingGlassIcon} variant={variant} />} variant="ghost" className={styles.item} onClick={search} />
    <Button label="Explore" icon={<MonolithMenuIcon icon={GlobeAltIcon} variant={variant} />} variant="ghost" className={styles.item}
      aria-current={activeTab === 'markets' ? 'page' : undefined} onClick={() => navigate('markets')} />
    <Button label="Money" icon={<MonolithMenuIcon icon={WalletIcon} variant={variant} />} variant="ghost" className={styles.item}
      aria-current={activeTab === 'assets' && walletTab !== 'crypto' ? 'page' : undefined} onClick={openMoney} />
    <Button label="Investments" icon={<MonolithMenuIcon icon={ArrowTrendingUpIcon} variant={variant} />} variant="ghost" className={styles.item}
      aria-current={activeTab === 'assets' && walletTab === 'crypto' ? 'page' : undefined} onClick={openInvestments} />
    <Button label="Home" icon={<MonolithMenuIcon icon={HomeIcon} variant={variant} />} variant="ghost" className={styles.item}
      aria-current={activeTab === 'home' ? 'page' : undefined} onClick={() => navigate('home')} />
  </div>;
  return <Popover label="Navigation" placement="above" alignment="start" width="var(--pill-menu-width)"
    isOpen={isOpen} onOpenChange={onOpenChange} content={menu} className={`${styles.popover}${variant === 'stack' ? ` ${styles.stack}` : ''}`}>
    {(trigger) => <IconButton {...trigger} {...longPress} label={isOpen ? 'Close navigation' : 'Open navigation'} variant="secondary"
      className={`${pillStyles.toggle} ${styles.longPress} ${styles.anchor}${className ? ` ${className}` : ''}`}
      icon={<Icon icon={isOpen ? XMarkIcon : Bars3Icon} size="lg" />} />}
  </Popover>;
}
