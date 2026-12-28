import { useId, type ReactNode } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { SaidOnArrival } from "../../components/said-after-sound.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { StageFrame, headingTop } from "../../stage/stage-frame.tsx";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { useStageWindow } from "../../stage/stage-window.ts";
import { SaveMessage, StageSave } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import type { OfferLead } from "./offer-lead.ts";
import { CheckoutNote, OfferLists, OfferTop, PaymentTerms, PriceLine } from "./offer-parts.tsx";
import type { OfferCounts } from "./offer.ts";
import {
  activatingDetail,
  AlwaysFree,
  checkingLabel,
  endedLine,
  passName,
  RefundWords,
  whatYouGive,
} from "./paywall-words.tsx";
import { StageGap, StageTitle, forWindow, rem } from "./stage-parts.tsx";
import type { Paywall } from "./use-paywall.ts";

export interface OfferStageProps {
  paywall: Paywall;
  counts: OfferCounts;
  /** What led here, unless Settings did. */
  lead: OfferLead | undefined;
  /** The locked Topic that led here, or the one of the locked phrase. */
  topicId: string | undefined;
  /** Goes back to the Topic that led here. Without it there is no Back. */
  onBack: (() => void) | undefined;
  /** Removes a locked phrase from Saved. It rests while a payment runs. */
  save: PhraseSave | undefined;
}

/**
 * The offer on a desktop stage: what led here and what the Learner gets, beside a card with the price, the days
 * of the payments and the button. Under 1200 the card stands above what the Learner gets.
 */
export function OfferStage({ paywall, counts, lead, topicId, onBack, save }: OfferStageProps) {
  const window = useStageWindow();
  const leadId = useId();
  const { session, endedAt, offer } = paywall;
  const isWide = window.width >= 1200;
  const top = endedAt === null ? lead?.title : endedLine(endedAt);
  const lists = (
    <div className="flex flex-col gap-5 text-ui-md leading-5.5">
      <OfferLists counts={counts} topicId={topicId} />
      <div className="flex flex-col gap-4 text-ui-sm text-muted-foreground">
        <AlwaysFree counts={counts} />
        <RefundWords offer={offer} />
      </div>
    </div>
  );
  const heading = (
    <>
      <OfferTop lead={lead} endedAt={endedAt} id={leadId} />
      <StageTitle>{passName}</StageTitle>
      <SaidOnArrival text={top === undefined ? passName : `${passName}. ${top}`} />
    </>
  );

  return (
    <StageFrame
      className="pb-6"
      controls={
        <>
          {onBack !== undefined && <OfferBack waiting={paywall.isBusy} onBack={onBack} />}
          <div className="mr-3.5 flex items-center gap-3">
            {save !== undefined && (
              <>
                <SaveMessage save={save} className="text-ui-sm grand:text-ui-md" />
                <StageSave save={save} waiting={paywall.isBusy} />
              </>
            )}
            {session === null && (
              <button type="button" onClick={paywall.restore} className="stage-button px-4.5">
                Already have a pass?
              </button>
            )}
          </div>
        </>
      }
    >
      <StageGap size={Math.min(headingTop(window), 28)} />
      {isWide ? (
        <div
          className="grid shrink-0 items-start"
          style={{
            gridTemplateColumns: `minmax(0, 1fr) ${rem(forWindow(window, [0, 392, 428, 468]))}`,
            columnGap: rem(forWindow(window, [0, 32, 44, 60])),
          }}
        >
          <div className="flex flex-col gap-5">
            {heading}
            {lists}
          </div>
          <OfferCard paywall={paywall} />
        </div>
      ) : (
        <div className="flex max-w-150 shrink-0 flex-col gap-5">
          {heading}
          <OfferCard paywall={paywall} />
          {lists}
        </div>
      )}
    </StageFrame>
  );
}

interface OfferCardProps {
  paywall: Paywall;
}

/** The price, when it is taken, and the button, on one white surface. */
function OfferCard({ paywall }: OfferCardProps) {
  const { phase, message, now, offer, hadNoFreeDays, isBusy, session } = paywall;
  let news: ReactNode = null;
  if (phase.kind === "checking") news = checkingLabel;
  if (phase.kind === "activating") news = `${paywall.buttonLabel} ${activatingDetail}`;
  return (
    <div
      data-slot="pay-card"
      className="flex flex-col rounded-4xl bg-card p-6 text-card-foreground roomy:p-7"
    >
      <PriceLine />
      <div className="pt-5 text-ui-md">
        <PaymentTerms offer={offer} now={now} hadNoFreeDays={hadNoFreeDays} />
      </div>
      {message !== null && <CheckoutNote message={message} className="pt-5" />}
      <p role="status" className="sr-only">
        {news}
      </p>
      <button
        ref={paywall.buyButton}
        type="button"
        aria-disabled={isBusy}
        aria-busy={isBusy}
        onClick={paywall.buy}
        className={cn(
          actionClassName,
          "mt-6 shrink-0 bg-primary text-ui-md text-primary-foreground select-none",
        )}
      >
        {paywall.buttonLabel}
      </button>
      <p className="pt-2.5 text-center text-ui-xs text-pretty text-muted-foreground">
        {whatYouGive(offer, session !== null, true)}
      </p>
    </div>
  );
}

interface OfferBackProps {
  waiting: boolean;
  onBack: () => void;
}

/** Back to the Topic that led here, also with Escape. It rests while a payment runs. */
function OfferBack({ waiting, onBack }: OfferBackProps) {
  useStageKeys({ Escape: waiting ? undefined : onBack });
  return (
    <button
      type="button"
      aria-keyshortcuts="Escape"
      aria-disabled={waiting}
      onClick={() => {
        if (!waiting) onBack();
      }}
      className="mr-auto -ml-2.5 flex h-11 shrink-0 items-center gap-2.5 rounded-full pr-3 pl-2 text-ui-md font-medium transition-colors duration-120 ease-settle select-none hover:bg-muted"
    >
      <Chevron direction="back" className="-mr-1 size-5.5" />
      Back
      <KeyHint>Esc</KeyHint>
    </button>
  );
}
