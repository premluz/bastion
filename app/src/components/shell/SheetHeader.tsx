import { useState, type ReactNode } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Icon } from '@astryxdesign/core/Icon';
import { Heading } from '@astryxdesign/core/Heading';
import { ArrowLeftIcon, XMarkIcon } from '@heroicons/react/24/outline';
import navStyles from '../../theme/navButton.module.css';
import styles from './Sheet.module.css';

export interface SheetHeaderProps {
  title?: string;
  /** The title as a state in progress: 'busy' shimmers until it changes, 'done' settles once, in the success colour. */
  titleState?: 'busy' | 'done';
  // Left affordance — a modern sheet is either a drill-in (back arrow,
  // returns to a previous step within the same flow) or a standalone
  // presentation (close/X, dismisses the whole sheet). Never both: this
  // is the ONE left-side slot, matching iOS/Android's own single-leading-
  // control convention rather than a generic "left content" ReactNode
  // that could accumulate multiple buttons over time.
  leading?: 'back' | 'close' | 'none';
  onLeadingClick?: () => void;
  /** The leading control steps back out of the way (a step that can no longer be left) rather than vanishing. */
  isLeadingReceded?: boolean;
  // Right affordance — "think of modern mobile native patterns": either
  // a primary CTA (a filled checkmark button, e.g. "confirm and advance")
  // or a plain small text button (e.g. "Skip", "Done"), never a generic
  // slot either, so every sheet's header reads consistently rather than
  // each caller inventing its own right-side control.
  trailing?: ReactNode;
}

// The header every Sheet renders (2026-09-16, direct feedback: "header
// comp (left side could be left arrow or close) right side could be
// check btn as main CTA or small button, think of modern mobile native
// patterns"). Deliberately not Astryx's own DialogHeader — that's a
// desktop-dialog header (centered title, close-button-only, actions live
// in a separate LayoutFooter) confirmed via Merlin research to have no
// mobile/CTA-in-header precedent. This is Sheet's own header, built for
// the mobile-native "leading control / title / trailing CTA" row.
interface Title { title: string | undefined; titleState: SheetHeaderProps['titleState'] | undefined }

// A progress title hands over rather than cuts (2026-12-03, direct feedback: "the header could reverse stream and
// Sending… could stream in"): the title on screen is wiped back the way it came, and only then does the next one draw in.
// A plain title, or reduced motion, swaps at once.
function useTitleHandover(next: Title) {
  const [shown, setShown] = useState<Title>(next);
  const isLeaving = shown.title !== next.title;
  const arrive = () => setShown(next);
  if (isLeaving && (!next.titleState || !shown.title || matchMedia('(prefers-reduced-motion: reduce)').matches)) arrive();
  else if (!isLeaving && shown.titleState !== next.titleState) arrive();
  return { shown, isLeaving, arrive };
}

export function SheetHeader({ title: nextTitle, titleState: nextState, leading = 'none', onLeadingClick, isLeadingReceded = false, trailing }: SheetHeaderProps) {
  const handover = useTitleHandover({ title: nextTitle, titleState: nextState });
  const { title, titleState } = handover.shown;
  return (
    <header className={styles.header}>
      <div className={styles.headerSide}>
        {leading !== 'none' && <span className={styles.leading} data-receded={isLeadingReceded ? '' : undefined} inert={isLeadingReceded}>
          <IconButton label={leading === 'back' ? 'Back' : 'Close'} variant="secondary" className={navStyles.navButton}
            icon={<Icon icon={leading === 'back' ? ArrowLeftIcon : XMarkIcon} size="lg" />} {...(onLeadingClick ? { onClick: onLeadingClick } : {})} />
        </span>}
      </div>
      {title && <Heading key={title} level={1} type="display-3" className={styles.headerTitle} data-pane-part="title"
        {...(handover.isLeaving ? { 'data-leaving': '', onAnimationEnd: handover.arrive } : {})}
        {...(titleState ? { 'data-title-state': titleState, 'aria-live': 'polite' as const } : {})}>{title}</Heading>}
      <div className={styles.headerSide} data-align="end">{trailing}</div>
    </header>
  );
}
