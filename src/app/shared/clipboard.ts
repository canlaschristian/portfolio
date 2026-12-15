/** Copies `text` to the clipboard and says whether that worked. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The Clipboard API is refused or missing (older browsers, non-HTTPS previews).
    return copyThroughField(text);
  }
}

/** The older way to copy: select the text in a temporary field and ask the browser to copy it. */
function copyThroughField(text: string): boolean {
  const focused = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  // Read-only keeps the on-screen keyboard closed; fixed in a corner, selecting it scrolls nothing.
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(field);
  field.focus({ preventScroll: true });
  field.select();

  let copied: boolean;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  field.remove();
  // The field took the focus; hand it back to the button that was pressed.
  if (focused instanceof HTMLElement) {
    focused.focus({ preventScroll: true });
  }
  return copied;
}
