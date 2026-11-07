import { useMemo, useState } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { SubtleMoney } from '../trail/SubtleMoney';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { CheckIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import type { AssetDetail } from '../../engine/assetDetail';
import { filterAssets, networksOf } from '../../engine/walletAssets';
import { AssetLogo } from '../nodes/AssetLogo';
import { formatQuantity, formatUsd } from './assetFormat';
import pressStyles from '../../theme/press.module.css';
import styles from './AssetPicker.module.css';

export interface AssetPickerProps {
  assets: AssetDetail[];
  onPick: (asset: AssetDetail) => void;
  /** `held` shows what the user has of each (Send, Trade's "You pay"); `market` shows its price. */
  mode: 'held' | 'market';
  selectedId?: string | undefined;
}

// Choosing an asset (2026-11-06, after the references' Send and Trade pickers): a search field, the networks as chips,
// then the assets — symbol and network, and either what the user holds or what it costs.
export function AssetPicker({ assets, onPick, mode, selectedId }: AssetPickerProps) {
  const [query, setQuery] = useState('');
  const [network, setNetwork] = useState<string | null>(null);
  const networks = useMemo(() => networksOf(assets), [assets]);
  const shown = filterAssets(assets, query, network);
  return <>
    <TextInput label="Search assets" isLabelHidden placeholder="Search" value={query} onChange={setQuery} hasClear
      startIcon={<Icon icon={MagnifyingGlassIcon} size="sm" />} />
    <div className={styles.chips} role="group" aria-label="Networks">
      {[null, ...networks].map((candidate) => <ToggleButton key={candidate ?? 'all'} label={candidate ?? 'All'} size="sm"
        className={styles.chip} isPressed={network === candidate} onPressedChange={() => setNetwork(candidate)} />)}
    </div>
    <div className={styles.list}>
      {shown.length === 0 && <Text type="body" color="secondary" className={styles.empty}>No assets match “{query}”.</Text>}
      {shown.map((asset) => <Item key={asset.id} className={`${styles.row} ${pressStyles.press}`} label={asset.symbol} labelLines={1}
        description={mode === 'held' && asset.position ? formatQuantity(asset.position.quantity, asset.symbol) : asset.name}
        startContent={<AssetLogo id={asset.id} />} onClick={() => onPick(asset)}
        endContent={<span className={styles.end}>
          <span className={styles.figures}>
            <Text type="body" hasTabularNumbers><SubtleMoney text={formatUsd(mode === 'held' && asset.position ? asset.position.value : asset.price)} /></Text>
            {asset.network && <Text type="supporting" color="secondary">{asset.network}</Text>}
          </span>
          {asset.id === selectedId && <Icon icon={CheckIcon} size="sm" aria-label="Selected" />}
        </span>} />)}
    </div>
  </>;
}
