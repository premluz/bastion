import { useFlowStore, type FlowKind } from '../../engine/stores/flowStore';
import { AccountsFlow } from './AccountsFlow';
import { ActionsFlow } from './ActionsFlow';
import { AddCashFlow } from './AddCashFlow';
import { AssetDetailMount } from './AssetDetailMount';
import { FlowLayer } from './FlowLayer';
import { ReceiveFlow } from './ReceiveFlow';
import { SearchFlow } from './SearchFlow';
import { SendFlow } from './SendFlow';
import { TradeFlow } from './TradeFlow';

export { useAssetDock } from './AssetDetailMount';
/** Opens search (the header's search button, the navigation's Search). */
export const openSearch = () => useFlowStore.getState().open('search');

const FLOW_LABELS: Record<FlowKind, string> = { search: 'Search', actions: 'Actions', send: 'Send', receive: 'Receive', 'add-cash': 'Add cash', trade: 'Trade', accounts: 'Accounts' };

// What opens over the app's pages (2026-11-06): an asset's page, and above it — dock included — a money journey or search.
export function ShellOverlays({ isBackInDock }: { isBackInDock: boolean }) {
  const { flow, params, isClosing, requestClose, close } = useFlowStore();
  return <>
    <AssetDetailMount isBackInDock={isBackInDock} />
    {flow && <FlowLayer key={flow} aria-label={FLOW_LABELS[flow]} isClosing={isClosing} onExited={close} onDismiss={requestClose}>
      {flow === 'search' ? <SearchFlow onClose={requestClose} />
        : flow === 'actions' ? <ActionsFlow onClose={requestClose} {...(params.action ? { initial: params.action } : {})} />
        : flow === 'send' ? <SendFlow assetId={params.assetId} onClose={requestClose} />
        : flow === 'receive' ? <ReceiveFlow onClose={requestClose} />
        : flow === 'add-cash' ? <AddCashFlow onClose={requestClose} />
        : flow === 'accounts' ? <AccountsFlow onClose={requestClose} {...(params.accountId ? { accountId: params.accountId } : {})} />
        : <TradeFlow params={params} onClose={requestClose} />}
    </FlowLayer>}
  </>;
}
