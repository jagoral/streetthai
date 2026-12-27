import type { StreetThaiDb } from "@streetthai/db";
import { useCallback, useEffect, useRef, useState, type RefCallback } from "react";
import { toError, type BillingApiClient } from "../../billing/api-client.ts";
import type { CheckoutTotals } from "../../billing/checkout-totals.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  pollEntitlementActivation,
  refreshEntitlementFromServer,
  type EntitlementRefreshResult,
} from "../../billing/entitlement-sync.ts";
import { toBillingErrorCopy } from "../../billing/error-copy.ts";
import {
  PaddleLoadError,
  type PaddleCheckoutAdapter,
  type PaddleCheckoutEvent,
} from "../../billing/paddle-adapter.ts";
import { hasArrived, type PaymentNotes } from "../../billing/payment-note.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import { shownTheme, type PaintedTheme } from "../../components/theme-provider.tsx";
import { legalTextDate } from "../../legal/seller.ts";
import { isPaying, PaymentOpenError } from "../../lib/payment-hold.ts";

/** Everything a checkout talks to. */
export interface CheckoutAdapters {
  readonly db: StreetThaiDb;
  readonly billingApi: BillingApiClient;
  readonly paddle: PaddleCheckoutAdapter;
  readonly payments: PaymentNotes;
  readonly clock: Clock;
}

export type CheckoutPhase =
  | { readonly kind: "idle" | "opening" | "paying" | "checking" | "activating" | "timed_out" }
  | { readonly kind: "activated"; readonly expiresAt: Date };

/** Paddle's form in the checkout popup. The last one stays while the popup closes. */
export interface CheckoutForm {
  readonly email: string;
  /** The theme it opened with, which Paddle cannot change later. */
  readonly theme: PaintedTheme;
  readonly isLoaded: boolean;
  /** Whether a payment runs in the form, so that only Close leaves it. */
  readonly isProcessing: boolean;
  /** `null` until Paddle has answered. */
  readonly totals: CheckoutTotals | null;
}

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
  /** Called when nobody can say whether the payment went through. */
  readonly onUnclear: () => void;
}

export interface PassCheckout {
  readonly phase: CheckoutPhase;
  readonly message: CheckoutMessage | null;
  /** The form of the phase `paying`, or `null` before the first one. */
  readonly form: CheckoutForm | null;
  /** The ref of the empty element that Paddle fills. */
  readonly formFrame: RefCallback<HTMLElement>;
  start(options: CheckoutStart): Promise<void>;
  /** Leaves the form. When a payment may have gone through, it asks the server about it. */
  close(): void;
  /** Shows a problem that came up before a checkout could start. */
  fail(error: Error): void;
}

/** How long the popup waits for Paddle's form before it closes with a problem. */
export const FORM_TIMEOUT_MS = 15_000;

/**
 * Buys one Thailand Pass. It asks the server first and opens Paddle only when the answer matches the
 * screen, so nobody pays twice for a pass bought on another phone or by an earlier, unclear try. While a
 * payment is open in another tab, or an earlier one from this device may still reach the server, it does not open Paddle.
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
  const [form, setForm] = useState<CheckoutForm | null>(null);
  const attempt = useRef<AbortController | null>(null);
  const leaveForm = useRef<() => void>(() => {});
  const frame = useRef<HTMLElement | null>(null);
  const giveFrame = useRef<(element: HTMLElement) => void>(() => {});

  useEffect(() => () => attempt.current?.abort(), []);

  const formFrame = useCallback((element: HTMLElement | null) => {
    frame.current = element;
    if (element !== null) giveFrame.current(element);
  }, []);

  function fail(error: Error) {
    setPhase({ kind: "idle" });
    setMessage({ kind: "problem", text: toBillingErrorCopy(error, "checkout") });
  }

  function nextFrame(): Promise<HTMLElement> {
    const { promise, resolve } = Promise.withResolvers<HTMLElement>();
    giveFrame.current = resolve;
    if (frame.current !== null) resolve(frame.current);
    return promise;
  }

  function update(change: Partial<CheckoutForm>) {
    setForm((current) => current && { ...current, ...change });
  }

  async function start({
    session,
    consentedAt,
    shownExpiresAt,
    access,
    onAccessFound,
    onUnclear,
  }: CheckoutStart) {
    attempt.current?.abort();
    const { signal } = (attempt.current = new AbortController());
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
    const { expiresAt } = answer.cache;
    const earlier = payments.read(session.learnerId, clock.now());
    const isEarlierHere = earlier !== null && hasArrived(earlier, expiresAt);
    if (isEarlierHere) payments.clear(session.learnerId);
    if (expiresAt?.getTime() !== shownExpiresAt?.getTime()) {
      setPhase({ kind: "idle" });
      if (shownExpiresAt === null) onAccessFound();
      return;
    }

    const formClosed = new AbortController();
    let isLoaded = false;
    let mayBePaid = false;
    let isDeclined = false;

    function note(isPaid: boolean) {
      payments.write({
        learnerId: session.learnerId,
        previousExpiresAt: expiresAt,
        notedAt: clock.now(),
        isPaid,
      });
    }

    async function waitForPass(kind: "checking" | "activating", previousExpiresAt = expiresAt) {
      setPhase({ kind });
      const result = await pollEntitlementActivation({
        billingApi,
        db,
        clock,
        target: { expectedStatus: "thailand_pass", previousExpiresAt },
        signal,
      });
      if (signal.aborted) return;
      if (result.kind === "activated" && result.cache.expiresAt !== null) {
        payments.clear(session.learnerId);
        setPhase({ kind: "activated", expiresAt: result.cache.expiresAt });
      } else if (kind === "activating") {
        setPhase({ kind: "timed_out" });
      } else {
        payments.clear(session.learnerId);
        setPhase({ kind: "idle" });
        setMessage({ kind: "unclear" });
        onUnclear();
      }
    }

    function leave() {
      if (signal.aborted || formClosed.signal.aborted) return;
      formClosed.abort();
      if (mayBePaid) {
        void waitForPass("checking");
        return;
      }
      setPhase({ kind: "idle" });
      if (isDeclined) setMessage({ kind: "declined" });
    }

    function failToOpen(error: Error) {
      if (signal.aborted || formClosed.signal.aborted) return;
      formClosed.abort();
      fail(error);
    }

    function handleEvent(event: PaddleCheckoutEvent) {
      if (signal.aborted || formClosed.signal.aborted) return;
      switch (event.type) {
        case "checkout.loaded":
          isLoaded = true;
          update({ isLoaded });
          return;
        case "checkout.totals":
          update({ totals: event.totals });
          return;
        case "checkout.payment_started":
          mayBePaid = true;
          isDeclined = false;
          note(false);
          update({ isProcessing: !event.inOwnWindow });
          return;
        case "checkout.form_returned":
          update({ isProcessing: false });
          return;
        case "checkout.payment_stopped":
          mayBePaid = false;
          payments.clear(session.learnerId);
          update({ isProcessing: false });
          return;
        case "checkout.payment_failed":
          mayBePaid = false;
          payments.clear(session.learnerId);
          isDeclined = true;
          update({ isProcessing: false });
          return;
        case "checkout.completed":
          note(true);
          formClosed.abort();
          void waitForPass("activating");
          return;
        case "checkout.error":
          if (!isLoaded) {
            failToOpen(new PaddleLoadError("Paddle reported an error before its form."));
            return;
          }
          formClosed.abort();
          void waitForPass("checking");
          return;
        case "checkout.closed":
          leave();
      }
    }

    if (earlier !== null && !isEarlierHere) {
      await waitForPass(earlier.isPaid ? "activating" : "checking", earlier.previousExpiresAt);
      return;
    }

    async function limitLoading() {
      await clock.sleep(FORM_TIMEOUT_MS);
      if (!isLoaded) failToOpen(new PaddleLoadError("Paddle's form did not load in time."));
    }

    try {
      const config = await billingApi.getCheckoutConfig();
      if (signal.aborted) return;
      const theme = shownTheme();
      leaveForm.current = leave;
      setForm({
        email: session.email,
        theme,
        isLoaded: false,
        isProcessing: false,
        totals: null,
      });
      setPhase({ kind: "paying" });
      const opening = paddle.openCheckout({
        config,
        priceId: config.prices.pass90d,
        customerEmail: session.email,
        customData: { learnerId: session.learnerId, art16mConsentedAt: consentedAt, legalTextDate },
        frame: nextFrame(),
        theme,
        signal: AbortSignal.any([signal, formClosed.signal]),
        onEvent: handleEvent,
      });
      if (!isLoaded) void limitLoading();
      await opening;
    } catch (error) {
      failToOpen(toError(error));
    }
  }

  return { phase, message, form, formFrame, start, close: () => leaveForm.current(), fail };
}
