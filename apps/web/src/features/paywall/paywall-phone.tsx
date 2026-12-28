import { useId, useRef } from "react";
import { iconButtonClassName, textPressClassName } from "../../components/action-class.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import { useBarJoinsPage } from "../../components/use-bar-joins-page.ts";
import { ScreenFrame, stayingHeaderClassName } from "../../components/screen-frame.tsx";
import { cn } from "../../lib/utils.ts";
import { SaveButton, SaveMessage } from "../saved/save-button.tsx";
import type { PhraseSave } from "../saved/use-saved.tsx";
import type { OfferLead } from "./offer-lead.ts";
import {
  CheckoutNote,
  OfferLists,
  OfferTop,
  PaymentTerms,
  PriceLine,
  useFocusOnOpen,
} from "./offer-parts.tsx";
import type { OfferCounts } from "./offer.ts";
import {
  activatingDetail,
  AlwaysFree,
  checkingLabel,
  passName,
  RefundWords,
  whatYouGive,
} from "./paywall-words.tsx";
import type { Paywall } from "./use-paywall.ts";

export interface PaywallPhoneProps {
  paywall: Paywall;
  counts: OfferCounts;
  lead: OfferLead | undefined;
  /** The locked Topic that led here, or the one of the locked phrase. */
  topicId: string | undefined;
  /** Removes a locked phrase from Saved. It rests while a payment runs. */
  save: PhraseSave | undefined;
  onClose: () => void;
}

/** The Paywall below 1024px: one column, with the button at the bottom edge. */
export function PaywallPhone({ paywall, counts, lead, topicId, save, onClose }: PaywallPhoneProps) {
  const { session, phase, message, now, offer, endedAt, hadNoFreeDays, isBusy } = paywall;
  const label = useRef<HTMLSpanElement>(null);
  const title = useFocusOnOpen<HTMLHeadingElement>();
  const leadId = useId();
  const { bar, joinsPage } = useBarJoinsPage(label);

  if (paywall.isLeaving) return <PaywallPhoneFrame onClose={onClose} />;

  return (
    <ScreenFrame
      slot="paywall"
      headerClassName={cn(headerClassName, save !== undefined && "pr-3")}
      header={
        <>
          <CloseButton onClose={onClose} />
          <div className="flex min-w-0 items-center gap-1">
            {session === null && save?.message === undefined && (
              <button
                type="button"
                onClick={paywall.restore}
                className={cn(textPressClassName, "min-h-11 text-right text-ui-sm font-medium")}
              >
                Already have a pass?
              </button>
            )}
            {save !== undefined && (
              <>
                <SaveMessage save={save} className="min-w-0 text-right text-ui-sm" />
                <SaveButton save={save} waiting={isBusy} />
              </>
            )}
          </div>
        </>
      }
      footerClassName={cn(
        "bg-background pb-[max(34px,env(safe-area-inset-bottom,0px))]",
        joinsPage ? "static" : "scroll-fade-bottom",
      )}
      footer={
        <div ref={bar} className="mx-auto w-full max-w-140 px-6 pt-3">
          <p role="status" className="sr-only">
            {phase.kind === "checking" && checkingLabel}
            {phase.kind === "activating" && `${paywall.buttonLabel} ${activatingDetail}`}
          </p>
          <button
            ref={paywall.buyButton}
            type="button"
            aria-disabled={isBusy}
            aria-busy={isBusy}
            onClick={paywall.buy}
            className="flex min-h-15 w-full items-center justify-center rounded-4xl bg-primary px-5 py-2 text-center text-ui-md font-medium text-primary-foreground transition-[scale] duration-120 ease-settle select-none active:scale-96 motion-reduce:active:scale-100"
          >
            <span className="min-w-0">
              <span ref={label}>{paywall.buttonLabel}</span>
            </span>
          </button>
        </div>
      }
    >
      <div className="mx-auto flex w-full max-w-140 flex-1 flex-col px-6 pt-1 pb-5 text-ui-md">
        <OfferTop lead={lead} endedAt={endedAt} id={leadId} />
        <div
          className={cn("flex flex-col gap-3", (lead !== undefined || endedAt !== null) && "pt-6")}
        >
          <h1
            ref={title}
            tabIndex={-1}
            aria-describedby={lead === undefined && endedAt === null ? undefined : leadId}
            className="text-ui-xl outline-none"
          >
            {passName}
          </h1>
          <PriceLine />
        </div>
        <div className="pt-6">
          <PaymentTerms
            offer={offer}
            now={now}
            hadNoFreeDays={hadNoFreeDays}
            give={whatYouGive(offer, session !== null)}
          />
        </div>
        <div className="flex flex-col gap-7 pt-9">
          <OfferLists counts={counts} topicId={topicId} />
          <div className="flex flex-col gap-4 text-ui-sm text-muted-foreground">
            <AlwaysFree counts={counts} />
            <RefundWords offer={offer} />
          </div>
        </div>
        {message !== null && <CheckoutNote message={message} className="pt-6" />}
      </div>
    </ScreenFrame>
  );
}

export interface PaywallPhoneFrameProps {
  onClose: () => void;
}

/** The empty screen while the phone's storage opens, and while the Paywall leaves. */
export function PaywallPhoneFrame({ onClose }: PaywallPhoneFrameProps) {
  return (
    <ScreenFrame
      slot="paywall"
      headerClassName={headerClassName}
      header={<CloseButton onClose={onClose} />}
    >
      {null}
    </ScreenFrame>
  );
}

const headerClassName = cn(stayingHeaderClassName, "gap-3 pr-6 pl-3");

interface CloseButtonProps {
  onClose: () => void;
}

function CloseButton({ onClose }: CloseButtonProps) {
  return (
    <button type="button" aria-label="Close" onClick={onClose} className={iconButtonClassName}>
      <CloseIcon className="size-5.5" />
    </button>
  );
}
