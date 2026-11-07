import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { BackspaceIcon } from '@heroicons/react/24/outline';
import { KEYPAD_KEYS, type KeypadKey } from '../../engine/amountInput';
import styles from './AmountKeypad.module.css';

// The number pad the money journeys type amounts on (2026-11-06, after the references' own): three columns, the point
// bottom left and delete bottom right. Ghost keys — the pad is the screen's surface, not a stack of buttons.
export function AmountKeypad({ onKey, hasPoint = true }: { onKey: (key: KeypadKey) => void; hasPoint?: boolean }) {
  return <div className={styles.pad} role="group" aria-label="Keypad">
    {KEYPAD_KEYS.map((key) => key === '.' && !hasPoint ? <span key={key} aria-hidden="true" />
      : key === 'back' ? <Button key={key} label="Delete" variant="ghost" className={styles.key} isIconOnly
        icon={<Icon icon={BackspaceIcon} size="md" />} onClick={() => onKey(key)} />
      : <Button key={key} label={key} variant="ghost" className={styles.key} onClick={() => onKey(key)} />)}
  </div>;
}
