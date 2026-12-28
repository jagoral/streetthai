import {
  isPaymentExpected,
  isRunning,
  nextPassStep,
  passOpenUntil,
  rowTurnedOnAgain,
  type AccountSight,
  type EntitlementStore,
  type StoredEntitlement,
} from "@streetthai/entitlements";
import type { WideEvent, WideEventLogger } from "@streetthai/logging";
import type { EmailSender, OutgoingEmail } from "./auth.ts";
import { isLockedBeforePayment, type PaddleSubscriptions } from "./paddle-subscriptions.ts";
import {
  cancelMail,
  paidStartMail,
  reminderMail,
  trialStartMail,
  type PassMailFacts,
} from "./pass-mail.ts";

export interface PassKeeperOptions {
  readonly now: () => Date;
  readonly logger: WideEventLogger;
  readonly store: EntitlementStore;
  readonly paddle: PaddleSubscriptions;
  /** Where this server runs. It looks only after checkouts that were made here. */
  readonly place: string;
  readonly emailSender: EmailSender;
  readonly emailFrom: string;
  /** Who reads the alarms: our support address. */
  readonly alarmTo: string;
  readonly appUrl: string;
  /** The email of an account, or `null` when it was deleted. */
  readonly emailOf: (learnerId: string) => Promise<string | null>;
}

/** How a cancel, or taking one back, ended. */
export type PassChangeOutcome = "done" | "not_running" | "locked" | "refused";

export interface PassKeeper {
  /** Compares all our subscriptions with Paddle and does what is due. Answers when to come back. */
  look(): Promise<Date>;
  /** Does the same for one Learner. */
  settle(learnerId: string): Promise<void>;
  cancel(learnerId: string): Promise<PassChangeOutcome>;
  turnOnAgain(learnerId: string): Promise<PassChangeOutcome>;
  /** Sends the first email. Call it only for a checkout that was made here. */
  welcome(learnerId: string): Promise<void>;
  /** Sends an alarm to us. Answers whether it was sent. */
  tellUs(subject: string, text: string): Promise<boolean>;
}

/** Does at Paddle what the rules in `specs/tla/PassMonthly.tla` ask for, and sends our emails. */
export function createPassKeeper(options: PassKeeperOptions): PassKeeper {
  const { now, logger, store, paddle, place, emailSender, emailFrom, alarmTo, appUrl, emailOf } =
    options;
  let failuresInARow = 0;
  // SHORTCUT: forgotten at a restart, so a deploy can repeat an alarm; keep it in the database when that is a nuisance
  const toldAt = new Map<string, number>();

  async function withEvent(op: string, facts: object, act: (evt: WideEvent) => Promise<void>) {
    const evt = logger.startEvent(op);
    evt.set({ ...facts });
    try {
      await act(evt);
      return true;
    } catch (error) {
      if (isLockedBeforePayment(error)) {
        evt.set({ skipped: "locked_before_payment" });
        return true;
      }
      evt.setError(error);
      return false;
    } finally {
      evt.emit();
    }
  }

  async function look(): Promise<Date> {
    let isWhole = true;
    const looked = await withEvent("pass.look", { place }, async (evt) => {
      const [listed, subscribed] = await Promise.all([
        paddle.listRunning(),
        store.listSubscribed(),
      ]);
      const ours = listed.filter((found) => found.place === place);
      const byLearner = new Map<string, string[]>(subscribed.map((learnerId) => [learnerId, []]));
      for (const { learnerId, subscriptionId } of ours) {
        if (learnerId === null) continue;
        byLearner.set(learnerId, [...(byLearner.get(learnerId) ?? []), subscriptionId]);
      }
      const sights = await store.lookAt([...byLearner.keys()]);
      const deleted = sights.filter(({ row, isAccountThere }) => row !== null && !isAccountThere);
      const isTooMany = deleted.length > mostDeletedAtOnce;
      evt.set({ runningCount: ours.length, deletedCount: deleted.length, alarm: isTooMany });
      if (isTooMany) {
        await tellUsOnceADay(
          "too_many_deleted",
          "too many deleted accounts at once",
          `${deleted.length} accounts with a subscription seem to be deleted. Nothing was ended for them. Is this the right database?`,
        );
      }
      // SHORTCUT: about 4 requests for each Learner, one after another; go parallel and slower above 50 Learners,
      // because Paddle allows 240 requests a minute
      for (const { learnerId, isAccountThere } of sights) {
        if (isTooMany && !isAccountThere) continue;
        const subscriptionIds = byLearner.get(learnerId) ?? [];
        const isDone = await withEvent("pass.settle", { learnerId }, (inner) =>
          settleAll(learnerId, subscriptionIds, inner),
        );
        isWhole &&= isDone;
      }
    });
    failuresInARow = looked && isWhole ? 0 : failuresInARow + 1;
    if (failuresInARow >= firstAlarmAfter) {
      await tellUsOnceADay(
        "look_fails",
        "the look at Paddle fails",
        `It failed ${failuresInARow} times in a row. The server keeps trying. Look for "pass.look" and "pass.settle" in the log.`,
      );
    }
    return nextLookAt();
  }

  async function nextLookAt(): Promise<Date> {
    const hourlyMs = now().getTime() + lookEveryMs;
    if (failuresInARow > 0) return new Date(now().getTime() + lookAgainMs);
    const sights = await store.lookAt(await store.listSubscribed());
    const paymentsMs = sights.flatMap(({ row }) =>
      row !== null && row.expiresAt !== null && isPaymentExpected(row)
        ? [Math.max(row.expiresAt.getTime(), now().getTime()) + lookAgainMs]
        : [],
    );
    return new Date(Math.min(hourlyMs, ...paymentsMs));
  }

  async function settleAll(learnerId: string, listed: readonly string[], evt: WideEvent) {
    const [before] = await store.lookAt([learnerId]);
    const own = before?.row?.paddleSubscriptionId ?? null;
    const others = listed.filter((id) => id !== own);
    for (const subscriptionId of own === null ? others : [own, ...others]) {
      await settleOne(learnerId, subscriptionId, evt);
    }
    if (own !== null && listed.includes(own)) await remindIfDue(learnerId, evt);
  }

  /** One step, then a new look, until nothing is left to do. */
  async function settleOne(learnerId: string, subscriptionId: string, evt: WideEvent) {
    const done: string[] = [];
    while (done.length < mostSteps) {
      const seen = await paddle.read(subscriptionId);
      const [account] = await store.lookAt([learnerId]);
      const sight = {
        ...seen,
        row: account?.row ?? null,
        isAccountDeleted: account?.isAccountThere === false,
        isOtherRunning: await isOtherRunning(account, subscriptionId),
        now: now(),
      };
      const step = nextPassStep(sight);
      if (step === null) return;
      done.push(step.type);
      evt.set({ subscriptionId, steps: [...done] });
      switch (step.type) {
        case "write": {
          let isNew = false;
          await store.changeRow(
            learnerId,
            (row) => {
              const again = nextPassStep({ ...sight, row });
              if (again?.type !== "write") return null;
              isNew = row.paddleSubscriptionId !== again.row.paddleSubscriptionId;
              return again.row;
            },
            now(),
          );
          if (isNew) await welcome(learnerId);
          break;
        }
        case "give_back":
          await paddle.giveBack(step.transactionId);
          break;
        case "end":
          evt.set({ endReason: step.reason });
          await paddle.end(subscriptionId);
          break;
        case "plan_end":
          await paddle.planEnd(subscriptionId);
          break;
        case "report_unknown_account":
          evt.set({ alarm: true });
          await tellUsOnceADay(
            `unknown_account:${subscriptionId}`,
            "a subscription without an account",
            `Our database does not know the account of ${subscriptionId}. Nothing was ended, so Paddle goes on taking money. Look at it in Paddle.`,
          );
          return;
      }
    }
    throw new PassStepsError(subscriptionId);
  }

  async function isOtherRunning(account: AccountSight | undefined, subscriptionId: string) {
    const other = account?.row?.paddleSubscriptionId ?? null;
    if (other === null || other === subscriptionId) return false;
    return isRunning((await paddle.read(other)).subscription.status);
  }

  async function remindIfDue(learnerId: string, evt: WideEvent) {
    const [account] = await store.lookAt([learnerId]);
    const row = account?.row ?? null;
    if (account?.isAccountThere !== true || row === null || row.expiresAt === null) return;
    const leftMs = row.expiresAt.getTime() - now().getTime();
    const isDue =
      row.paddleStatus === "trialing" &&
      row.cancelAskedAt === null &&
      row.remindedAt === null &&
      leftMs > 0 &&
      leftMs <= remindBeforeMs;
    if (!isDue) return;
    await mail(learnerId, row, reminderMail);
    await store.changeRow(learnerId, (current) => ({ ...current, remindedAt: now() }), now());
    evt.set({ reminded: true });
  }

  async function mail(
    learnerId: string,
    row: StoredEntitlement,
    write: (facts: PassMailFacts) => OutgoingEmail,
  ) {
    const to = await emailOf(learnerId);
    if (to === null || row.expiresAt === null) return;
    const { timeZone, expiresAt: paysAt } = row;
    await emailSender.send(write({ from: emailFrom, to, paysAt, timeZone, appUrl }));
  }

  /** Paddle sends its own emails too, so one that is lost here takes nothing away. */
  async function welcome(learnerId: string) {
    await withEvent("pass.welcome", { learnerId }, async () => {
      const row = await store.getByLearnerId(learnerId);
      if (row === null) return;
      await mail(learnerId, row, row.paddleStatus === "trialing" ? trialStartMail : paidStartMail);
    });
  }

  async function runningSubscription(learnerId: string) {
    const row = await store.getByLearnerId(learnerId);
    return row !== null && isRunning(row.paddleStatus) ? row.paddleSubscriptionId : null;
  }

  /**
   * Writes the wish down first, so that a payment after it goes back whatever happens next. When Paddle did
   * not plan the end, the wish is taken out again and the Learner is told that nothing was cancelled.
   */
  async function cancel(learnerId: string): Promise<PassChangeOutcome> {
    const subscriptionId = await runningSubscription(learnerId);
    if (subscriptionId === null) return "not_running";
    const askedAt = now();
    const row = await store.changeRow(
      learnerId,
      (current) => (current.cancelAskedAt === null ? { ...current, cancelAskedAt: askedAt } : null),
      askedAt,
    );
    const confirm = async () => {
      if (row !== null) await confirmCancel(learnerId, row);
      return "done" as const;
    };
    try {
      if (row?.paddleStatus === "past_due") await settle(learnerId);
      else await paddle.planEnd(subscriptionId);
      return await confirm();
    } catch (error) {
      if (isLockedBeforePayment(error)) return confirm();
      const { subscription } = await paddle
        .read(subscriptionId)
        .catch(() => ({ subscription: null }));
      if (subscription !== null && (subscription.isEndPlanned || !isRunning(subscription.status))) {
        return confirm();
      }
      await store.changeRow(
        learnerId,
        (current) =>
          current.cancelAskedAt?.getTime() === askedAt.getTime()
            ? { ...current, cancelAskedAt: null }
            : null,
        now(),
      );
      await reportRefusal("cancel", subscriptionId, error);
      return "refused";
    }
  }

  /** The cancel counts already, so an email that is lost takes nothing away. */
  async function confirmCancel(learnerId: string, row: StoredEntitlement) {
    await withEvent("pass.cancel_mail", { learnerId }, async () => {
      const to = await emailOf(learnerId);
      if (to === null) return;
      await emailSender.send(
        cancelMail({
          from: emailFrom,
          to,
          openUntil: row.paddleStatus === "past_due" ? null : row.expiresAt,
          isInFreeDays: row.paddleStatus === "trialing",
          timeZone: row.timeZone,
          appUrl,
        }),
      );
    });
  }

  async function turnOnAgain(learnerId: string): Promise<PassChangeOutcome> {
    const subscriptionId = await runningSubscription(learnerId);
    if (subscriptionId === null) return "not_running";
    try {
      const subscription = await paddle.keep(subscriptionId);
      await store.changeRow(learnerId, (row) => rowTurnedOnAgain(row, subscription), now());
      return "done";
    } catch (error) {
      if (isLockedBeforePayment(error)) return "locked";
      await reportRefusal("turn_on_again", subscriptionId, error);
      return "refused";
    }
  }

  async function reportRefusal(wish: string, subscriptionId: string, error: unknown) {
    const evt = logger.startEvent("pass.refused");
    evt.set({ wish, subscriptionId });
    evt.setError(error);
    evt.emit();
    await tellUs(
      `Paddle did not do "${wish}"`,
      `Subscription ${subscriptionId}: ${error instanceof Error ? error.message : "unknown"}. The Learner was told that it did not work.`,
    );
  }

  async function settle(learnerId: string) {
    const evt = logger.startEvent("pass.settle");
    evt.set({ learnerId });
    try {
      await settleAll(learnerId, [], evt);
    } catch (error) {
      evt.setError(error);
      throw error;
    } finally {
      evt.emit();
    }
  }

  async function tellUs(subject: string, text: string) {
    return withEvent("pass.alarm", { alarm: subject }, () =>
      emailSender.send({
        from: emailFrom,
        to: alarmTo,
        subject: `StreetThai alarm: ${subject}`,
        text,
      }),
    );
  }

  /** Sends the alarm of a case that every look finds again. The log has it each time. */
  async function tellUsOnceADay(caseId: string, subject: string, text: string) {
    const lastMs = toldAt.get(caseId);
    if (lastMs !== undefined && now().getTime() - lastMs < 24 * 60 * 60_000) return;
    if (await tellUs(subject, text)) toldAt.set(caseId, now().getTime());
  }

  return { look, settle, cancel, turnOnAgain, welcome, tellUs };
}

/** A subscription needed more steps than any story of it can have. */
export class PassStepsError extends Error {
  constructor(subscriptionId: string) {
    super(`The work on ${subscriptionId} does not come to an end`);
    this.name = "PassStepsError";
  }
}

/** Whether Paddle should have sent news by now, so that somebody who paid may be locked out. */
export function isNewsOverdue(row: StoredEntitlement, now: Date): boolean {
  const openUntil = passOpenUntil(row);
  return isPaymentExpected(row) && openUntil !== null && openUntil <= now;
}

const lookEveryMs = 60 * 60_000;
const lookAgainMs = 5 * 60_000;
const remindBeforeMs = 2 * 24 * 60 * 60_000;
const mostDeletedAtOnce = 3;
const mostSteps = 8;
const firstAlarmAfter = 3;
