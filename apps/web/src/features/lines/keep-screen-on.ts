/**
 * Keeps the screen on until the returned function is called, as far as the browser can. It asks again when the Learner
 * comes back to the page, because a browser lets go of it when they leave.
 */
export function keepScreenOn(page: Document): () => void {
  const listening = new AbortController();
  let lock: WakeLockSentinel | undefined;
  const hold = async () => {
    if (!("wakeLock" in navigator) || page.visibilityState !== "visible") return;
    try {
      const next = await navigator.wakeLock.request("screen");
      if (listening.signal.aborted) await next.release();
      else lock = next;
    } catch {
      return;
    }
  };
  void hold();
  page.addEventListener("visibilitychange", () => void hold(), { signal: listening.signal });
  return () => {
    listening.abort();
    void lock?.release();
  };
}
