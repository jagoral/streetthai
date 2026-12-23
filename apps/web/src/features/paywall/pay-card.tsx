import type { ReactNode } from "react";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { paywallRefundLine } from "../../legal/refund.ts";
import { cn } from "../../lib/utils.ts";
import { stageWidth } from "../../stage/stage-frame.tsx";
import { useStageWindow, type StageWindow } from "../../stage/stage-window.ts";
import { ConsentBox } from "./consent-box.tsx";
import { EU_ART_16M_CONSENT_LABEL, PASS_PRICE } from "./offer.ts";
import {
  activatingLabel,
  activatingWords,
  audioLine,
  checkingLabel,
  declinedWords,
  passName,
  priceTerms,
  StatementLine,
  UnclearWords,
} from "./paywall-words.tsx";
import type { CheckoutMessage } from "./use-pass-checkout.ts";
import type { Paywall } from "./use-paywall.ts";

export interface OfferColumns {
  readonly left: number;
  readonly gap: number;
  readonly right: number;
}

/** The two columns of an offer in frame px. Under 1200 the card takes the whole stage. */
export function offerColumns(window: StageWindow, isExtending = false): OfferColumns {
  const all = stageWidth(window);
  if (window.width < 1200) return { left: all, gap: 0, right: all };
  const [gap, right] =
    window.width < 1400
      ? [28, 384]
      : window.width < 1800
        ? [44, 428]
        : [60, isExtending ? 548 : 468];
  return { left: all - right - gap, gap, right };
}

export interface PayCardProps {
  paywall: Paywall;
  /** Names what an extension buys, and is larger in a very wide window. */
  extends?: boolean;
}

/**
 * The act of paying on a desktop, on one white surface: the price, the consent and the button. What the
 * Learner must act on stands between the consent and the button; news stands under the card.
 */
export function PayCard({ paywall, extends: isExtension = false }: PayCardProps) {
  const { phase, message, isBusy, tickMissing, hint, hintId, consentedAt } = paywall;
  const isUnclear = message?.kind === "unclear" && consentedAt === null;
  const hasNote = tickMissing || message !== null;
  return (
    <div className="flex min-w-0 flex-col">
      <div
        data-slot="pay-card"
        className={cn(
          "flex flex-col rounded-4xl bg-card p-6 text-card-foreground roomy:p-7",
          isExtension && "grand:p-9",
        )}
      >
        {isExtension && (
          <p className="mb-1 text-ui-lead font-medium roomy:text-ui-lead-lg grand:text-[1.375rem] grand:leading-7 grand:tracking-[-0.02em]">
            {passName}
          </p>
        )}
        <p className="flex items-center gap-3.5 grand:gap-4.5">
          <span
            className={cn(
              "text-[3.5rem] leading-none font-medium tracking-[-0.05em] roomy:text-[4rem]",
              isExtension ? "grand:text-[6.25rem]" : "grand:text-[5rem]",
            )}
          >
            {PASS_PRICE}
          </span>{" "}
          <span className="text-ui-md roomy:text-ui-lead roomy:leading-5.5 grand:text-ui-lead-lg grand:leading-6.25">
            {priceTerms[0]} <span className="inline-block">{priceTerms[1]}</span>
          </span>
        </p>
        <label
          className={cn(
            "mt-5.5 flex cursor-pointer items-start gap-3.5 text-ui-note leading-5.25 snug:mt-7 roomy:text-ui-md roomy:leading-5.75",
            isExtension && "grand:mt-9 grand:text-ui-lead-lg grand:leading-6.75",
          )}
        >
          <ConsentBox
            paywall={paywall}
            className="shadow-[inset_0_0_0_2px_var(--input)] aria-invalid:shadow-[inset_0_0_0_2px_var(--foreground),0_0_0_3px_var(--card),0_0_0_5px_var(--foreground)]"
          />
          <span className="min-w-0 flex-1 pt-0.5">{EU_ART_16M_CONSENT_LABEL}</span>
        </label>
        {message !== null && <CheckoutNote message={message} />}
        {tickMissing && (
          <CardNote icon={<WarningIcon className="size-5" />}>
            <p ref={hint} id={hintId} className="font-medium">
              Tick the box above to continue
            </p>
          </CardNote>
        )}
        <p role="status" className="sr-only">
          {phase.kind === "checking" && checkingLabel}
        </p>
        <button
          ref={paywall.buyButton}
          type="button"
          aria-disabled={isBusy}
          aria-busy={isBusy}
          onClick={paywall.buy}
          className={cn(
            "flex min-h-15 shrink-0 items-center justify-center rounded-full px-6 py-2 text-ui-lead font-medium transition-[scale,background-color,color] duration-120 ease-settle select-none active:scale-98 motion-reduce:active:scale-100",
            hasNote
              ? "mt-4"
              : cn("mt-4.5 roomy:mt-5.5", isExtension ? "grand:mt-8" : "grand:mt-5.5"),
            isExtension && "grand:min-h-17",
            isUnclear
              ? "bg-secondary text-secondary-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {phase.kind === "timed_out" ? activatingLabel : paywall.buttonLabel}
        </button>
      </div>
      {(phase.kind === "activating" || phase.kind === "timed_out") && (
        <div
          role="status"
          className="flex flex-col gap-0.5 pt-3.5 pr-2 pl-6 text-ui-note roomy:pl-7"
        >
          <p className="font-medium">{activatingWords.title}</p>
          <p className="text-ui-sm text-muted-foreground">{activatingWords.detail}</p>
        </div>
      )}
    </div>
  );
}

/** The quiet lines under an offer. In a small window they also hold `audio`. */
export function SmallPrint({ audio = false }: SmallPrintProps) {
  const isSmall = useStageWindow().width < 1200;
  return (
    <div className="flex shrink-0 flex-wrap gap-x-1.5 text-ui-xs leading-5 text-muted-foreground roomy:text-ui-sm grand:text-ui-note">
      <a
        href="/refund"
        target="_blank"
        rel="noopener"
        className="relative underline underline-offset-3 after:absolute after:inset-x-0 after:-inset-y-3"
      >
        {paywallRefundLine}
      </a>
      {isSmall && audio && <p>{audioLine}</p>}
      <p>
        <StatementLine />
      </p>
    </div>
  );
}

export interface SmallPrintProps {
  audio?: boolean;
}

interface CheckoutNoteProps {
  message: CheckoutMessage;
}

function CheckoutNote({ message }: CheckoutNoteProps) {
  if (message.kind === "declined") {
    return (
      <CardNote
        alert
        icon={
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-6 w-6.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
          >
            <rect x="3" y="5.5" width="18" height="13" rx="2" />
            <path d="M3 10h18M7 14.5h4" />
          </svg>
        }
      >
        <p className="font-medium">
          {declinedWords.lines[0]} <span className="snug:block">{declinedWords.lines[1]}</span>
        </p>
        <p className="mt-0.5 text-ui-sm text-muted-foreground">{declinedWords.detail}</p>
      </CardNote>
    );
  }
  return (
    <CardNote alert icon={<WarningIcon className="size-6" />}>
      <p className="leading-5.25 font-medium">
        {message.kind === "problem" ? (
          message.text
        ) : (
          <UnclearWords linkClassName="relative inline-block font-semibold whitespace-nowrap underline decoration-2 underline-offset-4 after:absolute after:-inset-3" />
        )}
      </p>
    </CardNote>
  );
}

interface CardNoteProps {
  icon: ReactNode;
  /** Reads the note out at once. */
  alert?: boolean;
  children: ReactNode;
}

function CardNote({ icon, alert = false, children }: CardNoteProps) {
  return (
    <div
      role={alert ? "alert" : undefined}
      className="mt-4 flex items-start gap-3.5 text-ui-note text-pretty"
    >
      <span className="flex w-6.5 shrink-0 justify-center">{icon}</span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
