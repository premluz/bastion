import { useMemo, useState, type MouseEvent } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Item } from '@astryxdesign/core/Item';
import { Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { ACTION_CATEGORIES, filterByCategory, matchActions, type ActionFilter, type WalletAction } from '../../engine/actions';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { heldAssets, tradableAssets } from '../../engine/walletAssets';
import { AssetLogo } from '../nodes/AssetLogo';
import { LinkChips } from '../nodes/LinkChips';
import { ACTION_ICONS, ACTION_TONES } from './actionIcons';
import { PersonInitials } from './HistoryLeading';
import navStyles from '../../theme/navButton.module.css';
import historyStyles from './HistoryItem.module.css';
import pressStyles from '../../theme/press.module.css';
import searchStyles from './SearchFlow.module.css';
import styles from './ActionsFlow.module.css';

const CATEGORY_HREF = '#actions/category/';

// The actions' landing (2026-11-07, direct feedback with references: "this is not search, this is actions"): the actions
// used most, or what the typed words ask for ("buy aapl", "send ana"), narrowed by kind; the field by the thumb, as search's.
export function ActionLauncher({ onChoose, onClose }: { onChoose: (action: WalletAction) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ActionFilter>('all');
  const ledger = useLedgerStore((state) => state.ledger);
  const assets = useMemo(() => ({ tradable: tradableAssets(), held: heldAssets() }), [ledger]);
  const actions = filterByCategory(matchActions(query, assets), filter);
  const title = !query.trim() ? 'Most used' : actions.length ? 'Results' : `Nothing matches “${query.trim()}”`;
  // LinkChips is a row of links; here a tap only changes the filter (InvestmentsTab's own pattern).
  function onCategoryClick(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return;
    const href = event.target.closest('[data-explore-link]')?.getAttribute('data-explore-link');
    const id = ACTION_CATEGORIES.find((category) => href === `${CATEGORY_HREF}${category.id}`)?.id;
    if (!id) return;
    event.preventDefault();
    setFilter(id);
  }
  return <>
    <div className={searchStyles.results} role="region" aria-label="Actions">
      <section className={searchStyles.section} aria-label={title}>
        <div className={searchStyles.sectionHeader}><Text type="large" weight="medium">{title}</Text></div>
        {actions.map((action) => <Item key={action.id} className={`${searchStyles.row} ${pressStyles.press}`} label={action.label} labelLines={1}
          startContent={<ActionMark action={action} />} onClick={() => onChoose(action)} />)}
      </section>
    </div>
    <div className={styles.kinds} onClick={onCategoryClick}>
      <LinkChips label="Action kinds" variant="tabs" active={filter}
        links={ACTION_CATEGORIES.map((category) => ({ id: category.id, label: category.label, href: `${CATEGORY_HREF}${category.id}` }))} />
    </div>
    <div className={searchStyles.bar}>
      <TextInput label="Search actions" isLabelHidden placeholder="Search actions" value={query} onChange={setQuery} hasClear hasAutoFocus
        startIcon={<Icon icon={MagnifyingGlassIcon} size="sm" />} className={searchStyles.field} />
      <IconButton label="Close actions" variant="secondary" icon={<Icon icon={XMarkIcon} size="lg" />} className={navStyles.navButton} onClick={onClose} />
    </div>
  </>;
}

/** The row's circle: a person's initials, an asset's logo, or the action's icon on a tint, as the initials have. */
function ActionMark({ action }: { action: WalletAction }) {
  const target = action.target;
  if (target.kind === 'pay' && target.payee.kind === 'person') return <span className={historyStyles.asset}><PersonInitials name={target.payee.name} /></span>;
  if (action.assetId) return <AssetLogo id={action.assetId} />;
  return <span className={`${historyStyles.asset} ${styles.mark}`} data-tone={ACTION_TONES[action.icon]}><Icon icon={ACTION_ICONS[action.icon]} size="sm" /></span>;
}
