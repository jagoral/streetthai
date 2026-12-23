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
