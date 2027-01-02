export interface FontsFromWorkerOptions {
  /** Whether a service worker answers for this page now. */
  readonly isInCharge?: () => boolean;
}

/**
 * Brings back the fonts that a page cannot load on the very first visit, once the signal is gone. Safari asks the network
 * for the fonts of a stylesheet that was there before the service worker, although the worker has them. The same
 * stylesheet loaded once more comes from the worker, and so do its fonts. Nothing happens while every font loads.
 */
export function askWorkerForLostFonts({
  isInCharge = () => (navigator.serviceWorker?.controller ?? null) !== null,
}: FontsFromWorkerOptions = {}): void {
  let isAsked = false;
  const ask = () => {
    if (isAsked || !isInCharge()) return;
    isAsked = true;
    for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'))
      if (namesFonts(link.sheet)) link.after(link.cloneNode());
  };
  // PLATFORM: WebKit sends no "loadingerror" for the font of a stylesheet (Safari 27.2), only this rejection.
  for (const font of document.fonts) font.loaded.catch(ask);
}

/** A stylesheet of another origin does not show its rules, and it is not in the worker either. */
function namesFonts(sheet: CSSStyleSheet | null): boolean {
  try {
    return [...(sheet?.cssRules ?? [])].some((rule) => rule instanceof CSSFontFaceRule);
  } catch {
    return false;
  }
}
