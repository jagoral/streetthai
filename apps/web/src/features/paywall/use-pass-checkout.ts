import type { StreetThaiDb } from "@streetthai/db";
import { useEffect, useRef, useState } from "react";
import { toError, type BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  pollEntitlementActivation,
  refreshEntitlementFromServer,
  type EntitlementRefreshResult,
} from "../../billing/entitlement-sync.ts";
import { toBillingErrorCopy } from "../../billing/error-copy.ts";
import type { PaddleCheckoutAdapter } from "../../billing/paddle-adapter.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import { legalTextDate } from "../../legal/seller.ts";

/** Everything a checkout talks to. */
export interface CheckoutAdapters {
  readonly db: StreetThaiDb;
  readonly billingApi: BillingApiClient;
  readonly paddle: PaddleCheckoutAdapter;
  readonly clock: Clock;
}

export type CheckoutPhase =
  | { readonly kind: "idle" | "opening" | "checking" | "activating" | "timed_out" }
  | { readonly kind: "activated"; readonly expiresAt: Date };

/**
 * Why the last try did not end in a Thailand Pass: the card was `declined`, nobody knows whether the
 * payment went through (`unclear`), or checkout never got that far (`problem`).
 */
export type CheckoutMessage =
  | { readonly kind: "declined" | "unclear" }
  | { readonly kind: "problem"; readonly text: string };

export interface CheckoutStart {
  readonly session: LearnerSession;
  readonly consentedAt: string;
  /** The end of the paid access on screen, or `null` when the screen shows none. */
  readonly shownExpiresAt: Date | null;
  /** The server's answer, when signing in has just asked for it. */
  readonly access?: EntitlementRefreshResult;
  /** Called when the server knows of paid access that the screen does not show. */
  readonly onAccessFound: () => void;
  /** Called when the Learner is back from Paddle after a declined payment. */
  readonly onBackFromDecline: () => void;
  /** Called when nobody can say whether the payment went through. */
  readonly onUnclear: () => void;
}

export interface PassCheckout {
  readonly phase: CheckoutPhase;
  readonly message: CheckoutMessage | null;
  start(options: CheckoutStart): Promise<void>;
  /** Shows a problem that came up before a checkout could start. */
  fail(error: Error): void;
}

/**
 * Buys one Thailand Pass. It asks the server first and opens Paddle only when the answer matches the
 * screen, so nobody pays twice for a pass bought on another phone or by an earlier, unclear try.
 */
export function usePassCheckout({ db, billingApi, paddle, clock }: CheckoutAdapters): PassCheckout {
  const [phase, setPhase] = useState<CheckoutPhase>({ kind: "idle" });
  const [message, setMessage] = useState<CheckoutMessage | null>(null);
  const attempt = useRef<AbortController | null>(null);

  useEffect(() => () => attempt.current?.abort(), []);

  function fail(error: Error) {
    setPhase({ kind: "idle" });
    setMessage({ kind: "problem", text: toBillingErrorCopy(error, "checkout") });
  }

  async function start({
    session,
    consentedAt,
    shownExpiresAt,
    access,
    onAccessFound,
    onBackFromDecline,
    onUnclear,
  }: CheckoutStart) {
    attempt.current?.abort();
    const { signal } = (attempt.current = new AbortController());
    setMessage(null);
    setPhase({ kind: "opening" });

    const answer = access ?? (await refreshEntitlementFromServer(billingApi, db, clock));
    if (signal.aborted) return;
    if (!answer.refreshed) {
      fail(answer.error);
      return;
    }
    const { expiresAt } = answer.cache;
    if (expiresAt?.getTime() !== shownExpiresAt?.getTime()) {
      setPhase({ kind: "idle" });
      if (shownExpiresAt === null) onAccessFound();
      return;
    }

    let waiting: AbortController | null = null;
    let paid = false;
    let declined = false;

    async function waitForPass(kind: "checking" | "activating") {
      waiting?.abort();
      const current = (waiting = new AbortController());
      setMessage(null);
      setPhase({ kind });
      const result = await pollEntitlementActivation({
        billingApi,
        db,
        clock,
        target: { expectedStatus: "thailand_pass", previousExpiresAt: expiresAt },
        signal: AbortSignal.any([signal, current.signal]),
      });
      if (signal.aborted || current.signal.aborted) return;
      if (result.kind === "activated" && result.cache.expiresAt !== null) {
        setPhase({ kind: "activated", expiresAt: result.cache.expiresAt });
      } else if (kind === "activating") {
        setPhase({ kind: "timed_out" });
      } else {
        setPhase({ kind: "idle" });
        setMessage({ kind: "unclear" });
        onUnclear();
      }
    }

    try {
      const config = await billingApi.getCheckoutConfig();
      if (signal.aborted) return;
      await paddle.openCheckout({
        config,
        priceId: config.prices.pass90d,
        customerEmail: session.email,
        customData: { learnerId: session.learnerId, art16mConsentedAt: consentedAt, legalTextDate },
        signal,
        onEvent: (event) => {
          if (signal.aborted || paid) return;
          switch (event.type) {
            case "checkout.loaded":
              return;
            case "checkout.completed":
              paid = true;
              void waitForPass("activating");
              return;
            case "checkout.payment_failed":
              if (waiting !== null) return;
              declined = true;
              setPhase({ kind: "idle" });
              setMessage({ kind: "declined" });
              return;
            case "checkout.error":
              if (waiting === null) void waitForPass("checking");
              return;
            case "checkout.closed":
              if (waiting !== null) return;
              setPhase({ kind: "idle" });
              if (declined) onBackFromDecline();
          }
        },
      });
    } catch (error) {
      if (!signal.aborted) fail(toError(error));
    }
  }

  return { phase, message, start, fail };
}
