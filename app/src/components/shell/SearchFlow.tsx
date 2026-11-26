import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import type { AssetDetail } from '../../engine/assetDetail';
import { useAssetDetailStore } from '../../engine/stores/assetDetailStore';
import { useFlowStore } from '../../engine/stores/flowStore';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { filterAssets, heldAssets, tradableAssets, trendingAssets } from '../../engine/walletAssets';
import { AssetLogo } from '../nodes/AssetLogo';
import { TrendDelta } from '../nodes/TrendDelta';
import { SubtleMoney } from '../trail/SubtleMoney';
import { formatUsd } from './assetFormat';
import navStyles from '../../theme/navButton.module.css';
import styles from './SearchFlow.module.css';

// Search (2026-11-06, after the references'): before anything is typed, its landing — what was opened lately, what is
// trending, what is held; typing searches every asset the prototype prices. A result opens its asset page under the
// closing search. The field sits at the bottom, by the thumb and the keyboard, with the way out beside it.
export function SearchFlow({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const { recents, remember } = useFlowStore();
  const openAsset = useAssetDetailStore((state) => state.open);
  const ledger = useLedgerStore((state) => state.ledger);
  const all = useMemo(() => tradableAssets(), [ledger]);
  const choose = (asset: AssetDetail) => { remember(asset.id); openAsset(asset.id); onClose(); };
  const recent = recents.map((id) => all.find((asset) => asset.id === id)).filter((asset): asset is AssetDetail => asset !== undefined);
  const results = query.trim() ? filterAssets(all, query, null) : [];
  return <>
    <div className={styles.results} role="region" aria-label="Search results">
      {query.trim() ? <Section title={results.length ? 'Results' : `Nothing matches “${query.trim()}”`} assets={results} onChoose={choose} />
        : <>
          {recent.length > 0 && <Section title="Recents" assets={recent} onChoose={choose}
            action={<Button label="Clear all" variant="ghost" size="sm" onClick={() => useFlowStore.setState({ recents: [] })} />} />}
          <Section title="Trending" assets={trendingAssets()} onChoose={choose} />
          <Section title="Your assets" assets={heldAssets()} onChoose={choose} />
        </>}
    </div>
    <div className={styles.bar}>
      <TextInput label="Search assets" isLabelHidden placeholder="Search assets" value={query} onChange={setQuery} hasClear hasAutoFocus
        startIcon={<Icon icon={MagnifyingGlassIcon} size="sm" />} className={styles.field} />
      <IconButton label="Close search" variant="secondary" icon={<Icon icon={XMarkIcon} size="lg" />} className={navStyles.navButton} onClick={onClose} />
    </div>
  </>;
}

function Section({ title, assets, onChoose, action }: { title: string; assets: AssetDetail[]; onChoose: (asset: AssetDetail) => void; action?: ReactNode }) {
  return <section className={styles.section} aria-label={title}>
    <div className={styles.sectionHeader}><Text type="large" weight="medium">{title}</Text>{action}</div>
    {assets.map((asset) => <Item key={asset.id} className={styles.row} label={asset.name} labelLines={1}
      description={asset.symbol} startContent={<AssetLogo id={asset.id} />} onClick={() => onChoose(asset)}
      endContent={<span className={styles.figures}>
        <Text type="body" hasTabularNumbers><SubtleMoney text={formatUsd(asset.price)} /></Text>
        <TrendDelta value={asset.dayChangePercent} />
      </span>} />)}
  </section>;
}
