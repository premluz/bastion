import { useMemo } from 'react';
import { applyTopUpAction, createTopUpState, isTopUpWaiting, tickTopUp, type TopUpAction, type TopUpRequest, type TopUpState } from './mortgageTopUpState';
import { topUpStepDurations } from './mortgageTopUpScenes';
import { useFlowRunner, type ScenarioKind } from './useFlowRunner';
import { MORTGAGE_ACCOUNT_ID } from './ledger/selectors';

const topUpKind: ScenarioKind<TopUpRequest, TopUpState, TopUpAction> = {
  create: (request, now) => createTopUpState(now, topUpStepDurations[0] ?? 0, request.fromAlert === true),
  apply: applyTopUpAction,
  tick: (state, now) => tickTopUp(state, now, topUpStepDurations),
  deadline: (state) => isTopUpWaiting(state) ? state.dueAt : null,
  // Into the mortgage account from Money as a whole, or from USDC alone; USDC is part of Money (2026-11-19), so either lowers it.
  commit: (state) => state.stage === 'sent' && state.source !== null
    ? { type: 'transfer', from: state.source, to: MORTGAGE_ACCOUNT_ID, amountCents: state.amountCents, note: state.purpose } : null,
};

type TopUpMessage = { id: number; topUpRequest?: TopUpRequest };
export function useTopUpFlows(messages: TopUpMessage[]) {
  const requests = useMemo(() => messages.map(({ id, topUpRequest }) => ({ id, request: topUpRequest })), [messages]);
  return useFlowRunner(requests, topUpKind);
}
