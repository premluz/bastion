import { useMemo } from 'react';
import { resolveAssetDetail } from '../../engine/assetDetail';
import { useAssetDetailStore } from '../../engine/stores/assetDetailStore';
import { AssetDetailPage } from './AssetDetailPage';
import { AssetTradeActions } from './AssetTradeActions';
import { ROOT_DOCK, type DockContext } from './dockContext';

function useOpenAsset() {
  const assetId = useAssetDetailStore((state) => state.assetId);
  return useMemo(() => (assetId ? resolveAssetDetail(assetId) : undefined), [assetId]);
}

/** The dock: while an asset page is open in the monolith dock, its way back and its trade actions beside it; else the page
 *  under it's own (the card view's way back, `otherwise`), else the navigation. */
export function useAssetDock(isBackInDock: boolean, otherwise: DockContext | undefined): DockContext {
  const detail = useOpenAsset();
  const isClosing = useAssetDetailStore((state) => state.isClosing);
  const requestClose = useAssetDetailStore((state) => state.requestClose);
  if (!isBackInDock || !detail || isClosing) return otherwise ?? ROOT_DOCK;
  return { kind: 'back', label: 'Back', onBack: requestClose,
    actions: <AssetTradeActions assetId={detail.id} isOwned={Boolean(detail.position)} symbol={detail.symbol} volume={detail.volume} /> };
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
