import { useMemo } from 'react';
import type { FundingCurrency } from '../contracts/props/funding-choice';
import { applyBuyEthAction, buyEthDeadline, buyEthStatus, createBuyEthState, tickBuyEth, type BuyEthAction, type BuyEthState } from './buyEthState';
import { useFlowRunner, type ScenarioKind } from './useFlowRunner';

// No commit: the purchase is not written to the ledger (its USDC/USDT funding balances are the scene's own demo figures).
const buyEthKind: ScenarioKind<number, BuyEthState, BuyEthAction> = {
  create: createBuyEthState, apply: applyBuyEthAction, tick: tickBuyEth, deadline: buyEthDeadline,
};

/** One buy flow per message that asks for one, so a second purchase starts from its own greeting. */
type BuyMessage = { id: number; buyAmount?: number };
export function useBuyEthFlows(messages: BuyMessage[]) {
  const requests = useMemo(() => messages.map(({ id, buyAmount }) => ({ id, request: buyAmount })), [messages]);
  return useFlowRunner(requests, buyEthKind);
}

/** A flow as its transcript uses it: where it is, and what can be done to it. */
export function buyEthFlowView(state: BuyEthState, dispatch: (action: BuyEthAction) => void) {
  return { stage: state.stage, currency: state.currency, choicePresent: state.choicePresent, status: buyEthStatus(state),
    hideChoice: () => dispatch({ type: 'hideChoice' }), advance: () => dispatch({ type: 'advance' }),
    select: (value: FundingCurrency) => dispatch({ type: 'select', value }), confirm: () => dispatch({ type: 'confirm' }) };
}
export type BuyEthFlowView = ReturnType<typeof buyEthFlowView>;
