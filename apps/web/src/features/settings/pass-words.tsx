import type { ReactNode } from "react";
import {
  lastTryDay,
  localDate,
  localDay,
  localHour,
  monthAfter,
  reminderDay,
} from "../../billing/pass-dates.ts";
import { remainingCalendarDays } from "../../billing/use-entitlement.ts";
import { rightsStillApply } from "../../legal/refund.ts";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { FreeDaysLine } from "../paywall/free-days-line.tsx";
import { PASS_PRICE } from "../paywall/offer.ts";
import { dayAndHour, passName, Strong, wholeDay, WriteToUs } from "../paywall/paywall-words.tsx";
import type { PassPage } from "./use-pass-page.ts";

export interface PassPageWords {
  readonly title: string;
  readonly body: ReactNode;
  /** The words beside "Turn it on again", or `null` where nothing can be turned on. */
  readonly turnOn: string | null;
  readonly canCancel: boolean;
  /** Another card is quiet while all is well, and the main way on after a refused payment. */
  readonly otherCard: "quiet" | "main" | null;
  /** Whether the Pass is over and the page leads to the offer. */
  readonly canGetAgain: boolean;
}

/** What the page of the Learner's own Pass says and offers, or `null` when there is none. */
export function passPageWords({ state, now, endedFrom }: PassPage): PassPageWords | null {
  if (endedFrom !== null) {
    return {
      ...plain,
      title: cancelledTitle,
      body: (
        <>
          <Lead>
            {endedFrom === "payment_due"
              ? "You owe nothing. If this payment is still taken, we give it back without being asked."
              : "You owe nothing, and no more payments are taken."}
            {endedFrom === "refused" && " Paddle does not try your card or PayPal again."}
          </Lead>
          <Quiet>
            You get an email that confirms this. Everything with a lock is closed, and the free part
            stays open. Your progress and your saved phrases stay.
          </Quiet>
        </>
      ),
      canGetAgain: true,
    };
  }
  switch (state.kind) {
    case "none":
    case "ended":
      return null;
    case "free_days": {
      const { endsAt } = state;
      const days = remainingCalendarDays(endsAt, now);
      const payment = `the first ${PASS_PRICE} is taken`;
      return state.isCancelled
        ? {
            ...plain,
            title: cancelledTitle,
            body: (
              <>
                <Lead>
                  You pay nothing. Everything stays open until {localDay(endsAt)},{" "}
                  {localHour(endsAt)}.
                </Lead>
                <Quiet>{afterCancel}</Quiet>
              </>
            ),
            turnOn: `Nothing is taken now. If you turn it on again, ${payment} on ${dayAndHour(endsAt)}, and then every month until you cancel.`,
          }
        : {
            ...plain,
            title: `${passName}, free trial`,
            body: (
              <>
                <Big value={String(days)}>free {days === 1 ? "day" : "days"} left</Big>
                <FreeDaysLine daysLeft={days} />
                <Lead>
                  On {dayAndHour(endsAt)}, {payment}, and then every month until you cancel.
                </Lead>
                <Fact name={ifYouCancel}>
                  you pay nothing, and everything stays open until that day.
                </Fact>
                {reminderDay(endsAt) > now && (
                  <Quiet>We remind you by email on {wholeDay(reminderDay(endsAt))}.</Quiet>
                )}
              </>
            ),
            canCancel: true,
          };
    }
    case "paid": {
      const { endsAt } = state;
      return state.isCancelled
        ? {
            ...plain,
            title: cancelledTitle,
            body: (
              <>
                <Lead>
                  No more payments are taken. Everything stays open until {localDay(endsAt)},{" "}
                  {localHour(endsAt)}.
                </Lead>
                <MonthRefund />
                <Quiet>{afterCancel}</Quiet>
              </>
            ),
            turnOn: `Nothing is taken now. If you turn it on again, the next ${PASS_PRICE} is taken on ${dayAndHour(endsAt)}, and then every month until you cancel.`,
          }
        : {
            ...plain,
            title: passName,
            body: (
              <>
                <Big value={PASS_PRICE}>a month</Big>
                <Lead>
                  The next {PASS_PRICE} is taken on {dayAndHour(endsAt)}, and then every month until
                  you cancel.
                </Lead>
                <Fact name={ifYouCancel}>
                  no more payments are taken, and everything stays open until that day.
                </Fact>
                <MonthRefund />
                <Quiet>
                  Paddle, which takes the payments, sends you a receipt by email each time.
                </Quiet>
              </>
            ),
            canCancel: true,
            otherCard: "quiet",
          };
    }
    case "payment_due":
      return {
        ...plain,
        title: passName,
        body: (
          <>
            <Lead>
              Paddle takes {PASS_PRICE} for the next month now. This usually takes a few minutes,
              and everything stays open while you wait.
            </Lead>
            <Fact name="If the payment goes through:">
              the next {PASS_PRICE} is taken on {localDay(monthAfter(state.dueAt))}, and then every
              month until you cancel.
            </Fact>
            <Fact name="If it does not go through:">
              everything with a lock closes until it is paid. This page then says what you can do.
            </Fact>
            <Fact name={ifYouCancel}>
              if the payment is taken after you cancel, we give it back without being asked, and
              only the free part stays open. If it was taken before, it pays for the next month, and
              everything stays open until {localDay(monthAfter(state.dueAt))}.
            </Fact>
          </>
        ),
        canCancel: true,
      };
    case "needs_signal":
      return {
        ...plain,
        title: passName,
        body: (
          <>
            <Lead>Connect to the internet, so that StreetThai can see your last payment.</Lead>
            <Quiet>
              {state.openUntil === null
                ? "Until then, only the free part is open. "
                : `Until then, everything stays open on this device, but not after ${localDay(state.openUntil)}. `}
              Your progress and your saved phrases stay.
            </Quiet>
          </>
        ),
      };
    case "refused": {
      const next = monthAfter(state.refusedAt);
      return {
        ...plain,
        title: "The payment did not go through",
        body: (
          <>
            <Warning>
              On {localDate(state.refusedAt)}, {PASS_PRICE} could not be taken from your card or
              PayPal. Only the free part is open until it is paid.
            </Warning>
            <Fact name="If you pay with another card or PayPal:">
              {PASS_PRICE} is taken now, and everything opens. It pays for the month from{" "}
              {localDate(state.refusedAt)}. The next {PASS_PRICE} is taken on {localDay(next)}.
            </Fact>
            <Fact name={ifYouCancel}>you owe nothing. Your progress and saved phrases stay.</Fact>
            <p className="text-ui-md">
              If you do nothing, Paddle, which takes the payments, tries your card or PayPal again
              until about {localDate(lastTryDay(state.refusedAt))}. A late payment pays for the same
              month. If no try works, the {passName} ends, and you owe nothing. We do not know the
              days of the tries, or why the payment was refused. Your bank or PayPal can tell you
              why.
            </p>
          </>
        ),
        canCancel: true,
        otherCard: "main",
      };
    }
    case "old_pass": {
      const days = remainingCalendarDays(state.endsAt, now);
      return {
        ...plain,
        title: passName,
        body: (
          <>
            <Big value={String(days)}>{days === 1 ? "day" : "days"} left</Big>
            <Lead>
              Your {passName} is paid until {localDay(state.endsAt)}.
            </Lead>
            <Quiet>
              This is the 90-day Pass that you bought before. It ends by itself, and nothing more is
              taken. After that day, only the free part is open. Your progress and your saved
              phrases stay.
            </Quiet>
          </>
        ),
      };
    }
  }
}

const cancelledTitle = `Your ${passName} is cancelled`;
const afterCancel =
  "You get an email that confirms this. After that day, only the free part is open. Your progress and your saved phrases stay.";
const ifYouCancel = "If you cancel now:";
const plain = {
  turnOn: null,
  canCancel: false,
  otherCard: null,
  canGetAgain: false,
} as const;

interface BigProps {
  value: string;
  children: ReactNode;
}

function Big({ value, children }: BigProps) {
  return (
    <p className="@container flex flex-wrap items-baseline gap-x-3">
      <span className="text-ui-number text-[length:min(var(--text-ui-number),38cqw)] whitespace-nowrap">
        {value}
      </span>{" "}
      <span className="text-ui-md text-muted-foreground">{children}</span>
    </p>
  );
}

interface TextProps {
  children: ReactNode;
}

function Lead({ children }: TextProps) {
  return <p className="text-ui-lead">{children}</p>;
}

/** What went wrong, so that this page does not look like all the others. */
function Warning({ children }: TextProps) {
  return (
    <div className="flex flex-wrap items-start gap-3 rounded-3xl bg-card p-5 text-ui-lead font-medium text-card-foreground">
      <WarningIcon className="size-7 shrink-0" />
      <p className="min-w-0 flex-1 basis-[10em]">{children}</p>
    </div>
  );
}

function Quiet({ children }: TextProps) {
  return <p className="text-ui-md text-muted-foreground">{children}</p>;
}

function MonthRefund() {
  return (
    <Fact name="Refunds:">
      we do not promise a refund for a month that you paid for, but {rightsStillApply}, and you can{" "}
      <WriteToUs />.
    </Fact>
  );
}

interface FactProps extends TextProps {
  name: string;
}

/** What happens in one case. It is not grey, because it is about money. */
function Fact({ name, children }: FactProps) {
  return (
    <p className="text-ui-md">
      <Strong>{name}</Strong> {children}
    </p>
  );
}
