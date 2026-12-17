import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from '@astryxdesign/core/Icon';
import { ArrowUpIcon, BackspaceIcon, ChevronDownIcon } from '@heroicons/react/24/outline';
import { ArrowUpIcon as ArrowUpSolidIcon } from '@heroicons/react/24/solid';
import { useSimulatedKeyboardStore } from '../../engine/stores/simulatedKeyboardStore';
import { applyShift, rowsFor, type KeyboardKey, type ShiftState } from './simulatedKeyboardLayout';
import { dismissKeyboard, useSimulatedKeyboard } from './useSimulatedKeyboard';
import { useKeyboardInput } from './useKeyboardInput';
import { useKeyPointer } from './useKeyPointer';
import styles from './SimulatedKeyboard.module.css';

// "Simulated keyboard" (Settings): an iPhone keyboard that rises whenever a
// text field has focus and types into it, for demos in a desktop browser and
// screen recordings. A manual popover so it sits in the top layer above the
// app's own dialogs; inside an open modal dialog it is portalled into that
// dialog, since the top layer outside a modal dialog is inert. Purely a
// pointer surface: hidden from assistive tech, which has real keyboards.

const RETURN_LABELS: Record<string, string> = { go: 'go', search: 'search', send: 'send', done: 'done', next: 'next' };
const RETURN_ACCENTED = new Set(['go', 'search', 'send', 'done']);

function keyContent(key: KeyboardKey, shift: ShiftState, returnLabel: string) {
  const action = key.action;
  if (action.kind === 'char') return applyShift(action.char, shift);
  if (action.kind === 'shift') return <Icon icon={shift === 'off' ? ArrowUpIcon : ArrowUpSolidIcon} />;
  if (action.kind === 'delete') return <Icon icon={BackspaceIcon} />;
  if (action.kind === 'page') return action.label;
  if (action.kind === 'space') return 'space';
  return returnLabel;
}

function KeyboardPanel({ field }: { field: HTMLElement | null }) {
  const { page, shift, activate } = useKeyboardInput(field);
  const { pressed, handlers } = useKeyPointer(page, (key) => { if (field) activate(field, key); });
  const hint = field?.enterKeyHint ?? '';
  const returnLabel = RETURN_LABELS[hint] ?? 'return';
  return (
    <div className={styles.panel} data-page={page} {...handlers}>
      {rowsFor(page).map((row, index) => (
        <div key={index} className={styles.row} data-row={index}>
          {row.map((key) => (
            <span key={key.id} className={styles.key} data-key={key.id} data-size={key.size}
              data-pressed={pressed === key.id ? '' : undefined}
              data-shift={key.action.kind === 'shift' ? shift : undefined}
              data-accent={key.action.kind === 'return' && RETURN_ACCENTED.has(hint) ? '' : undefined}
              data-preview={key.action.kind === 'char' ? applyShift(key.action.char, shift) : undefined}>
              {keyContent(key, shift, returnLabel)}
            </span>
          ))}
        </div>
      ))}
      {/* Strip under the keys: chevron-down on the left minimizes the keyboard without leaving the current screen. */}
      <div className={styles.accessories}>
        <button type="button" tabIndex={-1} className={styles.dismiss} aria-label="Hide keyboard"
          data-keyboard-dismiss="" onClick={dismissKeyboard}>
          <Icon icon={ChevronDownIcon} />
        </button>
      </div>
    </div>
  );
}

function KeyboardLayer({ field }: { field: HTMLElement | null }) {
  const layerRef = useRef<HTMLDivElement>(null);
  // Rising from down (no field before this one): re-shown into the top layer it has no style to slide from, so it marks
  // the rise for its @starting-style (2026-12-02, direct feedback: it snapped up while the chat's bar was still moving).
  const wasUp = useRef(false);
  const isRising = field !== null && !wasUp.current;
  // Re-raised on each new field: a dialog opened since may otherwise cover it.
  useEffect(() => {
    wasUp.current = field !== null;
    const layer = layerRef.current;
    if (!layer || !field) return;
    if (layer.matches(':popover-open')) layer.hidePopover();
    layer.showPopover();
  }, [field]);
  return (
    <div ref={layerRef} popover="manual" className={styles.layer} data-open={field ? '' : undefined}
      data-rising={isRising ? '' : undefined} aria-hidden="true">
      <KeyboardPanel field={field} />
    </div>
  );
}

export function SimulatedKeyboard() {
  const enabled = useSimulatedKeyboardStore((state) => state.enabled);
  const field = useSimulatedKeyboard(enabled);
  if (!enabled) return null;
  const modal = field?.closest('dialog[open]');
  const layer = <KeyboardLayer field={field} />;
  return modal ? createPortal(layer, modal) : layer;
}
