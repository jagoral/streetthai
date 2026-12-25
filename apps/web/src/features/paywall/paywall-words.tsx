import type { PhraseCard, TopicSummary } from "@streetthai/content";
import { MS_PER_DAY, THAILAND_PASS_DAYS } from "@streetthai/entitlements/client";
import type { ReactNode } from "react";
import type { CheckoutTotals } from "../../billing/checkout-totals.ts";
import { formatCalendarDate, remainingCalendarDays } from "../../billing/use-entitlement.ts";
import { supportEmail } from "../../legal/refund.ts";
import { PASS_PRICE, STATEMENT_DESCRIPTOR, type OfferCounts } from "./offer.ts";

export const passName = "90-Day Thailand Pass";
export const priceTerms = ["once, tax included.", "Never renews."] as const;
export const audioLine = "Audio is a machine voice for now.";

export const checkingLabel = "Checking your payment...";
export const activatingLabel = "Activating your pass...";
export const activatingWords = {
  title: "Activating your pass",
  detail: "Payment received. We're turning on your pass. This usually takes a few seconds.",
} as const;

export const declinedWords = {
  lines: ["Payment didn't go through.", "You weren't charged."],
  detail: "You can also use another card.",
} as const;

export const doesNotRenew = "Your pass does not renew.";
export const receiptLine = "Paddle emails your receipt.";

export interface ResultWords {
  readonly title: string;
  readonly text: string;
}

/** The headline once a payment turned the Pass on. */
export function passOnTitle(isExtending: boolean): string {
  return isExtending ? "Pass extended" : `Your ${passName} is on`;
}

/** The button that leaves this news. From a locked Topic it says where it leads. */
export function doneLabel(phrase: PhraseCard | undefined, topic: TopicSummary | undefined): string {
  return phrase === undefined && topic !== undefined ? `Open ${topic.title}` : "Done";
}

export function passOnText(expiresAt: Date, now: Date): string {
  const daysLeft = remainingCalendarDays(expiresAt, now);
  return `${daysLeft} days left - until ${formatCalendarDate(expiresAt)}. ${doesNotRenew} ${receiptLine}`;
}

export interface DelayedWords extends ResultWords {
  readonly note: string;
}

/** What the Paywall says when a paid Pass takes longer to turn on. */
export function delayedWords(isExtending: boolean): DelayedWords {
  return {
    title: "Payment received",
    text: "This can take a few minutes. Check Settings.",
    note: `${isExtending ? "" : "You can keep using Free in the meantime. "}${receiptLine} The pass turns on by itself; you don't need to buy again.`,
  };
}

export const formLoadingLine = "The payment form is loading.";
export const processingLine = "Your payment is being processed.";

export interface CheckoutWords {
  /** When the bought Pass ends, and that it never renews. */
  readonly ends: readonly [string, string];
  readonly total: string;
  /** What the price holds for tax, in one or two sentences, or none. */
  readonly tax: readonly string[];
}

export function checkoutWords(
  activeUntil: Date | null,
  now: Date,
  totals: CheckoutTotals | null,
): CheckoutWords {
  return {
    ends: [`Ends on ${longDate.format(addPass(activeUntil ?? now))}.`, priceTerms[1]],
    total: totals?.total ?? PASS_PRICE,
    tax: taxWords(totals),
  };
}

export interface ExtensionWords {
  readonly daysLeft: number;
  readonly daysAfter: number;
  /** When the active Pass ends, in two lines. */
  readonly ends: readonly [string, string];
  readonly willEnd: string;
}

export function extensionWords(activeUntil: Date, now: Date): ExtensionWords {
  const daysLeft = remainingCalendarDays(activeUntil, now);
  return {
    daysLeft,
    daysAfter: daysLeft + THAILAND_PASS_DAYS,
    ends: [
      `Your Thailand Pass ends in ${daysLeft} ${daysLeft === 1 ? "day" : "days"},`,
      `on ${formatCalendarDate(activeUntil)}.`,
    ],
    willEnd: `Will end ${formatCalendarDate(addPass(activeUntil))}`,
  };
}

export interface EndedWords {
  readonly ended: string;
  /** What a new Pass would give, in two lines. */
  readonly renewal: readonly [string, string];
}

export function endedWords(endedAt: Date, now: Date): EndedWords {
  return {
    ended: `Your Thailand Pass ended on ${formatCalendarDate(endedAt)}`,
    renewal: ["Get a new one today", `and it ends on ${formatCalendarDate(addPass(now))}.`],
  };
}

export function subscribedWords(activeUntil: Date): ResultWords {
  return {
    title: "Your Subscription is active",
    text: `It runs until ${formatCalendarDate(activeUntil)}. You can't buy a ${passName} while a Subscription is active.`,
  };
}

export interface CountedWordsProps {
  counts: OfferCounts;
}

export function MorePhrases({ counts }: CountedWordsProps) {
  return (
    <>
      {counts.passPhrases} more phrases,{" "}
      <span className="lg:inline-block">in a male and a female voice</span>
    </>
  );
}

export function MoreReplies({ counts }: CountedWordsProps) {
  return <>{counts.passReplies} replies you may hear back</>;
}

export function AlwaysFree({ counts }: CountedWordsProps) {
  return (
    <>
      <span className="font-medium text-foreground">Always free:</span> {counts.freePhrases}{" "}
      phrases, {counts.dishes} dishes and the price drill.
    </>
  );
}

export function AfterThePass() {
  return (
    <>
      <span className="font-medium text-foreground">After {THAILAND_PASS_DAYS} days:</span> the
      extra phrases lock. Nothing else changes, and you can extend at any time.
    </>
  );
}

export function StatementLine() {
  return (
    <>
      Charged once by Paddle. Shows on your statement as{" "}
      <span className="font-medium text-foreground lg:whitespace-nowrap">
        {STATEMENT_DESCRIPTOR}
      </span>
      .
    </>
  );
}

export interface UnclearWordsProps {
  linkClassName: string;
}

/** Nobody knows whether the payment went through, so this never says that nothing was charged. */
export function UnclearWords({ linkClassName }: UnclearWordsProps) {
  return (
    <>
      We couldn't confirm your payment. Check your email for a Paddle receipt before trying again.
      If you have one,{" "}
      <a href={`mailto:${supportEmail}`} className={linkClassName}>
        contact us
      </a>
      .
    </>
  );
}

export const offerIcons = {
  phrases: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="2" />
      <path d="M7 4h10" />
    </>
  ),
  replies: (
    <path d="M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-6.5L7 20.5v-4H6a2.5 2.5 0 0 1-2.5-2.5V7A2.5 2.5 0 0 1 6 4.5z" />
  ),
} as const satisfies Record<string, ReactNode>;

const longDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function taxWords(totals: CheckoutTotals | null): readonly string[] {
  const tax = totals?.tax ?? { kind: "unknown" };
  switch (tax.kind) {
    case "unknown":
      return ["Tax included."];
    case "none":
      return [];
    case "known":
      return [`Includes ${tax.amount} ${tax.name}.`, `${tax.beforeTax} before ${tax.name}.`];
  }
}

function addPass(from: Date): Date {
  return new Date(from.getTime() + THAILAND_PASS_DAYS * MS_PER_DAY);
}
