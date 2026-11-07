import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { notifyPrototypeUnavailable } from '../shell/PrototypeNotice';
import styles from './ExploreComponents.module.css';

// The eyebrow section heading with its chevron link ("Trending >", "Perps >"), one
// markup for Explore's content groups and the wallet's Activity (2026-10-12, direct
// feedback: Activity styled like Trending/Perps). The destinations don't exist yet,
// so the link says so rather than looking clickable and doing nothing.
// `size="title"` (2026-10-23, direct feedback, attention home): a sentence-case title instead
// of the eyebrow, optionally with a count badge after it.
// `onSelect` (2026-11-07, direct feedback: the home's "Transactions >") is a destination that exists, so the link goes
// there instead of the notice. `hasChevron` without a link: the chevron alone, for a title on a card that is itself the
// link (the home's Money and Investments cards), the same look with nothing of its own to press.
export interface SectionHeadingProps {
  title: string;
  href?: string;
  onSelect?: () => void;
  hasChevron?: boolean;
  size?: 'eyebrow' | 'title';
  count?: number;
}

export function SectionHeading({ title, href, onSelect, hasChevron = false, size = 'eyebrow', count }: SectionHeadingProps) {
  const chevron = <Icon icon={ChevronRightIcon} size="sm" />;
  return <h2 className={styles.heading} data-size={size} {...(size === 'eyebrow' ? { 'data-eyebrow': '' } : {})}>{href || onSelect ? <Button label={title}
      {...(href ? { href, 'data-explore-link': href } : {})}
      onClick={(event) => { event.preventDefault(); if (onSelect) onSelect(); else notifyPrototypeUnavailable(); }}
      variant="ghost" className={styles.headingLink} endContent={chevron} />
      : hasChevron ? <span className={styles.headingStatic}>{title}{chevron}</span> : title}
      {count !== undefined && <Badge label={count} variant="orange" className={styles.headingCount} />}</h2>;
}
