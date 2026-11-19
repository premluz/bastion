import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { openSearch } from './ShellOverlays';
import pillStyles from './PillNavigation.module.css';
import styles from './MonolithSearchButton.module.css';

// Not labelled plain "Search": the Aura themes hide that label (aura.css, the header's search). The tabs dock's right-hand button (2026-11-15, direct request with a mock): search, where the + was. The quick actions it
// held now open by holding the Home/Explore pill (MonolithTabs).
export function MonolithSearchButton({ className }: { className?: string | undefined }) {
  return <IconButton label="Open search" variant="secondary" onClick={openSearch}
    className={`${pillStyles.toggle} ${styles.root}${className ? ` ${className}` : ''}`} icon={<Icon icon={MagnifyingGlassIcon} size="lg" />} />;
}
