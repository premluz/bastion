import { useLayoutEffect, useRef, useState } from 'react';
import { MonolithOrb } from './MonolithOrb';
import { CUBE_TURN_ID, placeDockCube } from './dockCubeTravel';
import { useSafeAreaPaddingStore } from '../../engine/stores/safeAreaPaddingStore';
import styles from './DockCube.module.css';
import type { AssemblyClock } from './useAssemblyClock';

export function DockCube({ mode, working, assembly }: { mode: string; working: boolean; assembly: AssemblyClock }) {
  const cube = useRef<HTMLSpanElement>(null);
  const previous = useRef<string | null>(null);
  const [navWorking, setNavWorking] = useState(false);
  // The slot moves with Settings' safe-area switch without changing size, which no observer sees: place the cube again.
  const isSafeAreaOn = useSafeAreaPaddingStore((state) => state.enabled);
  useLayoutEffect(() => {
    const nav = document.querySelector('[data-dock-cube]');
    setNavWorking(nav?.getAttribute('data-cube-working') === 'true');
  });
  useLayoutEffect(() => {
    if (mode === 'conversation') return;
    const element = cube.current;
    const slot = document.querySelector(mode === 'composer' ? '[data-chat-cube]' : '[data-dock-cube]');
    if (element === null || !(slot instanceof HTMLElement)) throw new Error('Live dock cube slot unavailable');
    const changed = previous.current !== null && previous.current !== mode;
    placeDockCube(element, slot, mode === 'composer', changed);
    previous.current = mode;
    let isDisposed = false;
    let isDeferred = false;
    const settle = () => { if (!isDisposed) placeDockCube(element, slot, mode === 'composer', false); };
    const observer = new ResizeObserver(() => {
      // The turn outlasts the travel and a re-placing leaves it be, so it holds nothing back.
      const moving = element.getAnimations().filter((animation) => animation.id !== CUBE_TURN_ID
        && (animation.playState === 'running' || animation.playState === 'paused'));
      if (moving.length === 0) { settle(); return; }
      // A resize mid-travel is not skipped but held until the travel ends: View in the assistant's predictions drops the
      // keyboard a frame after the cube sets off, and the phone growing back under it left the cube a keyboard's height
      // above its slot (2026-12-06, direct feedback). allSettled: a travel cancelled by the next one still re-measures.
      if (isDeferred) return;
      isDeferred = true;
      void Promise.allSettled(moving.map((animation) => animation.finished)).then(() => { isDeferred = false; settle(); });
    });
    observer.observe(slot);
    if (element.parentElement !== null) observer.observe(element.parentElement);
    return () => { isDisposed = true; observer.disconnect(); };
  }, [mode, isSafeAreaOn]);
  return <div className={styles.layer} data-hidden={mode === 'conversation'} aria-hidden="true">
    <span ref={cube} className={styles.cube} data-live-dock-cube=""><MonolithOrb working={mode === 'idle' ? navWorking : working} waking={mode === 'composer'} assembly={assembly} /></span>
  </div>;
}
