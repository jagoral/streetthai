import type { OutgoingEmail } from "./auth.ts";
import { formatInTimeZone } from "./time-in-zone.ts";

export interface PassMailFacts {
  readonly from: string;
  readonly to: string;
  /** When Paddle takes the next payment. */
  readonly paysAt: Date;
  readonly timeZone: string | null;
  readonly appUrl: string;
}

/** The first email in the free days: the amount, the day, the hour and the way to cancel. */
export function trialStartMail({
  from,
  to,
  paysAt,
  timeZone,
  appUrl,
}: PassMailFacts): OutgoingEmail {
  const { day, hour } = formatInTimeZone(paysAt, timeZone);
  return {
    from,
    to,
    subject: `Your free days have started. The first $9.99 is taken on ${day}`,
    text: [
      "Your free days with the Thailand Pass have started. You paid $0 today, and everything is open.",
      `On ${day} at ${hour}, the first $9.99 is taken, and then every month until you cancel. Tax is included.`,
      `You can cancel at any time in Settings, with one tap: ${appUrl}/settings/pass`,
      `If you cancel before ${day}, ${hour}, you pay nothing, and everything stays open until then.`,
      "We remind you by email two days before the first payment.",
      soldByPaddle,
    ].join("\n\n"),
  };
}

/** The first email of a Learner who had free days before and paid at once. */
export function paidStartMail({
  from,
  to,
  paysAt,
  timeZone,
  appUrl,
}: PassMailFacts): OutgoingEmail {
  const { day } = formatInTimeZone(paysAt, timeZone);
  return {
    from,
    to,
    subject: "Your Thailand Pass has started",
    text: [
      "Your Thailand Pass has started, and everything is open. The first $9.99 was taken today.",
      `The next $9.99 is taken on ${day}, and then every month until you cancel. Tax is included.`,
      `You can cancel at any time in Settings, with one tap: ${appUrl}/settings/pass`,
      "After a cancel, no more payments are taken, and everything stays open to the end of the month that you paid for.",
      soldByPaddle,
    ].join("\n\n"),
  };
}

/** The email two days before the first payment. */
export function reminderMail({ from, to, paysAt, timeZone, appUrl }: PassMailFacts): OutgoingEmail {
  const { day, hour } = formatInTimeZone(paysAt, timeZone);
  return {
    from,
    to,
    subject: `On ${day}, the first $9.99 is taken`,
    text: [
      `Your free days with the Thailand Pass end on ${day} at ${hour}. Then the first $9.99 is taken, and after that $9.99 every month until you cancel. Tax is included.`,
      "If you want to keep the Thailand Pass, you do not have to do anything.",
      `If you do not want it, cancel before ${day}, ${hour}, and you pay nothing: ${appUrl}/settings/pass`,
      soldByPaddle,
    ].join("\n\n"),
  };
}

export interface CancelMailFacts extends Omit<PassMailFacts, "paysAt"> {
  /** Until when everything stays open, or `null` after a cancel of a payment that did not go through. */
  readonly openUntil: Date | null;
  /** Whether the cancel came in the free days, so that nothing was ever taken. */
  readonly isInFreeDays: boolean;
}

/** The email that confirms a cancel. */
export function cancelMail({
  from,
  to,
  openUntil,
  isInFreeDays,
  timeZone,
  appUrl,
}: CancelMailFacts): OutgoingEmail {
  const until = openUntil === null ? null : formatInTimeZone(openUntil, timeZone);
  return {
    from,
    to,
    subject: "Your Thailand Pass is cancelled",
    text: [
      `Your Thailand Pass is cancelled. ${isInFreeDays ? "You pay nothing." : "No more payments are taken."}`,
      until === null
        ? "You owe nothing. The free part of StreetThai stays open."
        : `Everything stays open until ${until.day}, ${until.hour}. After that, only the free part is open.`,
      "Your progress and your saved phrases stay.",
      ...(until === null
        ? []
        : [
            `If you want to keep it, you can turn it on again in Settings: ${appUrl}/settings/pass`,
          ]),
      soldByPaddle,
    ].join("\n\n"),
  };
}

const soldByPaddle =
  "Paddle sells the Thailand Pass for us. Its emails and your bank statement can show the name Paddle.";
