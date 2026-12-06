// Typing into whichever field has focus, the way a real keyboard does: through
// the browser's own editing commands, so inputs, textareas and contentEditable
// (the Astryx chat composer) all receive genuine `input` events, React's
// controlled values update, and undo still works. execCommand is deprecated
// but is still the only API that edits all three with native input events.

const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', 'password']);

/** A field the simulated keyboard types into: an editable text input, a textarea, or contentEditable. */
export function isTypingField(element: Element | null): element is HTMLElement {
  if (element instanceof HTMLInputElement) return TEXT_INPUT_TYPES.has(element.type) && !element.readOnly && !element.disabled;
  if (element instanceof HTMLTextAreaElement) return !element.readOnly && !element.disabled;
  return element instanceof HTMLElement && element.isContentEditable;
}

function edit(command: 'insertText' | 'delete', value?: string): void {
  if (!document.execCommand(command, false, value)) {
    throw new Error(`Simulated keyboard: the focused field refused execCommand('${command}')`);
  }
}

export function typeText(text: string): void {
  edit('insertText', text);
}

export function deleteBackward(): void {
  edit('delete');
}

/** The text between the field's start and the caret, for auto-capitalisation and the "." shortcut. */
export function textBeforeCaret(field: HTMLElement): string {
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    return field.value.slice(0, field.selectionStart ?? field.value.length);
  }
  const selection = document.getSelection();
  if (!selection || selection.rangeCount === 0 || !field.contains(selection.anchorNode)) return field.textContent ?? '';
  const range = document.createRange();
  range.selectNodeContents(field);
  range.setEnd(selection.getRangeAt(0).startContainer, selection.getRangeAt(0).startOffset);
  return range.toString();
}

/** Return: the field's own Enter handling first (the composer sends); otherwise submit its form, break a line, or dismiss. */
export function pressReturn(field: HTMLElement): void {
  const init = { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true };
  const isHandled = !field.dispatchEvent(new KeyboardEvent('keydown', init));
  field.dispatchEvent(new KeyboardEvent('keyup', init));
  if (isHandled) return;
  if (field instanceof HTMLInputElement) {
    if (field.form) field.form.requestSubmit();
    else field.blur();
    return;
  }
  typeText('\n');
}
