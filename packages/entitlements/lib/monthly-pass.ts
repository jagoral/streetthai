import type { StoredEntitlement } from "./store.ts";
import { MS_PER_DAY } from "./state-machine.ts";

/** What the monthly Thailand Pass costs. The only place in the code that says it. */
export const MONTHLY_PASS_PRICE = { cents: 999, currency: "USD" } as const;

/** How many days are free for an account that never had a Thailand Pass. */
export const FREE_TRIAL_DAYS = 7;

/** Paddle refuses each change of a subscription this long before a payment. */
export const LOCKED_BEFORE_PAYMENT_MS = 30 * 60_000;

/** Paddle takes a payment a minute or two after its hour. So long the Pass stays open without news. */
export const PAYMENT_HOUR_MS = 60 * 60_000;

export const paddleSubscriptionStatuses = [
  "trialing",
  "active",
  "past_due",
  "paused",
  "canceled",
] as const;

export type PaddleSubscriptionStatus = (typeof paddleSubscriptionStatuses)[number];

/** The whole state of one subscription, as each message and each answer of Paddle carries it. */
export interface PassSubscription {
  readonly subscriptionId: string;
  readonly customerId: string | null;
  readonly status: PaddleSubscriptionStatus;
  /** The free days, or the month that runs. A canceled subscription has none. */
  readonly period: { readonly startsAt: Date; readonly endsAt: Date } | null;
  readonly isEndPlanned: boolean;
  /** Paddle's own time of the change. A newer state has a later one. */
  readonly changedAt: Date;
}

/** One payment above $0 that Paddle has taken. */
export interface PassPayment {
  readonly transactionId: string;
  readonly takenAt: Date;
  readonly periodStartsAt: Date;
  /** Whether somebody already asked Paddle to give it back. */
  readonly isGivenBack: boolean;
}

/** What a look sees of one subscription. */
export interface PassSight {
  /** Our row of the account, or `null` when our database never knew it. */
  readonly row: StoredEntitlement | null;
  readonly isAccountDeleted: boolean;
  readonly subscription: PassSubscription;
  readonly payments: readonly PassPayment[];
  /** Whether Paddle is charging the card right now, so that nobody knows yet how it ends. */
  readonly isCharging: boolean;
  /** Whether the subscription that our row names runs at Paddle, when it is another one than this. */
  readonly isOtherRunning: boolean;
  readonly now: Date;
}

/** The one thing to do next for a subscription, or `null` when all is as it should be. */
export type PassStep =
  | { readonly type: "write"; readonly row: StoredEntitlement }
  | { readonly type: "give_back"; readonly transactionId: string }
  | { readonly type: "end"; readonly reason: PassEndReason }
  | { readonly type: "plan_end" }
  | { readonly type: "report_unknown_account" }
  | null;

export type PassEndReason = "account_deleted" | "second_subscription" | "cancelled";

/**
 * The look of `specs/tla/PassMonthly.tla`: first our row, then the money, then the end. Each step is done
 * alone and followed by a new look, so a crash in between leaves nothing half done.
 */
export function nextPassStep(sight: PassSight): PassStep {
  const { row, subscription, payments, isAccountDeleted, isCharging, now } = sight;
  if (row === null) return { type: "report_unknown_account" };

  if (!isAccountDeleted) {
    const caughtUp = caughtUpRow(row, subscription, payments);
    if (caughtUp !== null) return { type: "write", row: caughtUp };
  }

  const unowed = payments.find((payment) => isUnowed(payment, sight));
  if (unowed !== undefined) return { type: "give_back", transactionId: unowed.transactionId };

  if (!isRunning(subscription.status) || isCharging || isLocked(subscription, now)) return null;
  const reason = endReason(sight);
  if (reason !== null) return { type: "end", reason };
  const isCancelOpen =
    isOf(row, subscription) && row.cancelAskedAt !== null && !subscription.isEndPlanned;
  return isCancelOpen ? { type: "plan_end" } : null;
}

/** Whether Paddle would still take money for a subscription in this state. */
export function isRunning(status: PaddleSubscriptionStatus | null): boolean {
  return status === "trialing" || status === "active" || status === "past_due";
}

/**
 * Whether a subscription may become the one of the account. A second one never replaces one that runs, and
 * never brings free days again.
 */
export function mayTakeOver(row: StoredEntitlement, subscription: PassSubscription): boolean {
  if (row.paddleSubscriptionId === null || isOf(row, subscription)) {
    return isOf(row, subscription) || subscription.status !== "canceled";
  }
  return (
    !isRunning(row.paddleStatus) &&
    (subscription.status === "active" || subscription.status === "past_due")
  );
}

/** What a message writes into the row, or `null` when it is older than the row or not for it. */
export function rowAfterMessage(
  row: StoredEntitlement,
  subscription: PassSubscription,
): StoredEntitlement | null {
  const isOld =
    row.lastEventOccurredAt !== null && subscription.changedAt < row.lastEventOccurredAt;
  return isOld || !mayTakeOver(row, subscription) ? null : written(row, subscription, "message");
}

/** The row after "Turn it on again", which Paddle has already confirmed with `subscription`. */
export function rowTurnedOnAgain(
  row: StoredEntitlement,
  subscription: PassSubscription,
): StoredEntitlement {
  return written({ ...row, cancelAskedAt: null }, subscription, "message");
}

/** Until when the row opens everything. While a payment is expected, that is an hour after its time. */
export function passOpenUntil(row: StoredEntitlement): Date | null {
  if (row.expiresAt === null || !isPaymentExpected(row)) return row.expiresAt;
  return new Date(row.expiresAt.getTime() + PAYMENT_HOUR_MS);
}

/** Whether Paddle will take a payment at the end of the period, as far as our row knows. */
export function isPaymentExpected(row: StoredEntitlement): boolean {
  return (
    row.cancelAskedAt === null && (row.paddleStatus === "trialing" || row.paddleStatus === "active")
  );
}

/**
 * How many days are free in a new checkout: 7 for an account that never had a Pass, the days left of a
 * 90-day Pass that still runs, and none for everybody else.
 */
export function freeDaysFor(row: StoredEntitlement | null, now: Date): number {
  if (row === null || row.lastEventOccurredAt === null) return FREE_TRIAL_DAYS;
  if (row.status !== "thailand_pass" || row.expiresAt === null) return 0;
  return Math.max(0, Math.ceil((row.expiresAt.getTime() - now.getTime()) / MS_PER_DAY));
}

type Sight = "message" | "paid" | "unpaid";

/**
 * Paddle moves the period on also when the card was refused, so a refused month ends where it began. After a
 * cancel a message leaves the end alone, because only a look sees whether the month was paid before it.
 */
function written(
  row: StoredEntitlement,
  subscription: PassSubscription,
  sight: Sight,
): StoredEntitlement {
  const { status, period, changedAt } = subscription;
  const cancelAskedAt = isOf(row, subscription) ? row.cancelAskedAt : null;
  const isPaidUp = cancelAskedAt === null || status === "trialing" || sight === "paid";
  let expiresAt = row.expiresAt;
  if (period !== null && (status === "trialing" || status === "active")) {
    if (isPaidUp) expiresAt = period.endsAt;
    else if (sight === "unpaid") expiresAt = period.startsAt;
  } else if (period !== null && status === "past_due") {
    expiresAt = period.startsAt;
  }
  const last = row.lastEventOccurredAt;
  return {
    ...row,
    status: "subscription",
    expiresAt,
    subscriptionActive: isRunning(status),
    paddleStatus: status,
    paddleSubscriptionId: subscription.subscriptionId,
    paddleCustomerId: subscription.customerId ?? row.paddleCustomerId,
    lastEventOccurredAt: last !== null && last > changedAt ? last : changedAt,
    cancelAskedAt: cancelAskedAt ?? (subscription.isEndPlanned ? changedAt : null),
    remindedAt: isOf(row, subscription) ? row.remindedAt : null,
  };
}

function caughtUpRow(
  row: StoredEntitlement,
  subscription: PassSubscription,
  payments: readonly PassPayment[],
): StoredEntitlement | null {
  if (!mayTakeOver(row, subscription)) return null;
  const { cancelAskedAt } = row;
  const isPaid = payments.some(
    ({ isGivenBack, periodStartsAt, takenAt }) =>
      !isGivenBack &&
      periodStartsAt.getTime() === subscription.period?.startsAt.getTime() &&
      (cancelAskedAt === null || takenAt <= cancelAskedAt),
  );
  const next = written(row, subscription, isPaid ? "paid" : "unpaid");
  const isSame =
    isOf(row, subscription) &&
    next.paddleStatus === row.paddleStatus &&
    next.expiresAt?.getTime() === row.expiresAt?.getTime() &&
    next.cancelAskedAt?.getTime() === row.cancelAskedAt?.getTime();
  return isSame ? null : next;
}

function isSecond({ row, subscription, isOtherRunning }: PassSight): boolean {
  if (row === null || row.paddleSubscriptionId === null || isOf(row, subscription)) return false;
  return isOtherRunning || subscription.status === "trialing";
}

/**
 * Whether nobody owed a payment. Of a deleted account that is what our row does not know, and what was taken
 * since the last look, because nobody knows the minute of the deletion.
 */
function isUnowed(payment: PassPayment, sight: PassSight): boolean {
  const { row, subscription, isAccountDeleted, now } = sight;
  if (payment.isGivenBack || row === null) return false;
  if (isAccountDeleted) {
    return (
      !isOf(row, subscription) ||
      row.expiresAt === null ||
      payment.periodStartsAt >= row.expiresAt ||
      now.getTime() - payment.takenAt.getTime() <= sinceLastLookMs
    );
  }
  if (isSecond(sight)) return true;
  return (
    isOf(row, subscription) && row.cancelAskedAt !== null && payment.takenAt > row.cancelAskedAt
  );
}

function endReason(sight: PassSight): PassEndReason | null {
  const { row, subscription, payments, isAccountDeleted } = sight;
  if (isAccountDeleted) return "account_deleted";
  if (isSecond(sight)) return "second_subscription";
  if (row === null || !isOf(row, subscription) || row.cancelAskedAt === null) return null;
  const { cancelAskedAt } = row;
  const isPaidAfterwards = payments.some(({ takenAt }) => takenAt > cancelAskedAt);
  return subscription.status === "past_due" || isPaidAfterwards ? "cancelled" : null;
}

function isLocked({ status, period }: PassSubscription, now: Date): boolean {
  if (status === "past_due" || period === null) return false;
  return period.endsAt.getTime() - now.getTime() <= LOCKED_BEFORE_PAYMENT_MS;
}

function isOf(row: StoredEntitlement, subscription: PassSubscription): boolean {
  return row.paddleSubscriptionId === subscription.subscriptionId;
}

/** A look comes every hour. The second hour is for one that came late. */
const sinceLastLookMs = 2 * 60 * 60_000;
