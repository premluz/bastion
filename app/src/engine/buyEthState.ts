import type { FundingCurrency } from '../contracts/props/funding-choice';
import { fundingScene, quoteScene, FUNDING_BALANCES } from './buyEthScenes';

export type BuyEthStage = 'greeting' | 'thinking' | 'choice' | 'acknowledge' | 'price' | 'interface' | 'introduction' | 'quote' | 'confirmed';
export interface BuyEthState { amount: number; stage: BuyEthStage; dueAt: number; currency: FundingCurrency | null; choicePresent: boolean }
export type BuyEthAction = { type: 'advance' | 'confirm' | 'hideChoice' } | { type: 'select'; value: FundingCurrency };

const nextStage: Partial<Record<BuyEthStage, BuyEthStage>> = {
  greeting: 'thinking', thinking: 'choice', acknowledge: 'price', price: 'interface', interface: 'introduction', introduction: 'quote',
};
// The stages that pass on the clock, each for as long as its authored thinking step.
const timedStages: Partial<Record<BuyEthStage, { label: string; durationMs: number }>> = {
  thinking: fundingScene.thinking[0]!, price: quoteScene.thinking[0]!, interface: quoteScene.thinking[1]!,
};

export const createBuyEthState = (amount: number): BuyEthState => ({ amount, stage: 'greeting', dueAt: 0, currency: null, choicePresent: false });
export const buyEthStatus = (state: BuyEthState) => timedStages[state.stage]?.label;
export const buyEthDeadline = (state: BuyEthState) => (timedStages[state.stage] ? state.dueAt : null);

function advance(state: BuyEthState, now: number): BuyEthState {
  const stage = nextStage[state.stage];
  if (!stage) return state;
  return { ...state, stage, dueAt: now + (timedStages[stage]?.durationMs ?? 0), choicePresent: state.choicePresent || stage === 'choice' };
}

export function tickBuyEth(state: BuyEthState, now: number): BuyEthState {
  return timedStages[state.stage] && now >= state.dueAt ? advance(state, now) : state;
}

export function applyBuyEthAction(state: BuyEthState, action: BuyEthAction, now: number): BuyEthState {
  if (action.type === 'advance') return advance(state, now);
  if (action.type === 'hideChoice') return state.choicePresent ? { ...state, choicePresent: false } : state;
  if (action.type === 'confirm') return state.stage === 'quote' ? { ...state, stage: 'confirmed' } : state;
  if (action.type !== 'select' || state.stage !== 'choice' || state.amount > FUNDING_BALANCES[action.value]) return state;
  return { ...state, currency: action.value, stage: 'acknowledge' };
}
