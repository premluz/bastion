import { useMemo } from 'react';
import { applyTopUpAction, createTopUpState, isTopUpWaiting, tickTopUp, type TopUpAction, type TopUpRequest, type TopUpState } from './mortgageTopUpState';
import { topUpCommand, topUpStepDurations } from './mortgageTopUpScenes';
import { useFlowRunner, type ScenarioKind } from './useFlowRunner';

const topUpKind: ScenarioKind<TopUpRequest, TopUpState, TopUpAction> = {
  create: (request, now) => createTopUpState(now, topUpStepDurations[0] ?? 0, request.fromAlert === true),
  apply: applyTopUpAction,
  tick: (state, now) => tickTopUp(state, now, topUpStepDurations),
  deadline: (state) => isTopUpWaiting(state) ? state.dueAt : null,
  // Into Spending, ahead of Friday's debit: moved from Saving, or ETH sold (2026-12-07).
  commit: (state) => state.stage === 'sent' && state.source !== null ? topUpCommand(state.source, state.amountCents, state.purpose) : null,
};

type TopUpMessage = { id: number; topUpRequest?: TopUpRequest };
export function useTopUpFlows(messages: TopUpMessage[]) {
  const requests = useMemo(() => messages.map(({ id, topUpRequest }) => ({ id, request: topUpRequest })), [messages]);
  return useFlowRunner(requests, topUpKind);
}
