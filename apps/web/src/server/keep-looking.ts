import type { WideEventLogger } from "@streetthai/logging";

export interface KeepLookingOptions {
  readonly now: () => Date;
  readonly setTimer: (act: () => void, waitMs: number) => () => void;
  readonly logger: WideEventLogger;
}

/**
 * Looks when it is woken and when `look` says so. One look at a time: a call during a look starts another
 * one after it. `look` answers `null` when another server looks just now.
 */
export function keepLooking(
  look: () => Promise<Date | null>,
  { now, setTimer, logger }: KeepLookingOptions,
): () => void {
  let stopTimer: (() => void) | undefined;
  let isLooking = false;
  let isWoken = false;

  async function run() {
    isLooking = true;
    let next: Date | null = null;
    do {
      isWoken = false;
      try {
        next = await look();
      } catch (error) {
        next = null;
        const evt = logger.startEvent("pass.look");
        evt.setError(error);
        evt.emit();
      }
    } while (isWoken);
    isLooking = false;
    const waitMs = next === null ? againMs : next.getTime() - now().getTime();
    stopTimer?.();
    stopTimer = setTimer(wake, Math.min(Math.max(waitMs, shortestWaitMs), longestWaitMs));
  }

  function wake() {
    if (isLooking) isWoken = true;
    else void run();
  }

  return wake;
}

const againMs = 5 * 60_000;
const shortestWaitMs = 60_000;
const longestWaitMs = 60 * 60_000;
