import { createContext, useCallback, useContext, useEffect, type ReactNode } from 'react';
import { LayerProvider, useToast } from '@astryxdesign/core';
import styles from './PrototypeNotice.module.css';

export const PROTOTYPE_NOTICE = 'This section is not available in the prototype yet.';
const NOTICE_EVENT = 'bastion:prototype-notice';
type PrototypeNotice = () => void;
const NoticeContext = createContext<PrototypeNotice | null>(null);

export function notifyPrototypeUnavailable() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(NOTICE_EVENT));
}

// Any short confirmation through the same toast layer (2026-11-06: "Address copied", the money journeys' simulated
// endings), so the app has one place that speaks up.
const MESSAGE_EVENT = 'bastion:shell-message';
export function notifyShell(body: string) {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent<string>(MESSAGE_EVENT, { detail: body }));
}

function NoticeListener({ children }: { children: ReactNode }) {
  const toast = useToast();
  const notify = useCallback(() => {
    toast({ body: PROTOTYPE_NOTICE, type: 'info', autoHideDuration: 3600, uniqueID: NOTICE_EVENT });
  }, [toast]);
  useEffect(() => {
    const message = (event: Event) => {
      if (event instanceof CustomEvent && typeof event.detail === 'string') toast({ body: event.detail, type: 'info', autoHideDuration: 3600 });
    };
    window.addEventListener(NOTICE_EVENT, notify);
    window.addEventListener(MESSAGE_EVENT, message);
    return () => { window.removeEventListener(NOTICE_EVENT, notify); window.removeEventListener(MESSAGE_EVENT, message); };
  }, [notify, toast]);
  return <NoticeContext.Provider value={notify}>{children}</NoticeContext.Provider>;
}

export function PrototypeNoticeProvider({ children }: { children: ReactNode }) {
  const existing = useContext(NoticeContext);
  if (existing) return <>{children}</>;
  return <LayerProvider toast={{ position: 'topStart', maxVisible: 2 }}><NoticeListener>{children}</NoticeListener></LayerProvider>;
}

export function PrototypeHint({ children }: { children: ReactNode }) {
  const notify = useContext(NoticeContext) ?? notifyPrototypeUnavailable;
  return <span className={styles.target} onClick={notify}>{children}</span>;
}
