import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import { ChatSweep } from './ChatSweep';
import styles from './ChatSweep.stories.module.css';

// The sweep's knobs (theme/chat-sweep.css) as live controls (2026-11-06, direct request: "parameters to play"). Each change
// is written to the root, where the renderer and the veil read them, and replays the sweep. A value worth keeping goes back
// into theme/chat-sweep.css by hand.
interface Knobs {
  strength: number; width: number; wake: number; feather: number; endStrength: number; blob: number; grow: number; rim: number; wave: number; domeX: number; domeY: number;
  hueSpread: number; blurPx: number; dim: number; durationMs: number;
  plasma: number; edge: number; edgeWidth: number; lingerMs: number; vivid: number;
  color1: string; color2: string; color3: string; color4: string; color5: string;
}

const TOKENS: { [K in keyof Knobs]: [string, (value: Knobs[K]) => string] } = {
  strength: ['--chat-sweep-strength', String], width: ['--chat-sweep-width', String], wake: ['--chat-sweep-wake', String],
  feather: ['--chat-sweep-feather', String], endStrength: ['--chat-sweep-end-strength', String], grow: ['--chat-sweep-grow', String],
  blob: ['--chat-sweep-blob', String],
  rim: ['--chat-sweep-rim', String], wave: ['--chat-sweep-wave', String], domeX: ['--chat-sweep-dome-x', String],
  domeY: ['--chat-sweep-dome-y', String], hueSpread: ['--chat-sweep-hue-spread', String],
  blurPx: ['--chat-sweep-blur', (value) => `${value}px`], dim: ['--chat-sweep-dim', String],
  durationMs: ['--chat-sweep-duration', (value) => `${value}ms`],
  plasma: ['--chat-sweep-plasma', String], edge: ['--chat-sweep-edge', String], edgeWidth: ['--chat-sweep-edge-width', String],
  lingerMs: ['--chat-sweep-linger', (value) => `${value}ms`], vivid: ['--chat-sweep-vivid', String],
  color1: ['--chat-sweep-color-1', String], color2: ['--chat-sweep-color-2', String], color3: ['--chat-sweep-color-3', String],
  color4: ['--chat-sweep-color-4', String], color5: ['--chat-sweep-color-5', String],
};

const ROWS = ['Top up the mortgage account, it’s short for today’s repayment.', 'View market opportunities — three assets broke out this week.',
  'Review Priya’s $240 payment request.', 'View portfolio details — it’s up this week.', 'Subscriptions up $35 this month.',
  'Paul requested $50 for coffee.', 'Earning 6.4% on Money.', 'Investments $5,445.70, +1.41% today.'];

function Playground(knobs: Knobs) {
  const [isOpen, setIsOpen] = useState(false);
  const replay = () => { setIsOpen(false); requestAnimationFrame(() => setIsOpen(true)); };
  const signature = JSON.stringify(knobs);
  useEffect(() => {
    const root = document.documentElement;
    const entries = Object.entries(TOKENS) as [keyof Knobs, [string, (value: Knobs[keyof Knobs]) => string]][];
    for (const [key, [token, format]] of entries) root.style.setProperty(token, format(knobs[key]));
    replay();
    return () => { for (const [, [token]] of entries) root.style.removeProperty(token); };
    // The values, not the props object: a re-render with the same knobs must not replay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  return <>
    <div className={styles.controls}><Button label="Play" variant="primary" onClick={replay} /></div>
    <div className={styles.stage}>
      <div className={styles.page}>{ROWS.map((row) => <Text key={row} type="body">{row}</Text>)}</div>
      <ChatSweep isOpen={isOpen} />
    </div>
  </>;
}

const range = (min: number, max: number, step: number) => ({ control: { type: 'range' as const, min, max, step } });

const meta: Meta<typeof Playground> = {
  title: 'Shell/ChatSweep',
  component: Playground,
  args: { strength: .7, width: .34, wake: 1.4, feather: 2.2, endStrength: 0, blob: .8, grow: 2, rim: .08, wave: .006, domeX: 1.1, domeY: .42, hueSpread: .5, blurPx: 0, dim: 0,
    durationMs: 1600, plasma: 1, edge: .6, edgeWidth: .09, lingerMs: 480, vivid: .5,
    color1: 'color-mix(in oklab, var(--accent-signal) 65%, var(--ink-primary))', color2: 'var(--accent-signal)',
    color3: 'color-mix(in oklab, var(--accent-signal) 80%, var(--surface-0))', color4: 'color-mix(in oklab, var(--accent-signal) 55%, var(--surface-0))',
    color5: 'color-mix(in oklab, var(--accent-signal) 30%, var(--surface-0))' },
  argTypes: { strength: range(0, 1, .05), width: range(.04, .5, .01), wake: range(.5, 6, .1), feather: range(.2, 4, .1), endStrength: range(0, 1, .05), grow: range(1, 4, .1), blob: range(0, 1, .05), rim: range(0, 1, .05),
    wave: range(0, .05, .002), domeX: range(.5, 4, .02), domeY: range(.1, 3, .02), hueSpread: range(0, 1.5, .05),
    blurPx: range(0, 40, 1), dim: range(0, .8, .05), durationMs: range(300, 3000, 20),
    plasma: range(0, 1, .05), edge: range(0, 1, .05), edgeWidth: range(.02, .3, .01), lingerMs: range(0, 3000, 20), vivid: range(0, 1, .05),
    color1: { control: 'color' }, color2: { control: 'color' }, color3: { control: 'color' }, color4: { control: 'color' },
    color5: { control: 'color' } },
};
export default meta;

export const Playground_: StoryObj<typeof Playground> = { name: 'Playground' };
