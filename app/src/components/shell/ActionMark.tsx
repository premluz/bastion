import type { WalletAction } from '../../engine/actions';
import { AssetLogo } from '../nodes/AssetLogo';
import { ActionIconMark } from './ActionIconMark';
import { PersonInitials } from './HistoryLeading';
import historyStyles from './HistoryItem.module.css';

/** The row's circle: a person's initials, an asset's logo, or the action's icon on a tint, as the initials have. */
export function ActionMark({ action }: { action: WalletAction }) {
  const target = action.target;
  if (target.kind === 'pay' && target.payee.kind === 'person') return <span className={historyStyles.asset}><PersonInitials name={target.payee.name} /></span>;
  if (action.assetId) return <AssetLogo id={action.assetId} />;
  return <ActionIconMark icon={action.icon} />;
}
