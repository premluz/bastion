import { useMemo } from 'react';
import { resolveAssetDetail } from '../../engine/assetDetail';
import { useAssetDetailStore } from '../../engine/stores/assetDetailStore';
import { useFlowStore } from '../../engine/stores/flowStore';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { AssetDetailPage } from './AssetDetailPage';
import { assetMenuActions, AssetTradeActions } from './AssetTradeActions';
import { ROOT_DOCK, type DockContext } from './dockContext';

function useOpenAsset() {
  const assetId = useAssetDetailStore((state) => state.assetId);
  const ledger = useLedgerStore((state) => state.ledger);
  // `ledger` in the deps: the page's position and value change when a trade or send is confirmed under it.
  return useMemo(() => (assetId ? resolveAssetDetail(assetId) : undefined), [assetId, ledger]);
}

/** The dock: while an asset page is open in the monolith dock, its way back and, held, its moves in the +
 *  (not held, Trade beside the way back); else the page
 *  under it's own (the card view's way back, `otherwise`), else the navigation. */
export function useAssetDock(isBackInDock: boolean, otherwise: DockContext | undefined): DockContext {
  const detail = useOpenAsset();
  const isClosing = useAssetDetailStore((state) => state.isClosing);
  const requestClose = useAssetDetailStore((state) => state.requestClose);
  const openFlow = useFlowStore((state) => state.open);
  if (!isBackInDock || !detail || isClosing) return otherwise ?? ROOT_DOCK;
  return { kind: 'back', label: 'Back', onBack: requestClose,
    ...(detail.position ? { menuActions: assetMenuActions(detail.id, openFlow) }
      : { actions: <AssetTradeActions assetId={detail.id} symbol={detail.symbol} /> }) };
}

// The asset page over whatever page opened it (2026-11-06), from the store any asset list writes to. An id nothing can
// price never opens a page (the list that offered it is wrong), so it fails loud instead of showing an empty one.
export function AssetDetailMount({ isBackInDock }: { isBackInDock: boolean }) {
  const assetId = useAssetDetailStore((state) => state.assetId);
  const isClosing = useAssetDetailStore((state) => state.isClosing);
  const requestClose = useAssetDetailStore((state) => state.requestClose);
  const close = useAssetDetailStore((state) => state.close);
  const detail = useOpenAsset();
  if (!assetId) return null;
  if (!detail) throw new Error(`No asset page for "${assetId}": nothing in the prototype prices it.`);
  return <AssetDetailPage key={assetId} detail={detail} isClosing={isClosing} onCloseRequest={requestClose} onClose={close} isBackInDock={isBackInDock} />;
}
