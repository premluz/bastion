import type { ReactNode } from 'react';
import { Icon } from '@astryxdesign/core/Icon';
import { IconButton } from '@astryxdesign/core/IconButton';
import { ArrowUpIcon } from '@heroicons/react/24/outline';
import { ChatBarComposer } from './ChatBarComposer';
import type { useMobileFrame } from './useMobileFrame';

// The close+chat-history header moved to ComposerModeOverlay.tsx
// (2026-09-16 follow-up, caught live from a screenshot: a header
// rendered INSIDE this component sits wherever the dock's own expanding
// composer panel happens to grow to — near the bottom, not the true
// screen top the request actually wanted, since that panel only grows
// upward from the nav bar rather than spanning the screen). Composer
// mode is now a genuine full-screen overlay, same register as
// ConversationModeOverlay, with its own top-pinned header; this
// component goes back to being just the input row.
interface ComposerProps {
  state: ReturnType<typeof useMobileFrame>;
  onVoiceStart: () => void;
  voiceSupported: boolean;
}

// Two buttons (2026-10-13, direct feedback): dictation, and in the send slot the
// conversation-mode button while the field is empty — typing turns that slot into
// Send, clearing the field turns it back. Send outside the composer's own bar
// (2026-10-27) is ours, as the composer's can only sit inside it.
// One voice control (2026-11-24, design review: the microphone and the waveform beside the cube did the same job, both
// `onVoiceStart`). The microphone stays: it is in the bar, where the voice belongs, and it shapes the bar's row layout
// (theme/composer-mic.css). Leaving conversation mode returns focus to it.
function microphone({ state, onVoiceStart, voiceSupported }: ComposerProps) {
  return <IconButton label={voiceSupported ? 'Start voice recognition' : 'Speech recognition unavailable in this browser'}
    icon={<Icon icon="microphone" />} variant="ghost" isDisabled={!voiceSupported} onClick={onVoiceStart} ref={state.conversationRef} data-dock-item="mic" />;
}

/** The button a composer that does not hold its own send slot shows below the bar (see `isActionsOutside`): Send, once something is typed. */
export function MobileFrameComposerActions({ state }: ComposerProps): ReactNode {
  return state.value.trim() === '' ? null
    : <IconButton label="Send" icon={<Icon icon={ArrowUpIcon} />} variant="ghost" onClick={() => state.submit(state.value)} data-dock-item="send" />;
}

/** `isActionsOutside`: a single-line bar (2026-10-27, direct feedback) whose Send button lives in a row below it,
 *  from MobileFrameComposerActions. The microphone stays inside the bar, at its right end (2026-11-06, direct feedback;
 *  theme/composer-mic.css lays the bar out as a row). */
export function MobileFrameComposer(props: ComposerProps & { isActionsOutside?: boolean }) {
  const { state, isActionsOutside = false } = props;
  const isEmpty = state.value.trim() === '';
  return <ChatBarComposer value={state.value} onChange={state.setValue} onSubmit={state.submit}
    placeholder="Ask anything" inputRef={state.inputRef} sendActions={microphone(props)}
    {...(isActionsOutside || isEmpty ? { sendButton: <></> } : {})} />;
}
