/**
 * Stand-in for `document.fonts`, which jsdom does not have. Install it before creating the
 * component under test, and undo it with `removeFakeFonts()` afterwards.
 *
 * Returns a function that finishes loading the web fonts. It resolves once the page has
 * had its chance to react.
 */
export function useFakeFonts(): () => Promise<void> {
  let finishLoading!: () => void;
  const ready = new Promise<void>((resolve) => (finishLoading = resolve));
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready } });

  return async () => {
    finishLoading();
    await ready;
  };
}

export function removeFakeFonts(): void {
  delete (document as { fonts?: unknown }).fonts;
}
