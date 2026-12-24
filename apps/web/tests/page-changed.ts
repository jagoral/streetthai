/**
 * Resolves on the next change of the page, or after 4 ms without one. Before an `expect.poll` it
 * saves the sleep that a poll takes whenever it looks just before React commits.
 */
export function pageChanged(): Promise<void> {
  return new Promise((resolve) => {
    const observer = new MutationObserver(done);
    const timer = setTimeout(done, 4);
    observer.observe(document.body, { attributes: true, childList: true, subtree: true });

    function done(): void {
      observer.disconnect();
      clearTimeout(timer);
      resolve();
    }
  });
}

/** Waits for the page to change until `isReady`, without the sleeps of a poll. Gives up after some changes, so check after it. */
export async function pageReady(isReady: () => boolean): Promise<void> {
  for (let changes = 0; changes < 20 && !isReady(); changes += 1) await pageChanged();
}
