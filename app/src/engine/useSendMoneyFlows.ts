import { useMemo } from 'react';
import { createSendState, applySendAction, SEND_DEMO, type SendAction, type SendRequest, type SendState } from './sendMoneyState';
import { sendOptions, sendReview, tickSend } from './sendMoneyScenes';
import { useFlowRunner, type ScenarioKind } from './useFlowRunner';
import { CONTACTS } from './ledger/seed';
import { recipientName } from './sendMoneyQuestions';

export const sendKind: ScenarioKind<SendRequest, SendState, SendAction> = {
  create: (request, now) => createSendState(request, now, sendOptions.thinking[0]!.durationMs),
  apply: (state, action, now) => applySendAction(state, action, now, sendReview.thinking[0]!.durationMs),
  tick: tickSend,
  deadline: (state) => state.stage === 'checking' || state.stage === 'moving' || state.stage === 'sending' ? state.dueAt : null,
  commit: (state) => {
    if (state.stage !== 'sent') return null;
    // The recipient question's option values are contact ids (universe/contacts.json).
    const contact = state.recipient ? CONTACTS[state.recipient] : undefined;
    return { type: 'pay', to: contact ? { name: contact.name, contactId: contact.id } : { name: recipientName(state) }, amountCents: state.amountCents, feeCents: SEND_DEMO.feeCents,
      from: 'money', note: state.purpose };
  },
};

type SendMessage = { id: number; sendRequest?: SendRequest };
export function useSendMoneyFlows(messages: SendMessage[]) {
  const requests = useMemo(() => messages.map(({ id, sendRequest }) => ({ id, request: sendRequest })), [messages]);
  return useFlowRunner(requests, sendKind);
}
