import { useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react';
import { gestureAt, gestureTravel, shouldComplete, type ScreenGesture } from './screenGesture';

interface Drag { id: number; gesture: ScreenGesture; x: number; y: number; last: number; at: number; speed: number; isActive: boolean }

/** Where a press may start a dismiss: the screen's grabber and its header, not their buttons. */
const GRAB_AREA = '[data-screen-grab]';
const OWN_CONTROLS = 'button, a, input, textarea, select, [role="button"]';

// Binds screenGesture.ts to a screen's pointer events (2026-11-07, direct feedback): the screen follows the finger, written
// as --screen-drag-x / --screen-drag-y on `ref`'s element (its stylesheet turns them into a transform), and letting go
// either completes the gesture or springs it back. A gesture swallows the click its release would send.
export function useScreenGestures<T extends HTMLElement>(ref: RefObject<T | null>, onDismiss: () => void, onBack: () => void) {
  const drag = useRef<Drag | null>(null);
  const swallow = useRef(false);
  const show = (gesture: ScreenGesture | null, travel: number) => {
    const element = ref.current;
    if (!element) return;
    element.style.setProperty('--screen-drag-x', `${gesture === 'back' ? travel : 0}px`);
    element.style.setProperty('--screen-drag-y', `${gesture === 'dismiss' ? travel : 0}px`);
    element.toggleAttribute('data-dragging', gesture !== null);
  };
  const onPointerDown = (event: PointerEvent<T>) => {
    const element = ref.current;
    if (!element || event.button > 0 || !(event.target instanceof Element)) return;
    const isGrab = event.target.closest(GRAB_AREA) !== null && event.target.closest(OWN_CONTROLS) === null;
    const gesture = gestureAt(event.clientX - element.getBoundingClientRect().left, isGrab);
    swallow.current = false;
    drag.current = gesture && { id: event.pointerId, gesture, x: event.clientX, y: event.clientY, last: 0, at: event.timeStamp, speed: 0, isActive: false };
  };
  const onPointerMove = (event: PointerEvent<T>) => {
    const current = drag.current;
    if (!current || current.id !== event.pointerId) return;
    const { travel, isStarted } = gestureTravel(current.gesture, event.clientX - current.x, event.clientY - current.y);
    // Smoothed, so one fast sample cannot decide the release.
    current.speed = 0.6 * ((travel - current.last) / Math.max(event.timeStamp - current.at, 1)) + 0.4 * current.speed;
    current.last = travel;
    current.at = event.timeStamp;
    if (!current.isActive && !isStarted) return;
    if (!current.isActive) {
      current.isActive = true;
      swallow.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    show(current.gesture, travel);
  };
  const finish = (event: PointerEvent<T>, isRelease: boolean) => {
    const current = drag.current;
    const element = ref.current;
    if (!current || current.id !== event.pointerId || !element) return;
    drag.current = null;
    if (!current.isActive) return;
    const size = current.gesture === 'back' ? element.clientWidth : element.clientHeight;
    const completes = isRelease && shouldComplete(current.last, size, current.speed);
    // Dismissing leaves the screen where the finger let go, and its exit carries on from there.
    if (completes && current.gesture === 'dismiss') { element.removeAttribute('data-dragging'); onDismiss(); return; }
    show(null, 0);
    if (completes) onBack();
  };
  return {
    onPointerDown, onPointerMove,
    onPointerUp: (event: PointerEvent<T>) => finish(event, true),
    onPointerCancel: (event: PointerEvent<T>) => finish(event, false),
    onClickCapture: (event: MouseEvent<T>) => {
      if (!swallow.current) return;
      swallow.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
