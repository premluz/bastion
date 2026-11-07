import { useState } from 'react';
import { reelParts, type ReelPart } from './countUp';
import { prefersReducedMotion } from './LabelReveal';
import { ReelText } from './ReelText';
import { RollingText } from './RollingText';
import '../../theme/money.css';
import styles from './MoneyText.module.css';

// Exactly two decimals (2026-11-07): a longer one is a micro-price, whose digits carry the value (moneyCents.ts).
const CENTS = /^(.*?)(\.\d{2})$/;

// An amount whose decimals are set smaller and subtler (theme/money.css); the setting lives in Settings. Text with no
// decimals, such as the masked balance, is shown whole. `countFrom` (2026-11-06, direct request: the main figures count
// up as a screen lands) is the text to count up from: on mount the digits turn on odometer reels (ReelText) to the
// figure, then it is plain text again and any later change rolls (RollingText). Under reduced motion, or when the two
// texts do not line up digit for digit, there is no count.
export function MoneyText({ text, countFrom }: { text: string; countFrom?: string | undefined }) {
  const match = CENTS.exec(text);
  const whole = match?.[1] ?? text;
  const cents = match?.[2] ?? '';
  const [reel, setReel] = useState<{ text: string; parts: ReelPart[] } | null>(() => {
    const parts = countFrom !== undefined && !prefersReducedMotion() ? reelParts(countFrom, text) : null;
    return parts === null ? null : { text, parts };
  });
  const [pending, setPending] = useState(reel === null ? 0 : cents === '' ? 1 : 2);
  // The reels were built for the mount's text; a change mid-count (the balance masked, a live price) ends the count.
  if (reel !== null && reel.text !== text) setReel(null);
  if (reel !== null && reel.text === text && pending > 0) {
    const { parts } = reel;
    const split = whole.length;
    const landed = () => setPending((count) => count - 1);
    return <><ReelText parts={parts.slice(0, split)} onDone={landed} />{cents === '' ? null
      : <span className={styles.cents}><ReelText parts={parts.slice(split)} onDone={landed} /></span>}</>;
  }
  if (!match) return <RollingText text={text} />;
  return <><RollingText text={whole} /><span className={styles.cents}><RollingText text={cents} /></span></>;
}
