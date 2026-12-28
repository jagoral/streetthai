import { Link } from "@tanstack/react-router";
import { useEffect, useRef, type RefObject } from "react";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { actionClassName, textPressClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { localDay, monthAfter } from "../../billing/pass-dates.ts";
import { CheckoutPopup } from "../paywall/checkout-popup.tsx";
import { PASS_PRICE } from "../paywall/offer.ts";
import { buyLabel, cancelButton, offerIcons, Strong } from "../paywall/paywall-words.tsx";
import type { PassPageWords } from "./pass-words.tsx";
import type { PassPage } from "./use-pass-page.ts";

export interface PassPartProps {
  page: PassPage;
  words: PassPageWords;
}

/** What just went right or wrong. It stands first on the page, right under the title. */
export function PassNews({ page: { problem, news, wish } }: Pick<PassPartProps, "page">) {
  return (
    <>
      {problem !== null && (
        <div role="alert" className="flex items-start gap-3 text-ui-md font-medium">
          <WarningIcon className="size-6 shrink-0" />
          <p className="min-w-0 flex-1 text-pretty">{problem}</p>
        </div>
      )}
      <div
        role="status"
        className={cn(
          news === null
            ? "sr-only"
            : "flex flex-wrap items-start gap-3 rounded-3xl bg-card p-5 text-ui-md font-medium text-card-foreground",
        )}
      >
        {news !== null && wish === null && (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-6 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {offerIcons.ability}
          </svg>
        )}
        <p className="min-w-0 flex-1 basis-[10em]">{news}</p>
      </div>
    </>
  );
}

/** The way back after a cancel, and the quiet change of the card. */
export function PassNotes({ page, words }: PassPartProps) {
  const { wish } = page;
  return (
    <>
      {words.turnOn !== null && (
        <div className="flex flex-col gap-4 rounded-3xl bg-card p-5 text-card-foreground lg:mt-1 lg:flex-row lg:items-center lg:gap-8">
          <p className="min-w-0 flex-1 text-ui-md text-pretty">{words.turnOn}</p>
          <button
            type="button"
            aria-disabled={wish !== null}
            aria-busy={wish === "turn_on"}
            onClick={page.turnOnAgain}
            className={cn(
              actionClassName,
              "shrink-0 bg-secondary px-4 text-ui-md text-secondary-foreground lg:w-auto lg:px-7",
            )}
          >
            {wish === "turn_on" ? "One moment..." : "Turn it on again"}
          </button>
        </div>
      )}
      {words.canGetAgain && (
        <Link to="/plans" className={quietClassName}>
          {buyLabel({ freeDays: 0 })}
        </Link>
      )}
      {words.otherCard === "quiet" && (
        <button
          type="button"
          aria-disabled={wish !== null}
          onClick={page.changeCard}
          className={quietClassName}
        >
          Use another card
        </button>
      )}
    </>
  );
}

/** The buttons of the page: at the bottom of a phone, and in a row on a desktop. */
export function PassButtons({ page, words }: PassPartProps) {
  const { wish } = page;
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap">
      {words.otherCard === "main" && (
        <button
          type="button"
          aria-disabled={wish !== null}
          aria-busy={wish === "card"}
          onClick={page.changeCard}
          className={cn(buttonClassName, "bg-primary text-primary-foreground")}
        >
          Use another card or PayPal
        </button>
      )}
      <button
        type="button"
        aria-disabled={wish !== null}
        aria-busy={wish === "cancel"}
        onClick={page.cancel}
        className={cn(buttonClassName, "bg-secondary text-secondary-foreground")}
      >
        {wish === "cancel" ? "Cancelling..." : cancelButton}
      </button>
    </div>
  );
}

export interface OtherCardPopupProps {
  page: PassPage;
}

/** Paddle's form for another card. After a refused payment it takes the open month from it. */
export function OtherCardPopup({ page: { state, now, isCardOpen, card } }: OtherCardPopupProps) {
  const isOwed = state.kind === "refused";
  const next =
    state.kind === "paid"
      ? state.endsAt
      : state.kind === "refused"
        ? monthAfter(state.refusedAt)
        : null;
  return (
    <CheckoutPopup
      isOpen={isCardOpen}
      form={card.form}
      formFrame={card.formFrame}
      title={isOwed ? "Use another card or PayPal" : "Use another card"}
      today={card.form?.totals?.total ?? (isOwed ? PASS_PRICE : "$0.00")}
      later={
        <>
          <Strong>
            {next === null || next <= now
              ? `Then ${PASS_PRICE} a month.`
              : `The next ${PASS_PRICE} is taken on ${localDay(next)}.`}
          </Strong>{" "}
          Cancel any time in Settings.
        </>
      }
      onLeave={card.leave}
      finalFocus={() => null}
    />
  );
}

/** Gives the focus to the title when it changes while the page is open, as after a cancel. */
export function useFocusOnNewTitle(
  title: string | undefined,
): RefObject<HTMLHeadingElement | null> {
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(title);
  useEffect(() => {
    if (shown.current !== undefined && shown.current !== title) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "end" });
    }
    shown.current = title;
  }, [title]);
  return heading;
}

const quietClassName = cn(
  textPressClassName,
  "-my-2 flex min-h-11 items-center self-start text-left text-ui-md font-medium underline underline-offset-4",
);
const buttonClassName = cn(actionClassName, "shrink-0 text-ui-md lg:w-auto lg:px-8");
