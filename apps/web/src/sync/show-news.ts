/** The part of the page that tells of a touch and of a return. */
export type TouchedPage = Pick<Window, "addEventListener"> & {
  readonly document: Pick<Document, "addEventListener" | "visibilityState">;
};

export interface ShowNewsOptions {
  readonly page: TouchedPage;
  readonly onArrival: (tell: () => void) => void;
  /** Lets every store read what the exchange has written. */
  readonly refresh: () => void;
}

/**
 * Shows progress from another device at once while nobody has touched the page since it opened or since somebody left
 * it for another window or came back to it. After a touch it waits for the next page, so that nothing changes under a finger. Answers what to call
 * when there is something new.
 */
export function createShowNews({ page, onArrival, refresh }: ShowNewsOptions): () => void {
  let isTouched = false;
  let isDue = false;

  function show(): void {
    isDue = false;
    refresh();
  }

  for (const touch of ["pointerdown", "keydown"] as const) {
    page.addEventListener(touch, () => (isTouched = true), { capture: true, passive: true });
  }
  page.document.addEventListener("visibilitychange", () => {
    if (page.document.visibilityState === "visible") isTouched = false;
  });
  page.addEventListener("blur", () => (isTouched = false));
  onArrival(() => {
    if (isDue) show();
  });
  return () => {
    if (isTouched) isDue = true;
    else show();
  };
}
