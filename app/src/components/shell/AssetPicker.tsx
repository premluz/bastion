import { useMemo, useState, type MouseEvent } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { SubtleMoney } from '../trail/SubtleMoney';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { CheckIcon, MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import type { AssetDetail } from '../../engine/assetDetail';
import { filterAssets, networksOf } from '../../engine/walletAssets';
import { AssetLogo } from '../nodes/AssetLogo';
import { LinkChips } from '../nodes/LinkChips';
import { formatQuantity, formatUsd } from './assetFormat';
import pressStyles from '../../theme/press.module.css';
import searchStyles from './SearchFlow.module.css';
import styles from './AssetPicker.module.css';

export interface AssetPickerProps {
  assets: AssetDetail[];
  onPick: (asset: AssetDetail) => void;
  /** `held` shows what the user has of each (Send, Trade's "You pay"); `market` shows its price. */
  mode: 'held' | 'market';
  selectedId?: string | undefined;
}

const NETWORK_HREF = '#asset-picker/network/';
const ALL = 'all';

// Choosing an asset (2026-11-06, after the references' Send and Trade pickers): a search field, the networks as chips,
// then the assets — symbol and network, and either what the user holds or what it costs.
export function AssetPicker({ assets, onPick, mode, selectedId }: AssetPickerProps) {
  const [query, setQuery] = useState('');
  const [network, setNetwork] = useState<string | null>(null);
  const networks = useMemo(() => networksOf(assets), [assets]);
  const shown = filterAssets(assets, query, network);
  // LinkChips is a row of links; here a tap only changes the filter (ActionLauncher's own pattern).
  function onNetworkClick(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return;
    const href = event.target.closest('[data-explore-link]')?.getAttribute('data-explore-link');
    if (!href?.startsWith(NETWORK_HREF)) return;
    event.preventDefault();
    const id = href.slice(NETWORK_HREF.length);
    setNetwork(networks.includes(id) ? id : null);
  }
  // The form field and the tabs are the app's own (2026-11-20, direct feedback): search's 48px pill, Explore's tabs.
  return <>
    <TextInput label="Search assets" isLabelHidden placeholder="Search" value={query} onChange={setQuery} hasClear
      startIcon={<Icon icon={MagnifyingGlassIcon} size="sm" />} className={searchStyles.field} />
    <div className={styles.networks} onClick={onNetworkClick}>
      <LinkChips label="Networks" variant="tabs" active={network ?? ALL}
        links={[ALL, ...networks].map((id) => ({ id, label: id === ALL ? 'All' : id, href: `${NETWORK_HREF}${id}` }))} />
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
