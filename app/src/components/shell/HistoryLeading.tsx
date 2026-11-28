import type { ReactNode } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { Avatar } from '@astryxdesign/core/Avatar';
import {
  ArrowsRightLeftIcon, ArrowLeftIcon, ArrowRightIcon, BanknotesIcon, PlusIcon, Squares2X2Icon, PaperAirplaneIcon,
  ShoppingCartIcon, FilmIcon,
} from '@heroicons/react/24/outline';
import type { HistoryCategory, HistoryEntry } from '../../contracts/props/history-item';
import { CoinLogo } from './CoinLogo';
import { avatarProps } from '../../avatars';
import styles from './HistoryItem.module.css';

/** 'avatar': the person's photo, the category's icon, the coin's or merchant's logo. 'direction' (2026-11-07, direct
 *  feedback: the home's activity): which way the money went, and who or where it went — a person's initials (never
 *  their photo), a merchant's logo, money with a plus for a deposit, else an arrow: right for out, left for in. */
export type HistoryLeadingMode = 'avatar' | 'direction';

// Category → icon (2026-09-14) — the contract holds a closed enum, not a
// JSX reference (rule 6); this is the one place that maps it to a real
// heroicon, same separation entry.kind's own trade/interaction fallback
// below already uses. 'shopping' shares ShoppingCartIcon with 'groceries':
// no distinct shopping-bag glyph was worth a second visual in this set.
const CATEGORY_ICONS: Record<HistoryCategory, typeof ArrowsRightLeftIcon> = {
  travel: PaperAirplaneIcon, groceries: ShoppingCartIcon, shopping: ShoppingCartIcon,
  entertainment: FilmIcon, transfer: ArrowsRightLeftIcon, other: Squares2X2Icon,
};

// Astryx's avatar step that equals the accessory circle (--list-accessory-size, 36 px): a larger one is not shrunk by
// HistoryItem.module.css (the avatar sizes itself inline) and showed only its top-left corner.
const ACCESSORY_SIZE = 36;

/** How many tints a person's initials can sit on (HistoryItem.module.css, data-tone). */
const INITIALS_TONES = 4;

/** The same person always gets the same tint (2026-11-07, direct feedback: a subtle colour, not grey, behind initials). */
function initialsTone(name: string): number {
  return [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0) % INITIALS_TONES;
}

/** A person's initials on their tint, filling a list row's circle (the activity rows, the actions' people). */
export function PersonInitials({ name }: { name: string }) {
  return <span className={styles.initials} data-tone={initialsTone(name)}><Avatar name={name} size={ACCESSORY_SIZE} /></span>;
}

/** What fills a history row's circle, and whether it sits on the accessory fill (icons and logos do; photos and initials
 *  bring their own). */
export function historyLeading(entry: HistoryEntry, mode: HistoryLeadingMode): { content: ReactNode; isFilled: boolean } {
  const avatar = entry.avatar;
  if (avatar?.kind === 'logo') return { content: <span className={styles.logo}><img src={avatar.src} alt="" /></span>, isFilled: true };
  if (mode === 'direction') {
    if (avatar?.kind === 'initials') {
      return { content: <PersonInitials name={avatar.name} />, isFilled: false };
    }
    if (entry.kind === 'deposit') return { content: <span className={styles.deposit}><Icon icon={BanknotesIcon} size="md" /><PlusIcon className={styles.depositPlus} /></span>, isFilled: true };
    return { content: <Icon icon={entry.direction === 'in' ? ArrowLeftIcon : ArrowRightIcon} size="md" />, isFilled: true };
  }
  if (avatar?.kind === 'initials') return { content: <Avatar {...avatarProps(avatar.name)} size={ACCESSORY_SIZE} />, isFilled: false };
  if (avatar?.kind === 'category') return { content: <Icon icon={CATEGORY_ICONS[avatar.category]} size="md" />, isFilled: true };
  if (entry.assetId) return { content: <CoinLogo entityId={entry.assetId} label={entry.symbol ?? ''} />, isFilled: false };
  return { content: <Icon icon={entry.kind === 'trade' ? ArrowsRightLeftIcon : Squares2X2Icon} size="md" />, isFilled: true };
}
