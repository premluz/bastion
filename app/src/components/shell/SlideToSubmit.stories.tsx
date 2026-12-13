import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ACTION_SENDING_MS } from '../../engine/actionDrafts';
import { SlideToSubmit, type SlideSubmitMode } from './SlideToSubmit';
import styles from './SlideToSubmit.stories.module.css';

const LABELS = { label: 'Slide to confirm', loadingLabel: 'Sending…', doneLabel: 'Sent', actionLabel: 'Done' };

const meta: Meta<typeof SlideToSubmit> = { title: 'Shell/SlideToSubmit', component: SlideToSubmit,
  args: { ...LABELS, mode: 'review', onSubmit: () => true, onAction: () => undefined },
  decorators: [(Story) => <div className={styles.stage}><Story /></div>] };
export default meta;
type Story = StoryObj<typeof SlideToSubmit>;

export const Rest: Story = {};
export const Loading: Story = { args: { mode: 'sending' } };
export const Sent: Story = { args: { mode: 'sent' } };

// The whole sequence, as the confirmation screen drives it: slide, the send's length, the result; Done starts it again.
function Sequence() {
  const [mode, setMode] = useState<SlideSubmitMode>('review');
  useEffect(() => {
    if (mode !== 'sending') return undefined;
    const timer = window.setTimeout(() => setMode('sent'), ACTION_SENDING_MS);
    return () => window.clearTimeout(timer);
  }, [mode]);
  return <SlideToSubmit {...LABELS} mode={mode} onSubmit={() => setMode('sending')} onAction={() => setMode('review')} />;
}
export const WholeSequence: Story = { render: () => <Sequence /> };

/** A send that cannot start: the knob goes home. */
export const Refused: Story = { args: { onSubmit: () => false } };
