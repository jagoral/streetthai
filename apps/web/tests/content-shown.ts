/**
 * Resolves on the change that replaces a screen's loading fallback with its content. React keeps a
 * fallback up for 300 ms, and `expect.element` retries a missing element at 270 ms and then only at
 * 770 ms, so without this each mounted screen waits half a second for nothing.
 */
export function contentShown(container: Element): Promise<void> {
  return new Promise((resolve) => {
    const observer = new MutationObserver(check);
    observer.observe(container, { childList: true, subtree: true, characterData: true });
    check();

    function check(): void {
      const text = container.textContent;
      if (text === "" || text.includes("Loading ")) return;
      observer.disconnect();
      resolve();
    }
  });
}
