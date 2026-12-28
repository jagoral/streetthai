import type { PhraseCard, TopicSummary } from "@streetthai/content";
import type { PassView } from "@streetthai/entitlements/client";
import type { ReactNode } from "react";
import type { CheckoutTotals } from "../../billing/checkout-totals.ts";
import {
  daysAfter,
  localDate,
  localDay,
  localHour,
  monthAfter,
  reminderDay,
} from "../../billing/pass-dates.ts";
import { rightsStillApply, supportEmail } from "../../legal/refund.ts";
import { alwaysFree, type PassLine } from "./offer-words.ts";
import { PASS_PRICE, STATEMENT_DESCRIPTOR, type OfferCounts } from "./offer.ts";
import { passName } from "./pass-name.ts";

export { passName };

export const priceTerms = "a month, tax included";
export const keptWords = "Your progress and your saved phrases are still here.";
export const agreeButton = "Go on to the card";
export const cancelButton = "Cancel the Thailand Pass";
export const howToCancel = "How to cancel";

/** What the offer says about money, for a Learner with free days or without them. */
export interface PassOffer {
  readonly freeDays: number;
  /** When the payment after the one of today is taken. With free days it is the first one. */
  readonly nextPaymentAt: Date;
}

export function passOffer(freeDays: number, now: Date): PassOffer {
  return {
    freeDays,
    nextPaymentAt: freeDays > 0 ? daysAfter(now, freeDays) : monthAfter(now),
  };
}

export function buyLabel({ freeDays }: Pick<PassOffer, "freeDays">): string {
  return freeDays > 0
    ? `Try free for ${freeDays} days`
    : `Get the ${passName} - ${PASS_PRICE} a month`;
}

/** The title of the popup, which is what its last button does. */
export function checkoutTitle({ freeDays }: PassOffer): string {
  return freeDays > 0 ? "Start your free trial" : `Get the ${passName}`;
}

/** What the Learner has to give, and pay, after the button. */
export function whatYouGive({ freeDays }: PassOffer, isSignedIn: boolean, isShort = false): string {
  const signIn = isShort ? "You sign in and give" : "You sign in with your email and give";
  const give = `${isSignedIn ? "You give" : signIn} a card or PayPal.`;
  return freeDays > 0 ? `${give} You pay $0 today.` : give;
}

/** "Friday 1 January", whose number stays with its month. */
export function wholeDay(date: Date): string {
  return localDay(date).replace(/ (?=\S+$)/, "\u00a0");
}

/** "Sunday 3 January at 18:45". */
export function dayAndHour(date: Date): string {
  return `${localDay(date)} at ${localHour(date)}`;
}

export function endedLine(endedAt: Date): string {
  return `Your ${passName} ended on ${localDate(endedAt)}`;
}

export const checkingLabel = "Checking with Paddle...";

export function activatingLabel({ freeDays }: PassOffer): string {
  return freeDays > 0 ? "Starting your free days..." : `Turning on the ${passName}...`;
}

export const activatingDetail = "This usually takes a few seconds.";

export const declinedWords = {
  title: "The card did not work, and nothing was taken.",
  detail: "You can also use another card, or PayPal.",
} as const;

export const offerChangedWords =
  "This account has had a Thailand Pass before, so it has no free days now. Please read the offer again: the first payment is taken today.";

/** The button that leaves the news. From a locked Topic it says where it leads. */
export function doneLabel(phrase: PhraseCard | undefined, topic: TopicSummary | undefined): string {
  if (phrase !== undefined) return "Open the phrase";
  return topic === undefined ? "Done" : `Open ${topic.title}`;
}

export interface NewsWords {
  readonly title: string;
  readonly text: ReactNode;
}

/** The headline and the text once the Pass is on. */
export function startedWords(pass: PassView | null, offer: PassOffer): NewsWords {
  const paysAt = pass?.endsAt ?? offer.nextPaymentAt;
  return pass?.phase === "free_days"
    ? {
        title: `Your ${offer.freeDays} free days have started`,
        text: (
          <>
            <Strong>
              On {dayAndHour(paysAt)}, the first {PASS_PRICE} is taken,
            </Strong>{" "}
            and then every month until you cancel. We remind you by email on{" "}
            {wholeDay(reminderDay(paysAt))}.
          </>
        ),
      }
    : {
        title: `Your ${passName} is on`,
        text: (
          <>
            <Strong>
              The next {PASS_PRICE} is taken on {localDay(paysAt)},
            </Strong>{" "}
            and then every month until you cancel. Paddle, which takes the payments, sends you a
            receipt by email each time.
          </>
        ),
      };
}

/** What the Paywall says when Paddle's message takes longer. */
export const delayedWords = {
  title: "This takes a little longer",
  text: "Paddle has your card. Everything opens by itself in a few minutes, so you don't need to do this again. You can see it in Settings.",
} as const;

/** What is paid today, as Paddle's form says it, or as the offer does until the form is there. */
export function paidToday({ freeDays }: PassOffer, totals: CheckoutTotals | null): string {
  return totals?.total ?? (freeDays > 0 ? "$0.00" : PASS_PRICE);
}

/** The tax inside the payment of today, in one or two sentences, or none. */
export function taxWords(totals: CheckoutTotals | null): readonly string[] {
  return totals?.tax.kind === "known"
    ? [
        `Includes ${totals.tax.amount} ${totals.tax.name}.`,
        `${totals.tax.beforeTax} before ${totals.tax.name}.`,
      ]
    : [];
}

export const formLoadingLine = "The payment form is loading.";
export const processingLine = "Paddle is working on it.";

/** What the tick means for the Learner. The words of the law come after it. */
export function agreementLead({ freeDays }: PassOffer): string {
  const stays =
    freeDays > 0
      ? "You can still cancel in the free days, and then you pay nothing."
      : "You can still cancel any time, and then no more payments are taken.";
  return `${stays} The tick is about another right, which buyers in the European Union have: to take back a purchase within 14 days. You give up that right here, because everything opens at once.`;
}

export interface StrongProps {
  children: ReactNode;
}

export function Strong({ children }: StrongProps) {
  return <strong className="font-semibold text-foreground">{children}</strong>;
}

export interface AlwaysFreeProps {
  counts: OfferCounts;
}

export function AlwaysFree({ counts }: AlwaysFreeProps) {
  return (
    <p>
      <span className="font-medium text-foreground">Always free:</span> {alwaysFree(counts)}
    </p>
  );
}

export interface OfferProps {
  offer: PassOffer;
}

/** What comes back by itself, what the law gives, and whom to ask about the rest. */
export function RefundWords({ offer: { freeDays } }: OfferProps) {
  return (
    <p className="text-ui-md text-foreground">
      <span className="font-medium">Refunds:</span>{" "}
      {freeDays > 0 && "if you cancel in the free days, you pay nothing. "}
      {freeDays > 0 ? "If" : "if"} a payment is taken after you cancelled, we give it back without
      being asked. For any other payment we do not promise a refund, but{" "}
      <a
        href="/refund"
        target="_blank"
        rel="noopener"
        className="relative scroll-mb-32 underline underline-offset-3 transition-opacity duration-120 ease-settle after:absolute after:inset-x-0 after:-inset-y-3 max-lg:active:opacity-60"
      >
        {rightsStillApply}
      </a>
      , and you can <WriteToUs />. Payments are taken by Paddle and show on your statement as{" "}
      <span className="lg:whitespace-nowrap">{STATEMENT_DESCRIPTOR}</span>.
    </p>
  );
}

/** Our address in a sentence. It is no link, because its press area would lie over the link beside it. */
export function WriteToUs() {
  const [name, domain] = supportEmail.split("@");
  return (
    <>
      write to {name}@<wbr />
      {domain}
    </>
  );
}

export interface UnclearWordsProps {
  linkClassName: string;
}

/** Nobody knows whether it worked, so this never says that nothing was taken. */
export function UnclearWords({ linkClassName }: UnclearWordsProps) {
  return (
    <>
      We could not see yet whether it worked. Look at Settings again in a few minutes before you try
      once more. If nothing has changed there,{" "}
      <a href={`mailto:${supportEmail}`} className={linkClassName}>
        write to us
      </a>
      .
    </>
  );
}

export const offerIcons = {
  ability: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3.5 7l8.5 6 8.5-6" />
    </>
  ),
  phrases: (
    <>
      <rect x="4" y="7" width="16" height="13" rx="2" />
      <path d="M7 4h10" />
    </>
  ),
  replies: (
    <path d="M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v7a2.5 2.5 0 0 1-2.5 2.5h-6.5L7 20.5v-4H6a2.5 2.5 0 0 1-2.5-2.5V7A2.5 2.5 0 0 1 6 4.5z" />
  ),
  practice: <path d="M8 5.5l-4 4 4 4M4 9.5h10.5a5 5 0 0 1 0 10H8" />,
  words: (
    <>
      <path d="M3.9 17.5L8.1 7l4.2 10.5M5.5 14h5.2" />
      <circle cx="17" cy="14.3" r="3.2" />
      <path d="M20.2 11.1V17.5" />
    </>
  ),
} as const satisfies Record<PassLine["icon"] | "ability" | "mail", ReactNode>;
