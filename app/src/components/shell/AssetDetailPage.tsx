import { useCallback, useLayoutEffect, useRef, useState, type AnimationEvent } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { ArrowLeftIcon, ArrowUpOnSquareIcon, BellIcon, SparklesIcon } from '@heroicons/react/24/outline';
import type { AssetDetail } from '../../engine/assetDetail';
import { useFlowStore } from '../../engine/stores/flowStore';
import { SectionHeading } from '../nodes/SectionHeading';
import { ActivityGroups } from './ActivityGroups';
import { AssetMarketCard } from './AssetMarketCard';
import { AssetPositionCard } from './AssetPositionCard';
import { AssetPriceChart } from './AssetPriceChart';
import { assetMenuActions, AssetTradeActions } from './AssetTradeActions';
import { PREVIEW_HISTORY } from './accountPreviewData';
import { launchOrigin, releaseLaunch, settleLaunch } from './assetLaunch';
import { MonolithActionMenu } from './MonolithActionMenu';
import { notifyPrototypeUnavailable } from './PrototypeNotice';
import navStyles from '../../theme/navButton.module.css';
import styles from './AssetDetailPage.module.css';

export interface AssetDetailPageProps {
  detail: AssetDetail;
  /** Leaving has been asked for: the page plays its exit, then calls onClose. */
  isClosing: boolean;
  onCloseRequest: () => void;
  onClose: () => void;
  /** The way back, and the trade actions, are the dock's (MonolithNavigation, dockContext.ts), so the page has neither. */
  isBackInDock: boolean;
}

// An asset's page (2026-11-06, direct request with references from a trading app): two modes, held and not held. Both
// show the asset, its price and its line, the assistant's take, its market and what it is. Held, it adds the position
// under the take (2026-12-02, direct feedback) and its history; buying and selling sit in the dock either way, and a held
// asset's Send / Receive / Swap in its + (AssetTradeActions). It grows out of the card it was
// opened from and shrinks back into it (apple-design: symmetric paths; AssetDetailPage.module.css).
export function AssetDetailPage({ detail, isClosing, onCloseRequest, onClose, isBackInDock }: AssetDetailPageProps) {
  const history = PREVIEW_HISTORY.filter((entry) => entry.assetId === detail.id);
  const openFlow = useFlowStore((state) => state.open);
  const rootRef = useRef<HTMLDivElement>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const finish = useCallback(() => { releaseLaunch(); onClose(); }, [onClose]);
  // The page grows out of the card it was opened from (assetLaunch.ts): its scale and rise are anchored at that card's
  // centre, measured against the page's own untransformed box (the frame it fills).
  useLayoutEffect(() => {
    const root = rootRef.current, from = launchOrigin();
    const frame = root?.offsetParent?.getBoundingClientRect();
    if (!root || !from || !frame) return;
    root.style.setProperty('--launch-x', `${from.x - frame.left}px`);
    root.style.setProperty('--launch-y', `${from.y - frame.top}px`);
  }, []);
  useLayoutEffect(() => {
    if (!isClosing) return;
    settleLaunch();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
  }, [isClosing, finish]);
  function onAnimationEnd(event: AnimationEvent<HTMLDivElement>) {
    if (isClosing && event.target === event.currentTarget && event.animationName.includes('asset-page-out')) finish();
  }
  return (
    <div ref={rootRef} className={styles.root} data-closing={isClosing} data-back-in-dock={isBackInDock ? '' : undefined} role="dialog"
      aria-label={`${detail.name} details`} onAnimationEnd={onAnimationEnd}>
      <header className={styles.header}>
        {isBackInDock ? <span aria-hidden="true" /> : <IconButton label="Back" icon={<Icon icon={ArrowLeftIcon} size="lg" />} variant="secondary" className={navStyles.navButton} onClick={onCloseRequest} />}
        <span className={styles.headerActions}>
          <IconButton label={`Price alerts for ${detail.symbol}`} icon={<Icon icon={BellIcon} size="lg" />} variant="secondary" className={navStyles.navButton} onClick={notifyPrototypeUnavailable} />
          <IconButton label={`Share ${detail.symbol}`} icon={<Icon icon={ArrowUpOnSquareIcon} size="lg" />} variant="secondary" className={navStyles.navButton} onClick={notifyPrototypeUnavailable} />
        </span>
      </header>
      <div className={styles.body}>
        <AssetPriceChart detail={detail} />
        {detail.insight && <section className={styles.insight} aria-label="Assistant's take">
          <Text type="body" color="secondary">{detail.insight}</Text>
          <Text type="supporting" color="secondary" className={styles.insightSource}>
            <Icon icon={SparklesIcon} size="sm" /> Market insight
          </Text>
        </section>}
        {detail.position && <AssetPositionCard position={detail.position} symbol={detail.symbol} />}
        <AssetMarketCard stats={detail.stats} about={detail.about} />
        {history.length > 0 && <section aria-label="History"><SectionHeading title="History" /><ActivityGroups entries={history} /></section>}
        {!isBackInDock && <div className={styles.tradeBar}>
          {!detail.position && <AssetTradeActions assetId={detail.id} symbol={detail.symbol} />}
          {detail.position && <MonolithActionMenu isOpen={isMenuOpen} onOpenChange={setIsMenuOpen} className={styles.tradeMenu}
            actions={assetMenuActions(detail.id, openFlow)} />}
        </div>}
      </div>
    </div>
  );
}
