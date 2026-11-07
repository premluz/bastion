import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { BuildingLibraryIcon, CurrencyDollarIcon, DocumentTextIcon, HomeIcon, WalletIcon } from '@heroicons/react/24/outline';
import { ACCOUNTS, PAYEES, type AccountIcon, type ActionTarget } from '../../engine/actions';
import { CURRENT_ACCOUNT, payDraft, tradeDraft, transferDraft, type ActionDraft } from '../../engine/actionDrafts';
import { heldAssets, tradableAssets } from '../../engine/walletAssets';
import { AssetPicker } from './AssetPicker';
import { FlowStep } from './FlowLayer';
import { PersonInitials } from './HistoryLeading';
import historyStyles from './HistoryItem.module.css';
import pressStyles from '../../theme/press.module.css';
import searchStyles from './SearchFlow.module.css';

const ACCOUNT_ICONS: Record<AccountIcon, typeof WalletIcon> = { wallet: WalletIcon, house: HomeIcon, coin: CurrencyDollarIcon };
const usd = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export type PickTarget = Extract<ActionTarget, { kind: 'pick-payee' | 'pick-account' | 'pick-asset' }>;

// An action that still needs its other end (2026-11-07): who to send to, which bill, which account, which asset. Picking
// one turns the action into a draft for the amount step.
export function ActionPickStep({ target, onPick, onBack }: { target: PickTarget; onPick: (draft: ActionDraft) => void; onBack: () => void }) {
  if (target.kind === 'pick-asset') {
    const isBuy = target.side === 'buy';
    return <FlowStep header={{ title: isBuy ? 'Buy' : 'Sell', leading: 'back', onLeadingClick: onBack }}>
      <AssetPicker assets={isBuy ? tradableAssets() : heldAssets()} mode={isBuy ? 'market' : 'held'} onPick={(asset) => onPick(tradeDraft(target.side, asset))} />
    </FlowStep>;
  }
  const isAccounts = target.kind === 'pick-account';
  const title = isAccounts ? 'Transfer to' : target.payees === 'person' ? 'Send to' : 'Pay a bill';
  return <FlowStep header={{ title, leading: 'back', onLeadingClick: onBack }}>
    <section className={searchStyles.section} aria-label={title}>
      {isAccounts ? ACCOUNTS.filter((account) => account.id !== CURRENT_ACCOUNT.id).map((account) => <Item key={account.id}
        className={`${searchStyles.row} ${pressStyles.press}`} label={account.name} description={usd(account.balance)} onClick={() => onPick(transferDraft(account))}
        startContent={<span className={historyStyles.asset} data-icon=""><Icon icon={ACCOUNT_ICONS[account.icon]} size="sm" /></span>} />)
        : PAYEES.filter((payee) => payee.kind === target.payees).map((payee) => <Item key={payee.id} className={`${searchStyles.row} ${pressStyles.press}`}
          label={payee.name} description={payee.detail} onClick={() => onPick(payDraft(payee))}
          startContent={payee.kind === 'person' ? <span className={historyStyles.asset}><PersonInitials name={payee.name} /></span>
            : <span className={historyStyles.asset} data-icon=""><Icon icon={payee.id === 'council' ? BuildingLibraryIcon : DocumentTextIcon} size="sm" /></span>} />)}
    </section>
  </FlowStep>;
}
