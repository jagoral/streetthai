import { useCallback, useRef, useState, type RefCallback } from "react";
import { toError, type BillingApiClient } from "../../billing/api-client.ts";
import type { CheckoutTotals } from "../../billing/checkout-totals.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  PaddleLoadError,
  type PaddleCheckoutAdapter,
  type PaddleCheckoutEvent,
} from "../../billing/paddle-adapter.ts";
import { shownTheme, type PaintedTheme } from "../../components/theme-provider.tsx";

/** The checkout popup. The last one stays while the popup closes. */
export interface CheckoutForm {
  /** What the Learner agrees to comes first, and then Paddle's form. */
  readonly step: "agree" | "card";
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
 * How the Learner left Paddle's form: it was `completed`, nobody knows whether a payment runs (`unclear`), the card
 * was `declined`, or nothing happened (`left`). A `problem` came before the form was there.
 */
export type FormEnd =
  | { readonly kind: "completed" | "unclear" | "declined" | "left" }
  | { readonly kind: "problem"; readonly error: Error };

export interface CardFormOptions {
  readonly email: string;
  /** Whether Paddle does not know the buyer yet. */
  readonly isNewBuyer: boolean;
  /** Asks our server for the checkout. */
  readonly makeCheckout: () => Promise<string>;
  /** Aborts when the page closes. Then nothing more is called. */
  readonly signal: AbortSignal;
  /** Tells whether a payment may be under way, each time that changes. */
  readonly onPayment?: (isRunning: boolean) => void;
  /** Called once. */
  readonly onEnd: (end: FormEnd) => void;
}

export interface CheckoutFormControl {
  readonly form: CheckoutForm | null;
  /** The ref of the empty element that Paddle fills. */
  readonly formFrame: RefCallback<HTMLElement>;
  /** Shows the step before the card. `onLeave` is called when the Learner closes it. */
  showAgreement(email: string, onLeave: () => void): void;
  showCard(options: CardFormOptions): Promise<void>;
  leave(): void;
}

/** How long the popup waits for Paddle's form before it closes with a problem. */
export const FORM_TIMEOUT_MS = 15_000;

/** Paddle's form in our popup, for a new Thailand Pass and for another card. */
export function useCheckoutForm(
  billingApi: BillingApiClient,
  paddle: PaddleCheckoutAdapter,
  clock: Clock,
): CheckoutFormControl {
  const [form, setForm] = useState<CheckoutForm | null>(null);
  const leaveForm = useRef<() => void>(() => {});
  const frame = useRef<HTMLElement | null>(null);
  const giveFrame = useRef<(element: HTMLElement) => void>(() => {});

  const formFrame = useCallback((element: HTMLElement | null) => {
    frame.current = element;
    if (element !== null) giveFrame.current(element);
  }, []);

  function nextFrame(): Promise<HTMLElement> {
    const { promise, resolve } = Promise.withResolvers<HTMLElement>();
    giveFrame.current = resolve;
    if (frame.current !== null) resolve(frame.current);
    return promise;
  }

  function show(step: CheckoutForm["step"], email: string): PaintedTheme {
    const theme = shownTheme();
    setForm({ step, email, theme, isLoaded: false, isProcessing: false, totals: null });
    return theme;
  }

  function update(change: Partial<CheckoutForm>) {
    setForm((current) => current && { ...current, ...change });
  }

  async function showCard({
    email,
    isNewBuyer,
    makeCheckout,
    signal,
    onPayment = () => {},
    onEnd,
  }: CardFormOptions) {
    const closed = new AbortController();
    let isLoaded = false;
    let mayBePaid = false;
    let isDeclined = false;

    function end(how: FormEnd) {
      if (signal.aborted || closed.signal.aborted) return;
      closed.abort();
      onEnd(how);
    }

    function setPayment(isRunning: boolean, isProcessing = false) {
      mayBePaid = isRunning;
      onPayment(isRunning);
      update({ isProcessing });
    }

    function handleEvent(event: PaddleCheckoutEvent) {
      if (signal.aborted || closed.signal.aborted) return;
      switch (event.type) {
        case "checkout.loaded":
          isLoaded = true;
          update({ isLoaded });
          return;
        case "checkout.totals":
          update({ totals: event.totals });
          return;
        case "checkout.payment_started":
          isDeclined = false;
          setPayment(true, !event.inOwnWindow);
          return;
        case "checkout.form_returned":
          update({ isProcessing: false });
          return;
        case "checkout.payment_stopped":
          setPayment(false);
          return;
        case "checkout.payment_failed":
          isDeclined = true;
          setPayment(false);
          return;
        case "checkout.completed":
          end({ kind: "completed" });
          return;
        case "checkout.error":
          end(
            isLoaded
              ? { kind: "unclear" }
              : { kind: "problem", error: new PaddleLoadError("Paddle reported an error.") },
          );
          return;
        case "checkout.closed":
          leaveForm.current();
      }
    }

    async function limitLoading() {
      await clock.sleep(FORM_TIMEOUT_MS);
      if (isLoaded) return;
      end({ kind: "problem", error: new PaddleLoadError("Paddle's form did not load in time.") });
    }

    leaveForm.current = () =>
      end({ kind: mayBePaid ? "unclear" : isDeclined ? "declined" : "left" });
    const theme = show("card", email);
    try {
      const [config, transactionId] = await Promise.all([
        billingApi.getCheckoutConfig(),
        makeCheckout(),
      ]);
      if (signal.aborted || closed.signal.aborted) return;
      const opening = paddle.openCheckout({
        config,
        transactionId,
        customerEmail: isNewBuyer ? email : null,
        frame: nextFrame(),
        theme,
        signal: AbortSignal.any([signal, closed.signal]),
        onEvent: handleEvent,
      });
      if (!isLoaded) void limitLoading();
      await opening;
    } catch (error) {
      end({ kind: "problem", error: toError(error) });
    }
  }

  return {
    form,
    formFrame,
    showAgreement(email, onLeave) {
      leaveForm.current = onLeave;
      show("agree", email);
    },
    showCard,
    leave: () => leaveForm.current(),
  };
}
