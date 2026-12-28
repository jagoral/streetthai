import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { LockIcon } from "../../components/lock-icon.tsx";
import { navItems } from "../../components/nav-items.tsx";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { localDay, reminderDay } from "../../billing/pass-dates.ts";
import { cn } from "../../lib/utils.ts";
import { passHeading } from "../phrases/pass-heading.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { FreeDaysLine } from "./free-days-line.tsx";
import type { OfferLead } from "./offer-lead.ts";
import { abilitiesTitle, offeredAbilities, passLines } from "./offer-words.ts";
import { PASS_PRICE, type OfferCounts } from "./offer.ts";
import {
  dayAndHour,
  declinedWords,
  endedLine,
  keptWords,
  offerChangedWords,
  offerIcons,
  priceTerms,
  Strong,
  UnclearWords,
  wholeDay,
  type OfferProps,
} from "./paywall-words.tsx";
import type { CheckoutMessage } from "./use-pass-checkout.ts";

export interface OfferTopProps {
  lead: OfferLead | undefined;
  /** When the last Pass ended, which then stands here instead of what led to the offer. */
  endedAt: Date | null;
  /** The id of the line that names what led here, for the title of the page. */
  id: string;
}

/** What led to the offer, or that the last Pass ended, beside a picture. */
export function OfferTop({ lead, endedAt, id }: OfferTopProps) {
  if (endedAt === null && lead === undefined) return null;
  const picture = endedAt === null ? lead?.picture : "first-days";
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-4 lg:flex-nowrap lg:gap-6">
      {picture !== undefined && (
        <TopicPicture topic={picture} drawing="large" className="size-28 rounded-[28px]" />
      )}
      <div className="flex min-w-0 flex-1 basis-[9em] flex-col gap-1">
        {endedAt === null ? (
          <>
            <p id={id} className="text-ui-lg font-medium text-balance lg:text-ui-lead-lg">
              {lead?.title}
            </p>
            <p className="flex items-center gap-1.5 text-ui-sm text-muted-foreground">
              <LockIcon className="size-4 shrink-0" />
              {passHeading}
            </p>
          </>
        ) : (
          <>
            <p id={id} className="text-ui-md font-medium text-balance lg:text-ui-lead">
              {endedLine(endedAt)}
            </p>
            <p className="text-ui-sm text-muted-foreground lg:text-ui-md">{keptWords}</p>
          </>
        )}
      </div>
    </div>
  );
}

export function PriceLine() {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-[2.75rem] leading-none font-medium tracking-[-0.04em]">
        {PASS_PRICE}
      </span>{" "}
      <span className="text-ui-md">{priceTerms}</span>
    </p>
  );
}

export interface PaymentTermsProps extends OfferProps {
  now: Date;
  /** Whether the account had a Pass that was paid at once, without free days. */
  hadNoFreeDays: boolean;
  /** What the Learner has to give, on a phone. On a desktop it stands under the button. */
  give?: string;
}

/** What is paid today and next, when we remind, and how to stop. It stands before what the Learner gets. */
export function PaymentTerms({ offer, now, hadNoFreeDays, give }: PaymentTermsProps) {
  const { freeDays, nextPaymentAt } = offer;
  if (freeDays === 0) {
    return (
      <>
        <p className="text-pretty">
          <Strong>
            {hadNoFreeDays ? "You had a Thailand Pass before" : "You had your free days already"},
            so {PASS_PRICE} is taken today, {localDay(now)}.
          </Strong>{" "}
          The next {PASS_PRICE} is taken on {localDay(nextPaymentAt)}, and then every month until
          you cancel.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {give !== undefined && <OfferRow icon={cardIcon}>{give}</OfferRow>}
          <OfferRow icon={settingsIcon}>
            You can cancel any time in Settings, with one tap. Then no more payments are taken, and
            everything stays open to the end of the month that you paid for. We do not promise a
            refund for that month.
          </OfferRow>
        </ul>
      </>
    );
  }
  return (
    <>
      <FreeDaysLine daysLeft={freeDays} />
      <div className="mt-2 flex flex-wrap justify-between gap-3">
        <p>
          Today
          <br />
          You pay $0
        </p>
        <p className="ml-auto text-right">
          {localDay(nextPaymentAt)}
          <br />
          You pay {PASS_PRICE}
        </p>
      </div>
      <p className="mt-4 text-pretty">
        <Strong>
          The first {PASS_PRICE} is taken on {dayAndHour(nextPaymentAt)}, and then every month until
          you cancel.
        </Strong>
      </p>
      <ul className="mt-3 flex flex-col gap-2">
        {give !== undefined && <OfferRow icon={cardIcon}>{give}</OfferRow>}
        <OfferRow icon={offerIcons.mail}>
          We remind you by email on {wholeDay(reminderDay(nextPaymentAt))}.
        </OfferRow>
        <OfferRow icon={settingsIcon}>You can cancel any time in Settings, with one tap.</OfferRow>
        <OfferRow icon={offerIcons.ability}>
          If you cancel in the free days, you pay nothing, and everything stays open until{" "}
          {localDay(nextPaymentAt)}. If you cancel later, everything stays open to the end of the
          month that you paid for, and we do not promise a refund for that month.
        </OfferRow>
      </ul>
    </>
  );
}

export interface OfferListsProps {
  counts: OfferCounts;
  /** The locked Topic that led here, or the one of the locked phrase. */
  topicId: string | undefined;
}

/** What the Learner learns to say, and what the Pass opens. */
export function OfferLists({ counts, topicId }: OfferListsProps) {
  const abilities = offeredAbilities(counts, topicId);
  return (
    <>
      {abilities.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-ui-md font-medium">{abilitiesTitle}</h2>
          <ul className="flex flex-col gap-2">
            {abilities.map(({ topicId: id, text }) => (
              <OfferRow key={id} icon={offerIcons.ability}>
                {text}
              </OfferRow>
            ))}
          </ul>
        </section>
      )}
      <section className="flex flex-col gap-2">
        <h2 className="text-ui-md font-medium">You get</h2>
        <ul className="flex flex-col gap-2">
          {passLines(counts).map(({ icon, text }) => (
            <OfferRow key={icon} icon={offerIcons[icon]}>
              {text}
            </OfferRow>
          ))}
        </ul>
      </section>
    </>
  );
}

export interface CheckoutNoteProps {
  message: CheckoutMessage;
  className?: string;
}

/** Why the last try did not end in a Pass. It is read out at once, and scrolls into view. */
export function CheckoutNote({ message, className }: CheckoutNoteProps) {
  const note = useRef<HTMLDivElement>(null);
  useEffect(() => {
    note.current?.scrollIntoView({ block: "nearest" });
  }, [message]);
  return (
    <div
      ref={note}
      role="alert"
      className={cn(
        "flex scroll-mt-16 scroll-mb-32 items-start gap-3.5 text-ui-sm lg:text-ui-note",
        className,
      )}
    >
      <WarningIcon className="size-6 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-pretty">
        <p className="font-medium">
          {message.kind === "declined" ? (
            declinedWords.title
          ) : message.kind === "offer_changed" ? (
            offerChangedWords
          ) : message.kind === "problem" ? (
            message.text
          ) : (
            <UnclearWords linkClassName="relative inline-block underline underline-offset-3 transition-opacity duration-120 ease-settle after:absolute after:-inset-3 active:opacity-60" />
          )}
        </p>
        {message.kind === "declined" && (
          <p className="text-muted-foreground">{declinedWords.detail}</p>
        )}
      </div>
    </div>
  );
}

export interface OfferRowProps {
  icon: ReactNode;
  children: ReactNode;
}

export function OfferRow({ icon, children }: OfferRowProps) {
  return (
    <li className="flex items-start gap-3">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="h-5.5 w-5 shrink-0 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {icon}
      </svg>
      <span className="min-w-0 flex-1 text-pretty">{children}</span>
    </li>
  );
}

/** Gives the focus to the title of a page that has just opened. */
export function useFocusOnOpen<T extends HTMLElement>(): RefObject<T | null> {
  const target = useRef<T>(null);
  useEffect(() => {
    target.current?.focus({ preventScroll: true });
  }, []);
  return target;
}

const cardIcon = (
  <>
    <rect x="3" y="5.5" width="18" height="13" rx="2" />
    <path d="M3 10h18M7 14.5h3" />
  </>
);
const settingsIcon = navItems.find(({ to }) => to === "/settings")?.outline;
