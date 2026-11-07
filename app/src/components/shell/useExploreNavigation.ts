import { useState, type MouseEvent } from 'react';
import { resolveAssetDetail } from '../../engine/assetDetail';
import { resolveExploreScene } from '../../engine/exploreScenes';
import { useAssetDetailStore } from '../../engine/stores/assetDetailStore';
import { launchFrom } from './assetLaunch';
import { notifyPrototypeUnavailable } from './PrototypeNotice';

export function useExploreNavigation() {
  const [category, setCategory] = useState('all');
  const [perps, setPerps] = useState('stocks');
  const [route, setRoute] = useState('');
  const openAsset = useAssetDetailStore((state) => state.open);
  function onClick(event: MouseEvent<HTMLElement>) {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('[data-explore-link]');
    const href = link?.getAttribute('data-explore-link');
    if (!href?.startsWith('#explore/')) return;
    event.preventDefault();
    const [, kind, id] = href.split('/');
    if (kind === 'category' && id) { setCategory(id); setRoute(''); }
    else if (kind === 'perps' && id) setPerps(id);
    // An asset opens its page (2026-11-06) when the prototype can price it; an earn listing (an APY, no price) cannot yet.
    else if (kind === 'asset' && id && link && resolveAssetDetail(id)) { launchFrom(link); openAsset(id); }
    else notifyPrototypeUnavailable();
  }
  return { scene: resolveExploreScene(category, perps, route), onClick };
}
