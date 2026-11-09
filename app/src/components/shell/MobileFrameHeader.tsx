import { Avatar } from '@astryxdesign/core/Avatar';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextInput } from '@astryxdesign/core/TextInput';
import { BellIcon } from '@heroicons/react/24/outline';
import { avatarProps, USER_NAME } from '../../avatars';
import { HomeGreeting } from './HomeGreeting';
import { notifyPrototypeUnavailable } from './PrototypeNotice';
import { openSearch } from './ShellOverlays';
import navStyles from '../../theme/navButton.module.css';
import styles from './MobileFrame.module.css';

export interface MobileFrameHeaderProps {
  isHome: boolean;
  isMonolithDock: boolean;
  isMonolithVoice: boolean;
  /** The recent-activity home (2026-11-07, direct request): the avatar on the left, notifications on the right, no greeting. */
  isRecentHome: boolean;
  isGlowHome: boolean;
  hasAgentPage: boolean;
  onOpenAccounts: () => void;
}

// The shell's fixed header: the avatar, then what each home variant puts beside it.
export function MobileFrameHeader({ isHome, isMonolithDock, isMonolithVoice, isRecentHome, isGlowHome, hasAgentPage, onOpenAccounts }: MobileFrameHeaderProps) {
  return <header className={styles.header} aria-label="Asset search" data-avatar-end={isMonolithDock && !isRecentHome ? '' : undefined}>
    <Button label="Open account menu" variant="ghost" icon={<Avatar {...avatarProps(USER_NAME)} size={isMonolithDock ? 40 : 'medium'} />} isIconOnly onClick={onOpenAccounts} />
    {/* Agent home moves Explore into the dock's menu; the spacer keeps the avatar its own size. */}
    {isRecentHome ? <span className={styles.headerEnd}>
      <IconButton label="Notifications" icon={<Icon icon={BellIcon} size="lg" />} variant="secondary" className={navStyles.navButton} onClick={notifyPrototypeUnavailable} />
    </span>
      : isMonolithVoice ? (isHome ? <HomeGreeting /> : <span aria-hidden="true" />) : isGlowHome ? <span className={styles.headerEnd}>
      <IconButton label="Search" icon={<Icon icon="search" />} variant="ghost" onClick={openSearch} />
    </span>
      : hasAgentPage ? <span aria-hidden="true" />
      : <TextInput label="Search assets" isLabelHidden startIcon="search" value="" placeholder="Search assets" isDisabled />}
  </header>;
}
