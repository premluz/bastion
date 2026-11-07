import { resolveAssetDetail, walletAssetIds, type AssetDetail } from './assetDetail';
import { exploreAssetIds, trendingAssetIds } from './exploreScenes';

// The lists the money journeys pick from (2026-11-06: Search, Send, Trade), all read through the asset page's own
// resolver, so a row and the page it opens never disagree on a price.

function resolveAll(ids: string[]): AssetDetail[] {
  return ids.map((id) => resolveAssetDetail(id)).filter((detail): detail is AssetDetail => detail !== undefined);
}

/** What the user holds, most valuable first (Send's list, Trade's "You pay"). */
export function heldAssets(): AssetDetail[] {
  return resolveAll(walletAssetIds()).sort((a, b) => (b.position?.value ?? 0) - (a.position?.value ?? 0));
}

/** Everything that can be priced: held first, then Explore's listings (Trade's "You receive", Search). */
export function tradableAssets(): AssetDetail[] {
  const held = walletAssetIds();
  return resolveAll([...held, ...exploreAssetIds().filter((id) => !held.includes(id))]);
}

export function trendingAssets(): AssetDetail[] {
  return resolveAll(trendingAssetIds());
}

/** The networks an asset list spans, for its filter chips, in first-seen order. */
export function networksOf(assets: AssetDetail[]): string[] {
  return [...new Set(assets.map((asset) => asset.network).filter((network): network is string => Boolean(network)))];
}

/** Assets whose name or symbol starts a word with the query (case-insensitive), on the chosen network if any. */
export function filterAssets(assets: AssetDetail[], query: string, network: string | null): AssetDetail[] {
  const needle = query.trim().toLowerCase();
  return assets.filter((asset) => (!network || asset.network === network)
    && (!needle || [asset.symbol, ...asset.name.split(/\s+/)].some((word) => word.toLowerCase().startsWith(needle))));
}
