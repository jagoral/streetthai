import {
  FREE_TRIAL_DAYS,
  LOCKED_BEFORE_PAYMENT_MS,
  MS_PER_DAY,
  parsePassSubscription,
  type PaddleSubscriptionStatus,
  type PassSubscription,
} from "@streetthai/entitlements";
import {
  PaddleRefusalError,
  type CheckoutAgreement,
  type PaddleSubscriptions,
} from "./paddle-subscriptions.ts";

export interface FakePaddleOptions {
  readonly now: () => Date;
}

export interface FakePayment {
  readonly transactionId: string;
  readonly subscriptionId: string;
  readonly periodStartsAt: Date;
  readonly periodEndsAt: Date;
  takenAt: Date | null;
  isGivenBack: boolean;
}

interface FakeSubscription {
  readonly id: string;
  readonly agreement: Partial<CheckoutAgreement>;
  status: PaddleSubscriptionStatus;
  startsAt: Date;
  endsAt: Date;
  isEndPlanned: boolean;
  changedAt: Date;
  isCardRefused: boolean;
}

/**
 * Paddle as its sandbox showed it on 2026-12-28. On a payment day a subscription becomes `active` with the
 * new month first; the card is charged seconds later, and only then a refused one becomes `past_due`. In the
 * last 30 minutes nothing can be cancelled. `messages` holds the raw bodies in the order they were sent.
 */
export function createFakePaddle({ now }: FakePaddleOptions) {
  const checkouts = new Map<string, FakeCheckout>();
  const subscriptions = new Map<string, FakeSubscription>();
  const payments: FakePayment[] = [];
  const messages: string[] = [];
  let refusal: PaddleRefusalError | null = null;
  let count = 0;
  let lastChangeMs = 0;

  const id = (prefix: string) => {
    count += 1;
    return `${prefix}_${count}`;
  };

  /** Each change has a later time than the one before, also within one millisecond of the test's clock. */
  function changeTime(): Date {
    lastChangeMs = Math.max(lastChangeMs + 1, now().getTime());
    return new Date(lastChangeMs);
  }

  const dataOf = (subscription: FakeSubscription) => ({
    id: subscription.id,
    status: subscription.status,
    customer_id: "ctm_1",
    updated_at: subscription.changedAt.toISOString(),
    custom_data: subscription.agreement,
    current_billing_period:
      subscription.status === "canceled"
        ? null
        : {
            starts_at: subscription.startsAt.toISOString(),
            ends_at: subscription.endsAt.toISOString(),
          },
    scheduled_change: subscription.isEndPlanned
      ? { action: "cancel", effective_at: subscription.endsAt.toISOString() }
      : null,
  });

  function change(subscription: FakeSubscription, next: Partial<FakeSubscription>) {
    Object.assign(subscription, next, { changedAt: changeTime() });
    messages.push(
      JSON.stringify({
        event_id: id("evt"),
        event_type:
          subscription.status === "canceled" ? "subscription.canceled" : "subscription.updated",
        occurred_at: subscription.changedAt.toISOString(),
        data: dataOf(subscription),
      }),
    );
  }

  function find(subscriptionId: string): FakeSubscription {
    const subscription = subscriptions.get(subscriptionId);
    if (subscription === undefined) throw new PaddleRefusalError("not_found", 404);
    return subscription;
  }

  const stateOf = (subscription: FakeSubscription): PassSubscription => {
    const state = parsePassSubscription(dataOf(subscription));
    if (state === null) throw new PaddleRefusalError("unreadable", 500);
    return state;
  };

  const chargeOf = (subscriptionId: string) =>
    payments.find(
      (payment) => payment.subscriptionId === subscriptionId && payment.takenAt === null,
    );

  function mustBeOpen(subscription: FakeSubscription) {
    if (refusal !== null) throw refusal;
    if (subscription.status === "canceled") {
      throw new PaddleRefusalError("subscription_update_when_canceled", 409);
    }
    const leftMs = subscription.endsAt.getTime() - now().getTime();
    const isNear = subscription.status !== "past_due" && leftMs <= LOCKED_BEFORE_PAYMENT_MS;
    if (isNear) throw new PaddleRefusalError("subscription_locked_renewal", 409);
  }

  function openCharge(subscription: FakeSubscription) {
    payments.push({
      transactionId: id("txn"),
      subscriptionId: subscription.id,
      periodStartsAt: subscription.startsAt,
      periodEndsAt: subscription.endsAt,
      takenAt: null,
      isGivenBack: false,
    });
  }

  /** The first second of a payment day: the new month, or the planned end. */
  function beginMonths() {
    for (const subscription of subscriptions.values()) {
      const { status, endsAt } = subscription;
      if (endsAt > now() || status === "canceled") continue;
      if (status === "past_due" || subscription.isEndPlanned) {
        change(subscription, { status: "canceled", isEndPlanned: false });
        dropCharge(subscription.id);
      } else {
        change(subscription, { status: "active", startsAt: endsAt, endsAt: monthAfter(endsAt) });
        openCharge(subscription);
      }
    }
  }

  function dropCharge(subscriptionId: string) {
    const open = chargeOf(subscriptionId);
    if (open !== undefined) payments.splice(payments.indexOf(open), 1);
  }

  /** Seconds later: the cards are charged. */
  function charge() {
    for (const payment of payments) {
      const subscription = find(payment.subscriptionId);
      if (payment.takenAt !== null || subscription.status !== "active") continue;
      if (subscription.isCardRefused) change(subscription, { status: "past_due" });
      else payment.takenAt = changeTime();
    }
  }

  const api: PaddleSubscriptions = {
    async createCheckout(agreement, freeDays) {
      if (refusal !== null) throw refusal;
      const transactionId = id("txn");
      checkouts.set(transactionId, { agreement, freeDays });
      return transactionId;
    },
    async read(subscriptionId) {
      const subscription = find(subscriptionId);
      return {
        subscription: stateOf(subscription),
        isCharging: subscription.status === "active" && chargeOf(subscriptionId) !== undefined,
        payments: payments.flatMap(({ takenAt, ...payment }) =>
          payment.subscriptionId === subscriptionId && takenAt !== null
            ? [{ ...payment, takenAt }]
            : [],
        ),
      };
    },
    listRunning: async () =>
      [...subscriptions.values()]
        .filter(({ status }) => status !== "canceled")
        .map(({ id: subscriptionId, agreement }) => ({
          subscriptionId,
          learnerId: agreement.learnerId ?? null,
          place: agreement.place ?? null,
        })),
    async planEnd(subscriptionId) {
      const subscription = find(subscriptionId);
      mustBeOpen(subscription);
      change(subscription, { isEndPlanned: true });
      return stateOf(subscription);
    },
    async keep(subscriptionId) {
      const subscription = find(subscriptionId);
      mustBeOpen(subscription);
      change(subscription, { isEndPlanned: false });
      return stateOf(subscription);
    },
    async end(subscriptionId) {
      const subscription = find(subscriptionId);
      mustBeOpen(subscription);
      dropCharge(subscriptionId);
      change(subscription, { status: "canceled", isEndPlanned: false });
      return stateOf(subscription);
    },
    async giveBack(transactionId) {
      if (refusal !== null) throw refusal;
      const payment = payments.find((found) => found.transactionId === transactionId);
      if (payment === undefined || payment.isGivenBack) {
        throw new PaddleRefusalError("adjustment_pending_refund_request", 400);
      }
      payment.isGivenBack = true;
    },
    async createCardChange(subscriptionId) {
      return `txn_card_${find(subscriptionId).id}`;
    },
  };

  return {
    api,
    messages,
    payments,
    beginMonths,
    charge,
    /** Everything that is due by now. */
    bill() {
      beginMonths();
      charge();
    },
    /** From now on Paddle refuses each change, for example because our key may not do it. */
    refuseWith(code: string | null, status = 403) {
      refusal = code === null ? null : new PaddleRefusalError(code, status);
    },
    /** Somebody finishes the card form. */
    finishCheckout(transactionId: string, isCardRefused = false): string {
      const checkout = checkouts.get(transactionId);
      if (checkout === undefined) throw new PaddleRefusalError("not_found", 404);
      return start(checkout.agreement, checkout.freeDays, isCardRefused);
    },
    /** A subscription that our server did not make. */
    startElsewhere: (agreement: Partial<CheckoutAgreement>) =>
      start(agreement, FREE_TRIAL_DAYS, false),
    /** A new card, or a later try, brings the money. */
    payLate(subscriptionId: string) {
      const subscription = find(subscriptionId);
      if (subscription.status !== "past_due") return;
      subscription.isCardRefused = false;
      change(subscription, { status: "active" });
      charge();
    },
    statusOf: (subscriptionId: string) => find(subscriptionId).status,
  };

  function start(
    agreement: Partial<CheckoutAgreement>,
    freeDays: number,
    isCardRefused: boolean,
  ): string {
    const startsAt = now();
    const isFree = freeDays > 0;
    const subscription: FakeSubscription = {
      id: id("sub"),
      agreement,
      status: isFree ? "trialing" : "active",
      startsAt,
      endsAt: isFree ? new Date(startsAt.getTime() + freeDays * MS_PER_DAY) : monthAfter(startsAt),
      isEndPlanned: false,
      changedAt: startsAt,
      isCardRefused,
    };
    subscriptions.set(subscription.id, subscription);
    change(subscription, {});
    if (!isFree) {
      openCharge(subscription);
      const payment = chargeOf(subscription.id);
      if (payment !== undefined) payment.takenAt = changeTime();
    }
    return subscription.id;
  }
}

export type FakePaddle = ReturnType<typeof createFakePaddle>;

interface FakeCheckout {
  readonly agreement: CheckoutAgreement;
  readonly freeDays: number;
}

const monthAfter = (at: Date) => new Date(at.getTime() + 30 * MS_PER_DAY);
