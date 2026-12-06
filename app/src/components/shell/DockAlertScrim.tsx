import { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './DockAlert.module.css';

/** The phone's screen, as PaneStage's host: what the scrim covers. */
const HOST = '[data-pane-stage-host]';

export interface DockAlertScrimProps {
  isOpen: boolean;
  onClose: () => void;
}

// Behind the grown banner (DockAlert, 2026-12-06): the page and the dock dim, and a tap there folds the banner back. It is
// drawn on the phone's screen, not inside the banner's own box, so it covers exactly the phone; always present for a banner
// that can ask, so it fades both ways.
export function DockAlertScrim({ isOpen, onClose }: DockAlertScrimProps) {
  const [host, setHost] = useState<Element | null>(null);
  const anchor = useCallback((node: HTMLSpanElement | null) => { if (node) setHost(node.closest(HOST)); }, []);
  return <>
    <span ref={anchor} hidden />
    {host && createPortal(<button type="button" className={styles.scrim} aria-label="Close" tabIndex={-1}
      data-open={isOpen ? '' : undefined} onClick={onClose} />, host)}
  </>;
}
