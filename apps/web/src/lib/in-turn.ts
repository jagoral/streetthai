/** Runs one piece of work after another. */
export type InTurn = (work: () => Promise<void>) => Promise<void>;

/**
 * One turn at a time in all tabs of the app. The browser ends the turn of a tab that is gone. Where the
 * browser gives no locks, as with blocked storage, the work starts at once.
 */
export function inTurnAcrossTabs(name: string, openLocks = () => navigator.locks): InTurn {
  return async (work) => {
    let hasStarted = false;
    const start = () => {
      hasStarted = true;
      return work();
    };
    try {
      await openLocks().request(name, start);
    } catch (error) {
      if (hasStarted) throw error;
      await start();
    }
  };
}
