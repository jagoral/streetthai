import { BillingApiError } from "./api-client.ts";
import { PaymentOpenError } from "../lib/payment-hold.ts";
import { PaddleLoadError } from "./paddle-adapter.ts";

/**
 * UI action that raised a billing or auth error, used to choose static learner-facing copy.
 */
export const billingErrorContexts = [
  "send-code",
  "resend-code",
  "verify-code",
  "checkout",
] as const;

export type BillingErrorContext = (typeof billingErrorContexts)[number];

/**
 * Maps `BillingApiError` codes and checkout load errors to static learner-facing copy
 * without echoing raw server or SDK `error.message` strings.
 */
export function toBillingErrorCopy(caught: unknown, context: BillingErrorContext): string {
  if (caught instanceof PaymentOpenError) {
    return context === "verify-code"
      ? "Your code was right, but a payment is open in another tab, and signing in now would interrupt it. Finish the payment or close it. Then choose “Resend code” here, because this code is used up."
      : "A payment is open in another tab. Finish it or close it first, and then buy here.";
  }
  if (caught instanceof PaddleLoadError) {
    return "Could not open checkout. Check your connection and try again.";
  }
  if (caught instanceof BillingApiError) {
    if (caught.code === "offline" || caught.code === "network" || caught.status === 0) {
      return "You appear to be offline. Check your connection and try again.";
    }
    if (caught.code === "rate-limited" || caught.status === 429) {
      return "Too many attempts. Wait a minute and try again.";
    }
    if (caught.code === "service-unavailable" || caught.status === 503) {
      return "StreetThai is temporarily unavailable. Try again in a moment.";
    }
    if (caught.status === 401 && context === "verify-code") {
      return "That code isn't right or expired. Check the newest email.";
    }
    if (caught.code === "unauthorized" || caught.code === "session-ended") {
      return "Your session expired. Sign in again to continue.";
    }
    if (caught.status === 401) return "Could not check your account. Try again.";
    if (
      caught.code === "bad-request" ||
      caught.code === "validation" ||
      caught.status === 400 ||
      caught.status === 422
    ) {
      return invalidInputCopy[context];
    }
    if (caught.code === "internal" || caught.status >= 500) {
      return "Something went wrong on our side. Try again in a moment.";
    }
    return fallbackCopy[context];
  }
  return fallbackCopy[context];
}

const invalidInputCopy: Record<BillingErrorContext, string> = {
  "send-code": "Enter a valid email address.",
  "resend-code": "Could not resend the code. Check your email address and try again.",
  "verify-code": "That code isn't right. Check the newest email.",
  checkout: "Could not start checkout. Refresh the page and try again.",
};

const fallbackCopy: Record<BillingErrorContext, string> = {
  "send-code": "Could not send a sign-in code. Try again.",
  "resend-code": "Could not resend the code. Try again.",
  "verify-code": "Could not verify that code. Try again.",
  checkout: "Could not open checkout. Check your connection and try again.",
};
