import type { AssetDetail } from './assetDetail';
import { CONTACTS } from './ledger/seed';
import { CURRENT_ACCOUNT_ID, MORTGAGE_ACCOUNT_ID, accountCents } from './ledger/selectors';
import { currentLedger } from './stores/ledgerStore';

// Actions (2026-11-07, direct feedback with references): not a search of the app but of what the user can do — send,
// transfer, pay, add, buy — each a short journey ending on a confirmation, whose Confirm runs on the simulated ledger (CLAUDE.md §1).

export type ActionCategory = 'move' | 'pay' | 'invest';
/** The pictures an action can carry; the shell maps each to its icon. */
export type ActionIcon = 'send' | 'transfer' | 'add' | 'bill' | 'receive' | 'buy' | 'sell' | 'trade';
export type AccountIcon = 'wallet' | 'house' | 'coin';

/** One of the user's own accounts: money comes from it, or moves into it. */
export interface Account { id: string; name: string; icon: AccountIcon; balance: number; canSend: boolean }
/** Someone or something on the far end of a payment: a person (their initials) or a biller. */
export interface Payee { id: string; name: string; kind: 'person' | 'biller'; detail: string }

export type ActionTarget =
  | { kind: 'pick-payee'; payees: 'person' | 'biller' }
  | { kind: 'pick-account' }
  | { kind: 'pick-asset'; side: 'buy' | 'sell' }
  | { kind: 'pay'; payee: Payee }
  | { kind: 'transfer'; to: Account }
  | { kind: 'trade'; side: 'buy' | 'sell'; asset: AssetDetail }
  | { kind: 'swap'; asset: AssetDetail }
  | { kind: 'flow'; flow: 'add-cash' | 'receive' | 'trade' };

export interface WalletAction { id: string; label: string; category: ActionCategory; icon: ActionIcon; target: ActionTarget; assetId?: string }

export const ACTION_CATEGORIES = [
  { id: 'all', label: 'All' }, { id: 'move', label: 'Move money' }, { id: 'pay', label: 'Send and pay' }, { id: 'invest', label: 'Invest' },
] as const;
export type ActionFilter = (typeof ACTION_CATEGORIES)[number]['id'];

// The prototype's people and accounts: the transactions' and scenarios' own names, so every surface agrees.
const ACCOUNT_LIST: readonly Omit<Account, 'balance'>[] = [
  { id: CURRENT_ACCOUNT_ID, name: 'Current account', icon: 'wallet', canSend: true },
  { id: 'usdc', name: 'USDC', icon: 'coin', canSend: true },
  { id: MORTGAGE_ACCOUNT_ID, name: 'Mortgage account', icon: 'house', canSend: false },
];
/** The user's accounts with what each holds now, read from the ledger (2026-11-20). */
export const userAccounts = (): Account[] => ACCOUNT_LIST.map((account) => ({ ...account, balance: accountCents(currentLedger(), account.id) / 100 }));
/** Everyone the user has paid or can pay (universe/contacts.json). */
export const PAYEES: readonly Payee[] = Object.values(CONTACTS).map(({ id, name, kind, detail }) => ({ id, name, kind, detail }));

/** Before anything is typed: the actions used most, in that order. */
export const MOST_USED: readonly WalletAction[] = [
  { id: 'send', label: 'Send money', category: 'pay', icon: 'send', target: { kind: 'pick-payee', payees: 'person' } },
  { id: 'transfer', label: 'Transfer between accounts', category: 'move', icon: 'transfer', target: { kind: 'pick-account' } },
  { id: 'add-money', label: 'Add money', category: 'move', icon: 'add', target: { kind: 'flow', flow: 'add-cash' } },
  { id: 'pay-bill', label: 'Pay a bill', category: 'pay', icon: 'bill', target: { kind: 'pick-payee', payees: 'biller' } },
  { id: 'buy', label: 'Buy', category: 'invest', icon: 'buy', target: { kind: 'pick-asset', side: 'buy' } },
  { id: 'sell', label: 'Sell', category: 'invest', icon: 'sell', target: { kind: 'pick-asset', side: 'sell' } },
  { id: 'receive', label: 'Receive', category: 'move', icon: 'receive', target: { kind: 'flow', flow: 'receive' } },
  { id: 'trade', label: 'Swap assets', category: 'invest', icon: 'trade', target: { kind: 'flow', flow: 'trade' } },
];

const MAX_RESULTS = 6;
const startsWords = (text: string, needle: string) => text.toLowerCase().split(/\s+/).some((word) => word.startsWith(needle));

export const payAction = (payee: Payee): WalletAction => ({ id: `pay-${payee.id}`, label: payee.kind === 'person' ? `Send to ${payee.name}` : `Pay ${payee.name}`,
  category: 'pay', icon: payee.kind === 'person' ? 'send' : 'bill', target: { kind: 'pay', payee } });
export const transferAction = (to: Account): WalletAction => ({ id: `transfer-${to.id}`, label: `Transfer to ${to.name}`, category: 'move', icon: 'transfer',
  target: { kind: 'transfer', to } });
export const tradeAction = (side: 'buy' | 'sell', asset: AssetDetail): WalletAction => ({ id: `${side}-${asset.id}`,
  label: `${side === 'buy' ? 'Buy' : 'Sell'} ${asset.symbol}`, category: 'invest', icon: side, target: { kind: 'trade', side, asset }, assetId: asset.id });

// "send" is to people; "pay" puts the bills first, then the people.
const VERBS = { buy: 'buy', sell: 'sell', swap: 'swap', send: 'send', pay: 'pay', transfer: 'transfer', move: 'transfer' } as const;

export const swapAction = (asset: AssetDetail): WalletAction => ({ id: `swap-${asset.id}`, label: `Swap ${asset.symbol}`, category: 'invest',
  icon: 'trade', target: { kind: 'swap', asset }, assetId: asset.id });

/** What a typed query offers: a verb narrows to its own kind ("buy aapl", "send ana"); anything else matches names. A verb
 *  counts once a space follows it (2026-11-07, direct feedback): "swap" alone is still the Swap assets action, "swap "
 *  lists what can be swapped, and "swap eth" narrows it. */
export function matchActions(query: string, assets: { tradable: AssetDetail[]; held: AssetDetail[] }): WalletAction[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...MOST_USED];
  const hasVerbSpace = /^\s*\S+\s/.test(query);
  const verb = hasVerbSpace ? VERBS[words[0] as keyof typeof VERBS] as (typeof VERBS)[keyof typeof VERBS] | undefined : undefined;
  const rest = (verb ? words.slice(1) : words).join(' ');
  const matches = (text: string) => !rest || text.toLowerCase().startsWith(rest) || startsWords(text, rest);
  const assetMatches = (asset: AssetDetail) => matches(asset.symbol) || matches(asset.name);
  const payees = PAYEES.filter((payee) => matches(payee.name));
  const people = payees.filter((payee) => payee.kind === 'person').map(payAction);
  const billers = payees.filter((payee) => payee.kind === 'biller').map(payAction);
  const accounts = userAccounts().filter((account) => account.id !== CURRENT_ACCOUNT_ID && matches(account.name)).map(transferAction);
  const buys = assets.tradable.filter(assetMatches).map((asset) => tradeAction('buy', asset));
  const sells = assets.held.filter(assetMatches).map((asset) => tradeAction('sell', asset));
  const swaps = assets.held.filter(assetMatches).map(swapAction);
  const found = verb === 'buy' ? buys : verb === 'sell' ? sells : verb === 'swap' ? swaps : verb === 'send' ? people : verb === 'pay' ? [...billers, ...people]
    : verb === 'transfer' ? accounts : [...MOST_USED.filter((action) => matches(action.label)), ...people, ...billers, ...accounts, ...buys];
  return found.slice(0, MAX_RESULTS);
}

/** The journey an action hands over to when it has one of its own (Add money, Receive, Swap); null when Actions runs it. */
export function ownJourney(target: ActionTarget): { flow: 'add-cash' | 'receive' | 'trade'; assetId?: string } | null {
  if (target.kind === 'flow') return { flow: target.flow };
  if (target.kind === 'swap') return { flow: 'trade', assetId: target.asset.id };
  return null;
}

export function filterByCategory(actions: readonly WalletAction[], filter: ActionFilter): WalletAction[] {
  return actions.filter((action) => filter === 'all' || action.category === filter);
}
