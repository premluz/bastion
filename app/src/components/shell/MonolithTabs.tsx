import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { GlobeAltIcon, HomeIcon } from '@heroicons/react/24/outline';
import { useFlowStore } from '../../engine/stores/flowStore';
import type { TabDestination } from './TabBar';
import { useLongPress } from './useLongPress';
import styles from './MonolithTabs.module.css';

interface MonolithTabsProps {
  activeTab: TabDestination;
  onNavigate: (tab: TabDestination) => void;
}

// The dock's two destinations in place of the menu button (2026-11-14, direct request with a mock): Home and Explore on one
// glass pill. Holding it still opens the actions, as holding the menu button did (MonolithNavMenu).
export function MonolithTabs({ activeTab, onNavigate }: MonolithTabsProps) {
  const longPress = useLongPress(() => useFlowStore.getState().open('actions'));
  return <nav className={styles.root} aria-label="Navigation" data-testid="monolith-tabs" data-active={activeTab} {...longPress}>
    <IconButton label="Home" variant="ghost" className={styles.tab} icon={<Icon icon={HomeIcon} size="lg" />}
      aria-current={activeTab === 'home' ? 'page' : undefined} onClick={() => onNavigate('home')} />
    <IconButton label="Explore" variant="ghost" className={styles.tab} icon={<Icon icon={GlobeAltIcon} size="lg" />}
      aria-current={activeTab === 'markets' ? 'page' : undefined} onClick={() => onNavigate('markets')} />
  </nav>;
}
