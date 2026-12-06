import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import { SheetHeader, type SheetHeaderProps } from './SheetHeader';
import { useExitAnimation } from './useExitAnimation';
import { useScreenGestures } from './useScreenGestures';
import styles from './FlowLayer.module.css';

export interface FlowLayerProps {
  'aria-label': string;
  /** Leaving: the layer plays its exit, then calls onExited. */
  isClosing: boolean;
  onExited: () => void;
  /** Asks to leave: the close button's job, and the swipe down's and the edge swipe's when there is no step to go back to. */
  onDismiss: () => void;
  children: ReactNode;
}

/** The current step's way back, which an edge swipe takes (FlowStep sets it from its header's back button). */
const BackContext = createContext<{ current: (() => void) | null }>({ current: null });

// A money journey's own screen (2026-11-06): over the whole app, dock included, as a modal task is (apple-design §12:
// dim to focus — here the whole screen is the task). Rises in from the bottom and sinks back the same way. Pulled down
// from its grabber or header it closes; pulled right from the left edge it goes back a step, or closes on the first one
// (2026-11-07, direct feedback: the native patterns, which the app's web view does not give it).
export function FlowLayer({ 'aria-label': label, isClosing, onExited, onDismiss, children }: FlowLayerProps) {
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<(() => void) | null>(null);
  const gestures = useScreenGestures(root, onDismiss, () => (back.current ?? onDismiss)());
  useExitAnimation(root, isClosing, onExited);
  return <div ref={root} className={styles.root} role="dialog" aria-modal="true" aria-label={label} data-closing={isClosing}
    {...gestures}>
    <div className={styles.grabber} data-screen-grab="" aria-hidden="true" />
    <BackContext.Provider value={back}>{children}</BackContext.Provider>
  </div>;
}

/** A journey step: the sheets' own header (close or back, title, an action), then the step's content. */
export function FlowStep({ header, children, footer }: { header: SheetHeaderProps; children: ReactNode; footer?: ReactNode }) {
  const back = useContext(BackContext);
  const goBack = header.leading === 'back' && !header.isLeadingReceded ? header.onLeadingClick : undefined;
  useEffect(() => {
    back.current = goBack ?? null;
    return () => { back.current = null; };
  }, [back, goBack]);
  return <>
    <div className={styles.header} data-screen-grab=""><SheetHeader {...header} /></div>
    <div className={styles.body}>{children}</div>
    {footer && <div className={styles.footer}>{footer}</div>}
  </>;
}
