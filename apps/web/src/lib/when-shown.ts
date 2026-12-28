/**
 * Resolves once the browser has painted what the page shows now. A page that was left, or that is in the background,
 * paints nothing, so there it waits until somebody looks at the page again, or for ever.
 */
export function whenShown(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}
