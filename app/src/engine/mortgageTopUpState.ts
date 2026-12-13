import { resolveAssetDetail } from './assetDetail';
import { parseConfirmation } from './voiceConfirmation';

// Mortgage cover (2026-10-09, reframed 2026-12-07, direct request: "not quite realistic"): the mortgage is a direct debit
// from Spending on Friday, and Spending will not hold enough. The assistant warns ahead and the user chooses what to give
// up to cover it — Saving's yield or part of their ETH — a choice only they can make. Figures are authored demo values
// mirroring the ledger seed (universe/ledgerSeed.json cashCents, universe/wallets.json): Spending $1,024.11, Saving the
// stablecoins ($2,451.34, the USDT it moves from 1,850), ETH 1.2 units.
const ETH_ID = 'eth';
const ETH_UNITS = 1.2;
const CENTS_PER_DOLLAR = 100;
export function ethPrice(): number {
  const price = resolveAssetDetail(ETH_ID)?.price;
  if (price === undefined) throw new Error('Mortgage cover: the universe has no ETH price to sell at.');
  return price;
}
export const TOP_UP_DEMO = {
  repaymentCents: 124000, spendingCents: 102411, sendingMs: 3000, savingAccountId: 'usdt', ethId: ETH_ID,
  sources: { saving: { label: 'Saving', balanceCents: 185000 }, eth: { label: 'ETH', balanceCents: Math.floor(ETH_UNITS * ethPrice() * CENTS_PER_DOLLAR) } },
} as const;
/** What Spending lacks on Friday; the cover rounds it up to a whole dollar, as a person would move it. */
export const shortfallCents = TOP_UP_DEMO.repaymentCents - TOP_UP_DEMO.spendingCents;
export const coverCents = Math.ceil(shortfallCents / CENTS_PER_DOLLAR) * CENTS_PER_DOLLAR;

export type TopUpSource = keyof typeof TOP_UP_DEMO.sources;
export type TopUpStage = 'checking' | 'options' | 'review' | 'editing' | 'sending' | 'sent' | 'cancelled';
/** `fromAlert`: opened from the home's alert card (2026-10-31), which has already said what is wrong — the flow starts at its
 *  question, with no checking and no explanation. Asked in the chat, it starts by checking, as before. */
export interface TopUpRequest { kind: 'mortgage-top-up'; fromAlert?: boolean }
export interface TopUpState {
  stage: TopUpStage; step: number; dueAt: number; source: TopUpSource | null;
  amountCents: number; draftAmount: string; purpose: string; draftPurpose: string; error: string;
}
export type TopUpAction = { type: 'source'; value: TopUpSource; advance?: boolean }
  | { type: 'continue' | 'accept' | 'edit' | 'save' | 'cancel' }
  | { type: 'change'; field: 'amount' | 'purpose'; value: string };

export const isSource = (value: string): value is TopUpSource => value in TOP_UP_DEMO.sources;
const dollars = (cents: number) => (cents / 100).toFixed(2);

// Speech engines write "top-up", "top up", "topup" and mishear "up" as "of",
// so any action word beside "mortgage" counts; "mortgage" alone (a question
// about it) does not.
export function parseTopUpRequest(text: string): TopUpRequest | null {
  return /\bmortgage\b/i.test(text) && /\b(top|topup|top-up|up|of|cover|fund|short|pay|repay|add|deposit|transfer|move|put)\b/i.test(text) ? { kind: 'mortgage-top-up' } : null;
}

const PURPOSE = 'Friday’s mortgage payment';

export function createTopUpState(now: number, firstStepMs: number, fromAlert = false): TopUpState {
  return { stage: fromAlert ? 'options' : 'checking', step: 0, dueAt: fromAlert ? 0 : now + firstStepMs, source: null, amountCents: coverCents,
    draftAmount: dollars(coverCents), purpose: PURPOSE, draftPurpose: PURPOSE, error: '' };
}

export function topUpDraftError(amount: string, source: TopUpSource | null): string {
  if (!/^\d+(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) return 'Enter a positive amount with up to two decimal places.';
  if (source && Math.round(Number(amount) * 100) > TOP_UP_DEMO.sources[source].balanceCents) return `Your ${TOP_UP_DEMO.sources[source].label} can’t cover that.`;
  return '';
}

export function applyTopUpAction(state: TopUpState, action: TopUpAction, now: number): TopUpState {
  if (state.stage === 'sent' || state.stage === 'cancelled') return state;
  if (action.type === 'cancel') return { ...state, stage: 'cancelled', dueAt: 0, error: '' };
  if (state.stage === 'options') {
    if (action.type === 'source' && isSource(action.value)) {
      const chosen = { ...state, source: action.value, error: '' };
      return action.advance ? { ...chosen, stage: 'review' } : chosen;
    }
    if (action.type === 'continue') return state.source ? { ...state, stage: 'review', error: '' }
      : { ...state, error: 'Choose how to cover it before continuing.' };
    return state;
  }
  if (state.stage === 'review') {
    if (action.type === 'accept') return { ...state, stage: 'sending', dueAt: now + TOP_UP_DEMO.sendingMs };
    if (action.type === 'edit') return { ...state, stage: 'editing', draftAmount: dollars(state.amountCents), draftPurpose: state.purpose };
    return state;
  }
  if (state.stage === 'editing') {
    if (action.type === 'change') {
      const draftAmount = action.field === 'amount' ? action.value : state.draftAmount;
      return { ...state, draftAmount, draftPurpose: action.field === 'purpose' ? action.value : state.draftPurpose, error: topUpDraftError(draftAmount, state.source) };
    }
    if (action.type === 'save' && !topUpDraftError(state.draftAmount, state.source))
      return { ...state, stage: 'review', amountCents: Math.round(Number(state.draftAmount) * 100), purpose: state.draftPurpose, error: '' };
  }
  return state;
}

/** stepDurations: the checking trail's step lengths, in order. */
export function tickTopUp(state: TopUpState, now: number, stepDurations: readonly number[]): TopUpState {
  if (state.stage === 'sending') return now < state.dueAt ? state : { ...state, stage: 'sent', dueAt: 0 };
  if (state.stage !== 'checking' || now < state.dueAt) return state;
  const next = stepDurations[state.step + 1];
  return next === undefined ? { ...state, stage: 'options', dueAt: 0 } : { ...state, step: state.step + 1, dueAt: now + next };
}

export const isTopUpWaiting = (state: TopUpState) => state.stage === 'checking' || state.stage === 'sending';
export const isTopUpFinished = (state: TopUpState) => state.stage === 'sent' || state.stage === 'cancelled';

// Spoken answers: which source, or a yes/no on the review.
export function parseTopUpVoice(text: string, state: TopUpState): TopUpAction | null {
  if (state.stage === 'options') {
    const saving = /\b(saving|savings|usdc|usdt|stable(?:coin)?s?)\b/i.test(text);
    const eth = /\b(eth|ether|ethereum|sell)\b/i.test(text);
    if (saving !== eth) return { type: 'source', value: saving ? 'saving' : 'eth', advance: true };
    return null;
  }
  if (state.stage === 'review') {
    const answer = parseConfirmation(text);
    if (answer) return { type: answer === 'confirm' ? 'accept' : 'cancel' };
  }
  return null;
}
