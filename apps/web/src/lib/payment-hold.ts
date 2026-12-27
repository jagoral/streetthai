const paymentLock = "streetthai.paying";

/**
 * Tells all tabs that a payment is open in this one, until the answer is called or the tab is gone. Another area would
 * load this tab anew, and somebody could then think that they have to pay again.
 */
export function holdPayment(
  openLocks: () => Pick<LockManager, "request"> = () => navigator.locks,
): () => void {
  const { promise: isOver, resolve: end } = Promise.withResolvers<void>();
  try {
    void openLocks()
      .request(paymentLock, { mode: "shared" }, () => isOver)
      .catch(() => undefined);
  } catch {
    return end;
  }
  return end;
}

/** Whether a payment is open in any tab of this browser. */
export async function isPaying(
  openLocks: () => Pick<LockManager, "query"> = () => navigator.locks,
): Promise<boolean> {
  const { held = [], pending = [] } = await openLocks().query();
  return [...held, ...pending].some(({ name }) => name === paymentLock);
}

/** The answer must wait for the payment in another tab. */
export class PaymentOpenError extends Error {
  constructor() {
    super("A payment is open in another tab");
    this.name = "PaymentOpenError";
  }
}
