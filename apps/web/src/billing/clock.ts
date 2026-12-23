/**
 * Injectable clock and sleep seam so UI flows and activation polling stay deterministic in tests.
 */
export interface Clock {
  now(): Date;
  sleep(ms: number): Promise<void>;
}

/**
 * Wall-clock implementation instantiated at the composition root (`apps/web/src/router.tsx`).
 */
export function createSystemClock(): Clock {
  return {
    now: () => new Date(),
    sleep: (ms) =>
      new Promise((resolve) => {
        setTimeout(resolve, ms);
      }),
  };
}
