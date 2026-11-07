import walletsJson from '../../universe/wallets.json';
import profilesJson from '../../universe/assetProfiles.json';
import { AssetRowPropsSchema } from '../contracts/props/asset-row';
import { ProminentAssetCardPropsSchema } from '../contracts/props/prominent-asset-card';
import { resolveEntityDetail } from './entityDetail';
import { exploreAssetProps } from './exploreScenes';

// An asset's own page (2026-11-06, direct request with references): one asset, read from wherever the prototype holds it —
// the wallet (what the user owns, at what cost), the universe (its live price), Explore (its listing: price, market cap,
// volume) and its profile (what it is, and the assistant's line on it). Owned or not decides the page's mode.

interface WalletRecord { holdings: { entityId: string; quantity: number; costBasis: number }[] }
interface AssetProfile { name?: string; about?: string; network?: string; marketCap?: string; volume?: string; insight?: string }

const holdings = Object.values(walletsJson as Record<string, WalletRecord>)[0]?.holdings ?? [];
const profiles = profilesJson as Record<string, AssetProfile>;

export interface AssetPosition {
  quantity: number;
  value: number;
  /** What the holding cost in total, and its gain since (the cost basis is per unit, as the wallet records it). */
  cost: number;
  returnAbs: number;
  returnPercent: number;
  todayAbs: number;
  averageCost: number;
}

export interface AssetDetail {
  id: string;
  name: string;
  symbol: string;
  price: number;
  dayChangePercent: number;
  /** Present only when the user holds it: the page's owned mode. */
  position?: AssetPosition;
  stats: { label: string; value: string }[];
  /** The chain it lives on, when known (the pickers' second line). */
  network?: string;
  about?: string;
  insight?: string;
  /** Traded in the last 24 hours, for the trade bar's line. */
  volume?: string;
}

/** What the wallet holds, in its own order: the pickers' list (Send, Trade). */
export function walletAssetIds(): string[] {
  return holdings.map((holding) => holding.entityId);
}

export function parseMoney(text: string): number | undefined {
  const value = Number(text.replace(/[$,\s]/g, ''));
  return text.trim() !== '' && Number.isFinite(value) ? value : undefined;
}

function listing(id: string) {
  const nodes = exploreAssetProps(id);
  const row = nodes.map((props) => AssetRowPropsSchema.safeParse(props)).find((result) => result.success)?.data;
  const card = nodes.map((props) => ProminentAssetCardPropsSchema.safeParse(props)).find((result) => result.success)?.data;
  return { row, card };
}

function positionFor(id: string, price: number, dayChangePercent: number): AssetPosition | undefined {
  const holding = holdings.find((candidate) => candidate.entityId === id);
  if (!holding) return undefined;
  const value = holding.quantity * price;
  const cost = holding.quantity * holding.costBasis;
  const previousValue = value / (1 + dayChangePercent / 100);
  return { quantity: holding.quantity, value, cost, returnAbs: value - cost, returnPercent: cost ? ((value - cost) / cost) * 100 : 0,
    todayAbs: value - previousValue, averageCost: holding.costBasis };
}

/** The asset behind `id`, or undefined when nothing in the prototype knows its price. */
export function resolveAssetDetail(id: string): AssetDetail | undefined {
  const entity = resolveEntityDetail(id);
  const known = entity?.isUniverseEntity ? entity : undefined;
  const { row, card } = listing(id);
  const profile = profiles[id] ?? {};
  const price = known?.primaryLatest ?? (row ? parseMoney(row.value) : undefined) ?? (card?.price ? parseMoney(card.price) : undefined);
  if (price === undefined) return undefined;
  const previous = known?.primaryLatest !== undefined && known.deltaRecent !== undefined ? known.primaryLatest - known.deltaRecent : undefined;
  const dayChangePercent = previous ? ((price - previous) / previous) * 100 : row?.deltaPercent ?? card?.deltaPercent ?? 0;
  const symbol = String(known?.attributes.find((attribute) => attribute.label === 'Symbol')?.value ?? row?.symbol ?? card?.symbol ?? id.toUpperCase());
  const network = profile.network ?? String(known?.attributes.find((attribute) => attribute.label === 'Network')?.value ?? '');
  const marketCap = profile.marketCap ?? row?.marketCap;
  const volume = profile.volume ?? (row?.volume || undefined);
  const stats = [['Market cap', marketCap], ['24h volume', volume], ['Network', network]]
    .filter((entry): entry is [string, string] => Boolean(entry[1])).map(([label, value]) => ({ label, value }));
  const position = positionFor(id, price, dayChangePercent);
  return { id, name: known?.name ?? profile.name ?? row?.name ?? symbol, symbol, price, dayChangePercent, stats,
    ...(position ? { position } : {}), ...(network ? { network } : {}), ...(profile.about ? { about: profile.about } : {}),
    ...(profile.insight ? { insight: profile.insight } : {}), ...(volume ? { volume } : {}) };
}
