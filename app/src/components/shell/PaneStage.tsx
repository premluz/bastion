import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { growFrom, releasePane, shrinkInto } from './paneStageMotion';
import styles from './PaneStage.module.css';

/** Where a stage mounts: the phone's screen, or the dialog its thread is in (a dialog is the top layer). */
const HOST = 'dialog[open], [data-pane-stage-host]';

/** Whether a stage can open from this element: it is on screen, inside a host. The shell mounts its transcript in more
 *  than one place (the thread, the closed voice dialog); only the one being looked at may take the screen. */
export const canStage = (element: Element | null) => Boolean(element?.closest(HOST)) && (element?.getClientRects().length ?? 0) > 0;

export interface PaneStageProps {
  'aria-label': string;
  /** The pane in the thread, read when each move starts: what the screen opens out of, and what it closes back onto
   *  (they may differ — the thread can change under the screen). */
  source: () => Element | null;
  /** False: the screen closes onto the pane, then calls onClosed. */
  isOpen: boolean;
  onOpened: () => void;
  onClosed: () => void;
  /** Closing onto a pane much smaller than the screen (a banner): the surface stays whole until it has nearly reached it. */
  closesSolid?: boolean;
  children: ReactNode;
}

// The mechanism that lets a pane of the conversation become a whole screen and go back into the thread (2026-12-03,
// direct request: "seamlessly, fluidly"). The screen is its own content, drawn over the app; what makes it one object
// with the pane is the move (paneStageMotion.ts): its surface grows from the pane's box, and any element marked with the
// same data-pane-part in both travels between its two places. A pane opts in by carrying those attributes, nothing else.
export function PaneStage({ 'aria-label': label, source, isOpen, onOpened, onClosed, closesSolid = false, children }: PaneStageProps) {
  const root = useRef<HTMLDivElement>(null);
  const [host] = useState(() => source()?.closest(HOST) ?? null);
  const latest = useRef({ source, onOpened, onClosed });
  useEffect(() => { latest.current = { source, onOpened, onClosed }; });
  useLayoutEffect(() => {
    const stage = root.current;
    if (!stage) return undefined;
    let isCurrent = true;
    void growFrom(stage, latest.current.source()).then(() => { if (isCurrent) latest.current.onOpened(); });
    return () => { isCurrent = false; };
  }, []);
  useEffect(() => {
    const stage = root.current;
    if (isOpen || !stage) return undefined;
    let isCurrent = true;
    const pane = latest.current.source();
    void shrinkInto(stage, pane).then(() => { if (isCurrent) latest.current.onClosed(); });
    return () => { isCurrent = false; releasePane(pane, stage); };
  }, [isOpen]);
  // Unmounted while still up (the thread closed under it): the dock is not left stepped down.
  useEffect(() => { const stage = root.current; return () => releasePane(null, stage); }, []);
  if (!host) throw new Error('PaneStage: its pane is not inside a stage host (an open dialog or [data-pane-stage-host]).');
  return createPortal(<div ref={root} className={styles.root} role="dialog" aria-modal="true" aria-label={label}
    data-pane-stage={isOpen ? 'open' : 'closing'} data-pane-stage-close={closesSolid ? 'solid' : undefined}>{children}</div>, host);
}
