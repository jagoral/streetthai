import type { PhraseCard, TopicSummary } from "@streetthai/content";
import { localDay, localHour } from "../../billing/pass-dates.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { Agreement } from "./agreement.tsx";
import { CheckoutPopup } from "./checkout-popup.tsx";
import { FreeDaysLine } from "./free-days-line.tsx";
import { NewsPopup } from "./news-popup.tsx";
import { PASS_PRICE } from "./offer.ts";
import {
  checkoutTitle,
  delayedWords,
  doneLabel,
  howToCancel,
  paidToday,
  startedWords,
  Strong,
} from "./paywall-words.tsx";
import type { Paywall } from "./use-paywall.ts";

export interface PaywallPopupsProps {
  paywall: Paywall;
  phrase: PhraseCard | undefined;
  topic: TopicSummary | undefined;
  picture: string | undefined;
  onSeePass: () => void;
}

/** What opens over the offer: the checkout, and then the news of how it went. */
export function PaywallPopups({ paywall, phrase, topic, picture, onSeePass }: PaywallPopupsProps) {
  const { phase, checkout, offer, consent, buyButton } = paywall;
  const { freeDays, nextPaymentAt } = offer;
  const pass = phase.kind === "activated" ? phase.pass : null;
  const started = startedWords(pass, offer);
  const isStillOpen = phase.kind === "agreeing" || phase.kind === "paying";
  return (
    <>
      <CheckoutPopup
        isOpen={isStillOpen}
        form={checkout.form}
        formFrame={checkout.formFrame}
        title={checkoutTitle(offer)}
        today={paidToday(offer, checkout.form?.totals ?? null)}
        later={
          <>
            <Strong>
              From {localDay(nextPaymentAt)}
              {freeDays > 0 && `, ${localHour(nextPaymentAt)}`}: {PASS_PRICE} a month.
            </Strong>{" "}
            Cancel any time in Settings.
          </>
        }
        agreement={<Agreement offer={offer} consent={consent} onAgreed={checkout.goOn} />}
        onLeave={checkout.close}
        finalFocus={() => (phase.kind === "activating" ? false : buyButton.current)}
      />
      <NewsPopup
        open={phase.kind === "activated"}
        title={started.title}
        picture={
          picture !== undefined && (
            <TopicPicture topic={picture} drawing="large" className="size-28 rounded-[28px]" />
          )
        }
        action={doneLabel(phrase, topic)}
        onAction={paywall.done}
        more={{ label: howToCancel, onOpen: onSeePass }}
      >
        {pass?.phase === "free_days" && <FreeDaysLine daysLeft={freeDays} />}
        <p className="text-ui-md">Everything is open.</p>
        <p className="text-ui-md text-pretty text-muted-foreground">{started.text}</p>
      </NewsPopup>
      <NewsPopup
        open={phase.kind === "timed_out"}
        title={delayedWords.title}
        action="Go to Settings"
        onAction={onSeePass}
      >
        <p className="text-ui-md text-pretty text-muted-foreground">{delayedWords.text}</p>
      </NewsPopup>
    </>
  );
}
