import { useMemo } from 'react';
import { config } from '../../config';
import { ownJourney } from '../../engine/actions';
import { classifyInput, type IntentResult } from '../../engine/assistantIntent';
import { useAssetDetailStore } from '../../engine/stores/assetDetailStore';
import { useFlowStore } from '../../engine/stores/flowStore';
import { useLedgerStore } from '../../engine/stores/ledgerStore';
import { heldAssets, tradableAssets } from '../../engine/walletAssets';
import type { useMobileFrame } from './useMobileFrame';
import { useLingeringRows } from './useLingeringRows';
import { useRestedValue } from './useRestedValue';
import { dismissKeyboard } from './useSimulatedKeyboard';

type Composer = Pick<ReturnType<typeof useMobileFrame>, 'value' | 'setValue' | 'submit'>;

/** What the assistant's field offers for the words in it, and what choosing a row does: View opens the asset's page, an
 *  action opens its journey (which ends on its own confirmation), and the last row sends the words to the assistant.
 *  `rows` are the results with those just dropped still in place while they leave (only while the assistant is open). */
export function useAssistantPredictions({ value, setValue, submit }: Composer, closeAssistant: () => void, isOpen: boolean) {
  const ledger = useLedgerStore((state) => state.ledger);
  const assets = useMemo(() => ({ tradable: tradableAssets(), held: heldAssets() }), [ledger]);
  // Sorted once the typing rests, not on every keystroke; choosing a row still acts on the words as they stand.
  const rested = useRestedValue(value, config.agent.predictionRestMs);
  const { intent, results } = useMemo(() => classifyInput(rested, assets), [rested, assets]);
  const { rows, release } = useLingeringRows(results, isOpen);
  const openAsset = useAssetDetailStore((state) => state.open);
  const openFlow = useFlowStore((state) => state.open);
  function choose(result: IntentResult) {
    dismissKeyboard();
    if (result.kind === 'ask') { submit(value); return; }
    setValue('');
    // The assistant steps aside for the page, as search does, so the navigation comes back under it (2026-12-06, direct feedback).
    if (result.kind === 'view') { closeAssistant(); openAsset(result.assetId); return; }
    if (result.kind === 'send-asset') { openFlow('send', { assetId: result.assetId }); return; }
    const journey = ownJourney(result.action.target);
    if (journey) openFlow(journey.flow, journey.assetId ? { assetId: journey.assetId, side: 'pay' } : {});
    else openFlow('actions', { action: result.action });
  }
  return { intent, results, rows, release, choose };
}
