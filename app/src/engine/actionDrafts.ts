import type { AssetDetail } from './assetDetail';
import { userAccounts, type Account, type AccountIcon, type Payee } from './actions';
import type { LedgerCommand } from './ledger/commands';
import { CURRENT_ACCOUNT_ID } from './ledger/selectors';

// What an action has become once its other end is known (2026-11-07): who or what the money goes to, where it comes from,
// and the confirmation's fine print. Pure, so the amount and confirmation steps only ever draw it.

/** An end of the transfer as the confirmation draws it: an account or an asset by its icon, a person by their initials. */
export interface DraftParty { name: string; icon?: AccountIcon }

export interface ActionDraft {
  title: string;
  kind: 'pay' | 'transfer' | 'buy' | 'sell';
  to: DraftParty;
  /** Fixed when the action decides it (selling pays out of the asset); otherwise the user picks a source account. */
  from?: DraftParty;
  /** What the amount may not exceed when `from` is fixed. */
  fixedLimit?: number;
  asset?: AssetDetail;
  payee?: Payee;
  /** A transfer's destination account. */
  account?: Account;
}

const usd = (value: number) => `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const quantity = (value: number, symbol: string) => `${value.toLocaleString('en-US', { maximumFractionDigits: 6 })} ${symbol}`;

/** How long a confirmed action plays its send before landing (the scenarios' own pacing). */
export const ACTION_SENDING_MS = 2400;

export function currentAccount(): Account {
  const account = userAccounts().find((candidate) => candidate.id === CURRENT_ACCOUNT_ID);
  if (!account) throw new Error('The ledger has no current account.');
  return account;
}
/** The accounts money can be sent from, the current account first. */
export const sourceAccounts = (): Account[] => userAccounts().filter((account) => account.canSend);
export const partyOf = (account: Account): DraftParty => ({ name: account.name, icon: account.icon });

export function payDraft(payee: Payee): ActionDraft {
  return { title: payee.kind === 'person' ? `Send to ${payee.name}` : `Pay ${payee.name}`, kind: 'pay', to: { name: payee.name }, payee };
}
export function transferDraft(to: Account): ActionDraft {
  return { title: `Transfer to ${to.name}`, kind: 'transfer', to: partyOf(to), account: to };
}
export function tradeDraft(side: 'buy' | 'sell', asset: AssetDetail): ActionDraft {
  const coin: DraftParty = { name: asset.symbol, icon: 'coin' };
  return side === 'buy' ? { title: `Buy ${asset.symbol}`, kind: 'buy', to: coin, asset }
    : { title: `Sell ${asset.symbol}`, kind: 'sell', to: partyOf(currentAccount()), from: coin, fixedLimit: asset.position?.value ?? 0, asset };
}

/** The confirmation's title: the action's own name, as banking apps title it; the two discs under it say who and where. */
export function actionName(draft: ActionDraft): string {
  if (draft.kind === 'pay') return draft.payee?.kind === 'biller' ? 'Pay bill' : 'Send money';
  if (draft.kind === 'transfer') return 'Transfer money';
  return draft.title;
}

/** The confirmation's "Transfer details" rows after From and To, for `amount` dollars. */
export function draftDetails(draft: ActionDraft, amount: number): { label: string; value: string }[] {
  if (draft.asset && (draft.kind === 'buy' || draft.kind === 'sell')) {
    return [{ label: 'Order', value: 'Market' }, { label: 'Price', value: usd(draft.asset.price) },
      { label: draft.kind === 'buy' ? 'You get' : 'You sell', value: `≈ ${quantity(amount / draft.asset.price, draft.asset.symbol)}` },
      { label: 'Fee', value: 'No fee' }];
  }
  const arrives = draft.payee?.kind === 'biller' ? 'Within 1 business day' : 'Instantly';
  return [{ label: 'Arrives', value: arrives }, { label: 'Network fee', value: 'No fee' }];
}

const cents = (dollars: number) => Math.round(dollars * 100);

/** What Confirm runs on the ledger for `amount` dollars from `from` (a sale pays into the current account). */
export function draftCommand(draft: ActionDraft, amount: number, from: Account): LedgerCommand {
  const { asset, payee, account } = draft;
  if ((draft.kind === 'buy' || draft.kind === 'sell') && asset) {
    const priced = { assetId: asset.id, symbol: asset.symbol, price: asset.price };
    return draft.kind === 'buy' ? { type: 'buy', asset: priced, amountCents: cents(amount), from: from.id }
      : { type: 'sell', asset: { ...priced, quantity: amount / asset.price }, to: CURRENT_ACCOUNT_ID };
  }
  if (draft.kind === 'transfer' && account) return { type: 'transfer', from: from.id, to: account.id, amountCents: cents(amount) };
  if (draft.kind === 'pay' && payee) {
    return { type: 'pay', to: { name: payee.name, contactId: payee.id }, amountCents: cents(amount), from: from.id,
      note: payee.kind === 'biller' ? payee.detail : 'Sent with Bastion' };
  }
  throw new Error(`Draft "${draft.title}" is missing what its ${draft.kind} needs.`);
}
