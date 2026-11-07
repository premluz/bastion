import { resolveAssetDetail } from '../../engine/assetDetail';
import type { AssetHomeRow } from '../../engine/assetsHome';
import { ownedAssetsScene } from '../../engine/ownedAssetsScene';
import { useAssetDetailStore } from '../../engine/stores/assetDetailStore';
import { SceneRenderer } from '../../renderer/SceneRenderer';
import { launchFrom } from './assetLaunch';
import { notifyPrototypeUnavailable } from './PrototypeNotice';
import styles from './AssetsHomeList.module.css';

// A row opens its asset's page (2026-11-06; until then rows only hovered, 2026-10-06): the rows' own #owned/<id> links
// never navigate, the page opens over this one instead.
export function AssetsHomeList({ rows }: { rows: AssetHomeRow[] }) {
  const open = useAssetDetailStore((state) => state.open);
  return <div className={styles.list} onClick={(event) => {
    const row = event.target instanceof Element ? event.target.closest('[data-asset-id]') : null;
    const id = row?.getAttribute('data-asset-id');
    if (!row || !id) return;
    event.preventDefault();
    // A holding the prototype cannot price has no page (AssetDetailMount would throw), as on Explore.
    if (!resolveAssetDetail(id)) { notifyPrototypeUnavailable(); return; }
    launchFrom(row);
    open(id);
  }}><SceneRenderer scene={ownedAssetsScene(rows)} /></div>;
}
