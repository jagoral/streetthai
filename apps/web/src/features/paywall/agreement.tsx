import { useEffect, useRef } from "react";
import { localDay, localHour } from "../../billing/pass-dates.ts";
import { actionClassName } from "../../components/action-class.ts";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { ConsentBox } from "./consent-box.tsx";
import { EU_ART_16M_CONSENT_LABEL } from "./offer.ts";
import { agreeButton, agreementLead, type OfferProps } from "./paywall-words.tsx";
import type { Consent } from "./use-paywall.ts";

export interface AgreementProps extends OfferProps {
  consent: Consent;
  onAgreed: () => void;
}

/** The step before the card: what the Learner gives up, in plain words and then in those of the law. */
export function Agreement({ offer, consent, onAgreed }: AgreementProps) {
  const box = useRef<HTMLInputElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const { isGiven, isMissing, hintId, miss } = consent;

  useEffect(() => {
    if (!isMissing) return;
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "nearest" });
    hint.current?.scrollIntoView({ block: "nearest" });
  }, [isMissing]);

  function goOn() {
    if (isGiven) {
      onAgreed();
      return;
    }
    miss();
    box.current?.focus({ preventScroll: true });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-ui-md text-pretty">{agreementLead(offer)}</p>
      {isMissing && (
        <p
          ref={hint}
          id={hintId}
          role="alert"
          className="flex items-center gap-2.5 text-ui-md font-medium"
        >
          <WarningIcon className="size-6 shrink-0" />
          <span className="min-w-0 flex-1">Tick this box to go on</span>
        </p>
      )}
      <label className="flex cursor-pointer items-start gap-3.5 text-ui-sm lg:text-ui-note lg:leading-5">
        <ConsentBox consent={consent} box={box} />
        <span className="min-w-0 flex-1 pt-0.5">
          {EU_ART_16M_CONSENT_LABEL}
          {offer.freeDays > 0 && (
            <>
              {" "}
              <span className="mt-1 block font-semibold">
                You can still cancel for free until {localDay(offer.nextPaymentAt)},{" "}
                {localHour(offer.nextPaymentAt)}.
              </span>
            </>
          )}
        </span>
      </label>
      <button
        type="button"
        onClick={goOn}
        className={cn(
          actionClassName,
          "mt-2 shrink-0 bg-primary text-ui-md text-primary-foreground",
        )}
      >
        {agreeButton}
      </button>
    </div>
  );
}
