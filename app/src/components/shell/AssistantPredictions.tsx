import { useRef, type PointerEvent } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { Item } from '@astryxdesign/core/Item';
import { SparklesIcon } from '@heroicons/react/24/outline';
import type { IntentResult } from '../../engine/assistantIntent';
import { AssetLogo } from '../nodes/AssetLogo';
import { ActionIconMark } from './ActionIconMark';
import { ActionMark } from './ActionMark';
import { useFlipList } from './useFlipList';
import actionStyles from './ActionsFlow.module.css';
import historyStyles from './HistoryItem.module.css';
import pressStyles from '../../theme/press.module.css';
import searchStyles from './SearchFlow.module.css';
import styles from './AssistantPredictions.module.css';

export interface AssistantPredictionsProps {
  /** Most likely first; the last is asking the assistant (engine/assistantIntent.ts). */
  results: readonly IntentResult[];
  onChoose: (result: IntentResult) => void;
}

// The assistant's field as search and actions too (2026-12-06, Prem's brief: "combine what is in long press of menu
// search for actions into assistant"): while the words name an asset, a person or an action, what they could open stands
// over the field. A row opens a page or a journey; it never moves money itself.
export function AssistantPredictions({ results, onChoose }: AssistantPredictionsProps) {
  const list = useRef<HTMLDivElement>(null);
  useFlipList(list, results.map((result) => result.id).join('|'));
  // Focus stays in the field through the tap (2026-12-06, direct feedback): the keyboard dropping on press moved the row
  // from under the finger, so the first tap only put the keyboard away. Choosing a row puts it away instead.
  const keepFocus = (event: PointerEvent<HTMLDivElement>) => { event.preventDefault(); };
  return <div ref={list} className={styles.predictions} role="region" aria-label="Suggestions for what you typed" onPointerDown={keepFocus}>
    {results.map((result) => <div key={result.id} className={styles.prediction} data-flip-key={result.id}>
      <Item className={`${searchStyles.row} ${pressStyles.press}`} label={result.label} labelLines={1}
        startContent={<PredictionMark result={result} />} onClick={() => onChoose(result)} />
    </div>)}
  </div>;
}

/** The row's circle. Only View carries the asset's logo, so View, Buy and Send of one asset read apart at a glance. */
function PredictionMark({ result }: { result: IntentResult }) {
  if (result.kind === 'view') return <AssetLogo id={result.assetId} />;
  if (result.kind === 'send-asset') return <ActionIconMark icon="send" />;
  if (result.kind === 'ask') return <span className={`${historyStyles.asset} ${actionStyles.mark}`}><Icon icon={SparklesIcon} size="sm" /></span>;
  const target = result.action.target;
  return target.kind === 'pay' && target.payee.kind === 'person' ? <ActionMark action={result.action} /> : <ActionIconMark icon={result.action.icon} />;
}
