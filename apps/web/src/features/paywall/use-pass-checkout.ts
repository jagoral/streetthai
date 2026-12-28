import type { StreetThaiDb } from "@streetthai/db";
import type { PassView } from "@streetthai/entitlements/client";
import { useEffect, useRef, useState } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  pollEntitlementActivation,
  refreshEntitlementFromServer,
  type EntitlementRefreshResult,
} from "../../billing/entitlement-sync.ts";
import { toBillingErrorCopy } from "../../billing/error-copy.ts";
import type { PaddleCheckoutAdapter } from "../../billing/paddle-adapter.ts";
import { localTimeZone } from "../../billing/pass-dates.ts";
import type { PaymentNotes } from "../../billing/payment-note.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import { legalTextDate } from "../../legal/seller.ts";
import { isPaying, PaymentOpenError } from "../../lib/payment-hold.ts";
import { offeredFreeDays } from "./offer.ts";
import { useCheckoutForm, type CheckoutFormControl, type FormEnd } from "./use-checkout-form.ts";

/** Everything a checkout talks to. */
export interface CheckoutAdapters {
  readonly db: StreetThaiDb;
  readonly billingApi: BillingApiClient;
  readonly paddle: PaddleCheckoutAdapter;
  readonly payments: PaymentNotes;
  readonly clock: Clock;
}

export type CheckoutPhase =
  | {
      readonly kind:
        | "idle"
        | "opening"
        | "agreeing"
        | "paying"
        | "checking"
        | "activating"
        | "timed_out";
    }
  | { readonly kind: "activated"; readonly pass: PassView | null };

/**
 * Why the last try did not end in a Thailand Pass: the card was `declined`, nobody knows whether it worked
 * (`unclear`), the account had its free days already, which the page did not know (`offer_changed`), or checkout
 * never got that far (`problem`).
 */
export type CheckoutMessage =
  | { readonly kind: "declined" | "unclear" | "offer_changed" }
  | { readonly kind: "problem"; readonly text: string };

export interface CheckoutStart {
  readonly session: LearnerSession;
  /** The free days on the page that the Learner has read. */
  readonly shownFreeDays: number;
  /** The server's answer, when signing in has just asked for it. */
  readonly access?: EntitlementRefreshResult;
}

export interface PassCheckout extends Pick<CheckoutFormControl, "form" | "formFrame"> {
  readonly phase: CheckoutPhase;
  readonly message: CheckoutMessage | null;
  start(options: CheckoutStart): Promise<void>;
  /** Goes from the agreement on to Paddle's form. */
  goOn(): void;
  /** Leaves the popup. When a payment may have gone through, it asks the server about it. */
  close(): void;
  /** Shows a problem that came up before a checkout could start. */
  fail(error: Error): void;
}

/**
 * Starts one Thailand Pass. It asks the server first and goes on only when the answer matches the page, so nobody
 * starts a second one, or pays at once after reading of free days. While a payment is open in another tab, or an
 * earlier one from this device may still reach the server, it does not open Paddle.
 */
export function usePassCheckout({
  db,
  billingApi,
  paddle,
  payments,
  clock,
}: CheckoutAdapters): PassCheckout {
  const [phase, setPhase] = useState<CheckoutPhase>({ kind: "idle" });
  const [message, setMessage] = useState<CheckoutMessage | null>(null);
  const { form, formFrame, showAgreement, showCard, leave } = useCheckoutForm(
    billingApi,
    paddle,
    clock,
  );
  const attempt = useRef<AbortController | null>(null);
  const openCard = useRef<() => void>(() => {});

  useEffect(() => () => attempt.current?.abort(), []);

  function stop(why: CheckoutMessage | null) {
    setPhase({ kind: "idle" });
    setMessage(why);
  }

  function fail(error: Error) {
    stop({ kind: "problem", text: toBillingErrorCopy(error, "checkout") });
  }

  async function start({ session, shownFreeDays, access }: CheckoutStart) {
    attempt.current?.abort();
    const { signal } = (attempt.current = new AbortController());
    const { learnerId, email } = session;
    setMessage(null);
    const isPayingElsewhere = await isPaying().catch(() => false);
    if (signal.aborted) return;
    if (isPayingElsewhere) {
      fail(new PaymentOpenError());
      return;
    }
    setPhase({ kind: "opening" });

    const answer = access ?? (await refreshEntitlementFromServer(billingApi, db, clock));
    if (signal.aborted) return;
    if (!answer.refreshed) {
      fail(answer.error);
      return;
    }
    const { expiresAt, pass, freeDays } = answer.cache;
    if (expiresAt !== null || pass?.phase === "payment_refused") {
      payments.clear(learnerId);
      stop(null);
      return;
    }

    async function waitForPass(kind: "checking" | "activating") {
      setPhase({ kind });
      const result = await pollEntitlementActivation({
        billingApi,
        db,
        clock,
        target: { expectedStatus: "subscription", previousExpiresAt: null },
        signal,
      });
      if (signal.aborted) return;
      if (result.kind === "activated") {
        payments.clear(learnerId);
        setPhase({ kind: "activated", pass: result.cache.pass });
      } else if (kind === "activating") {
        setPhase({ kind: "timed_out" });
      } else {
        payments.clear(learnerId);
        stop({ kind: "unclear" });
      }
    }

    function note(isPaid: boolean) {
      payments.write({ learnerId, previousExpiresAt: null, notedAt: clock.now(), isPaid });
    }

    function handleEnd(end: FormEnd) {
      switch (end.kind) {
        case "completed":
          note(true);
          void waitForPass("activating");
          return;
        case "unclear":
          void waitForPass("checking");
          return;
        case "declined":
          stop({ kind: "declined" });
          return;
        case "left":
          stop(null);
          return;
        case "problem":
          fail(end.error);
      }
    }

    const earlier = payments.read(learnerId, clock.now());
    if (earlier !== null) {
      await waitForPass(earlier.isPaid ? "activating" : "checking");
      return;
    }
    if (offeredFreeDays(freeDays) !== shownFreeDays) {
      stop({ kind: "offer_changed" });
      return;
    }

    openCard.current = () => {
      setPhase({ kind: "paying" });
      void showCard({
        email,
        isNewBuyer: true,
        makeCheckout: () =>
          billingApi.startPass({
            freeDays: shownFreeDays,
            legalTextDate,
            timeZone: localTimeZone(),
          }),
        signal,
        onPayment: (isRunning) => (isRunning ? note(false) : payments.clear(learnerId)),
        onEnd: handleEnd,
      });
    };
    showAgreement(email, () => stop(null));
    setPhase({ kind: "agreeing" });
  }

  return {
    phase,
    message,
    form,
    formFrame,
    start,
    goOn: () => openCard.current(),
    close: leave,
    fail,
  };
}
