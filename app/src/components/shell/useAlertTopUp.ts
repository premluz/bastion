import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { AttentionItem } from '../../engine/attentionQueue';
import { isSource, type TopUpSource } from '../../engine/mortgageTopUpState';
import { config } from '../../config';
import { canStage } from './PaneStage';
import { setDockCubeWorking } from './dockCubeTurn';

/** resolving: the banner works · choosing: the sheet, or the banner itself grown (isAsking), asks where from · preparing: the banner works again · review: the
 *  transfer is a full screen · closing: it shrinks back into the banner · done: the banner says so a while · leaving: it
 *  fades, the next comes. */
export type AlertTopUpPhase = 'idle' | 'resolving' | 'choosing' | 'preparing' | 'review' | 'closing' | 'done' | 'leaving';

export interface AlertTopUp {
  item: AttentionItem | null;
  phase: AlertTopUpPhase;
  source: TopUpSource | null;
  /** What the whole banner says while the top-up runs, in place of the alert and its action; null when it is not running. */
  label: string | null;
  /** The assistant is working: the banner's border lights. */
  isWorking: boolean;
  /** From the tap until the banner has gone: the dock's cube turns and shows it is thinking. */
  isUnderway: boolean;
  /** The transfer was confirmed: the banner carries its check, the one the closing screen brings down to it. */
  isSent: boolean;
  /** The banner itself is the question (config.attention.scenarioOpens 'banner'): grown, its choices inside it. */
  isAsking: boolean;
  /** The transfer's full screen is over the home: the home keeps the figures it showed, to roll them once it is seen again. */
  coversHome: boolean;
  /** The banner: what the full screen grows out of and shrinks back into. */
  bannerRef: RefObject<HTMLDivElement | null>;
  start: (item: AttentionItem) => void;
  choose: (choice: string) => void;
  /** The sheet closed without a choice, or the screen closed unconfirmed. */
  cancel: () => void;
  /** The screen starts closing; `isSent` makes the banner leave once it has. */
  close: (isSent: boolean) => void;
  /** The screen has closed onto the banner. */
  closed: () => void;
  /** The banner's exit has played: the item leaves the queue. */
  left: () => void;
}

const LABELS: Partial<Record<AlertTopUpPhase, string>> = {
  resolving: 'Checking Friday’s mortgage payment…', choosing: 'Checking Friday’s mortgage payment…', preparing: 'Preparing transfer…',
  review: 'Preparing transfer…',
};
const DONE_LABEL = 'Friday’s mortgage covered';

// The mortgage banner resolved where it is (2026-12-06, direct request), not diverted into the chat: the banner itself is
// the active component. Tapped, it works (its border lit, the cube turning) for a moment, a sheet asks where to pay from,
// it works again preparing the transfer, and the transfer opens out of it full screen — the confirmation every transfer
// uses. Confirmed and closed, the screen shrinks back into the banner, which fades and lets the next item forward.
// On the 'banner' route (same day, direct request: "this component becomes this modal… fluid like water") there is no sheet
// and no working step before the question: tapped, the banner grows into the question and folds back once it is answered.
const IS_BANNER_ROUTE = config.attention.scenarioOpens === 'banner';
export function useAlertTopUp(resolve: (id: string) => void): AlertTopUp {
  const [item, setItem] = useState<AttentionItem | null>(null);
  const [phase, setPhase] = useState<AlertTopUpPhase>('idle');
  const [source, setSource] = useState<TopUpSource | null>(null);
  const [isSent, setIsSent] = useState(false);
  const bannerRef = useRef<HTMLDivElement>(null);
  const reset = useCallback(() => { setItem(null); setPhase('idle'); setSource(null); setIsSent(false); }, []);
  useEffect(() => {
    if (phase === 'resolving') {
      const timer = window.setTimeout(() => setPhase('choosing'), config.attention.resolvingMs);
      return () => window.clearTimeout(timer);
    }
    if (phase === 'done') {
      const timer = window.setTimeout(() => setPhase('leaving'), config.attention.doneHoldMs);
      return () => window.clearTimeout(timer);
    }
    if (phase !== 'preparing') return undefined;
    const timer = window.setTimeout(() => {
      if (canStage(bannerRef.current)) { setPhase('review'); return; }
      console.error('Mortgage top-up: the banner left the screen before its transfer could open from it; the top-up was dropped.');
      reset();
    }, config.attention.preparingMs);
    return () => window.clearTimeout(timer);
  }, [phase, reset]);
  const start = useCallback((next: AttentionItem) => {
    if (phase !== 'idle') return;
    setItem(next);
    setPhase(IS_BANNER_ROUTE ? 'choosing' : 'resolving');
  }, [phase]);
  const choose = useCallback((choice: string) => {
    if (!isSource(choice)) throw new Error(`Mortgage top-up: "${choice}" is not a source the top-up can draw from.`);
    setSource(choice);
    setPhase('preparing');
  }, []);
  const close = useCallback((sent: boolean) => { setIsSent(sent); setPhase('closing'); }, []);
  const closed = useCallback(() => { if (isSent) setPhase('done'); else reset(); }, [isSent, reset]);
  const left = useCallback(() => { if (item) resolve(item.id); reset(); }, [item, resolve, reset]);
  const isWorking = phase === 'resolving' || phase === 'preparing';
  // The dock's cube turns from the tap until the banner has gone, through the question, the transfer's screen and the
  // banner's done, and only then turns back to its front (dockCubeTurn) (2026-12-06, direct feedback: it stopped when the
  // work did, before the action had completed).
  const isUnderway = phase !== 'idle';
  useEffect(() => setDockCubeWorking(isUnderway), [isUnderway]);
  const label = phase === 'idle' ? null : LABELS[phase] ?? (isSent ? DONE_LABEL : LABELS.review ?? null);
  return { item, phase, source, label, isWorking, isUnderway, isSent,
    isAsking: IS_BANNER_ROUTE && phase === 'choosing', coversHome: phase === 'review' || phase === 'closing', bannerRef,
    start, choose, cancel: reset, close, closed, left };
}
