import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import { Suspense } from "react";
import type { ClickSoundsSetting } from "../../audio/click-sounds-setting.ts";
import type { AccessStore } from "../../billing/access-store.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { SignInSheet } from "../account/sign-in-sheet.tsx";
import type { PhraseSave, SavedHere } from "../saved/use-saved.tsx";
import type { Places } from "../topics/places.ts";
import { offerLead } from "./offer-lead.ts";
import type { OfferCounts } from "./offer.ts";
import { PaywallDesktop, PaywallDesktopFrame } from "./paywall-desktop.tsx";
import { PaywallPhone, PaywallPhoneFrame } from "./paywall-phone.tsx";
import { PaywallPopups } from "./paywall-popups.tsx";
import { usePaywall, type PaywallOptions } from "./use-paywall.ts";

export interface PaywallScreenProps extends PaywallOptions {
  readonly counts: OfferCounts;
  readonly onClose: () => void;
  /** The Topics that stand beside the offer on a desktop, unless Settings led there. */
  readonly topics: readonly TopicSummary[];
  /** All Word Sets, and the locked one that led here. */
  readonly sets: readonly WordSetSummary[];
  /** Where the Learner is. The list of Topics shows how much of each was opened. */
  readonly places: Places;
  /** Whether the list of Topics leads to Listen to prices. */
  readonly hasPrices: boolean;
  /** Whether it leads to Listen to answers. */
  readonly hasAnswers: boolean;
  readonly set?: WordSetSummary | undefined;
  readonly accessStore: AccessStore;
  readonly memory: StageMemory;
  readonly clickSoundsSetting: ClickSoundsSetting;
  /** What Save shows and does, and the list that led here. Without it there is no Save. */
  readonly saved?: SavedHere | undefined;
}

/**
 * The Paywall sells one thing, the monthly Thailand Pass (ADR-0012), with 7 free days for a new account and with a
 * payment today for one that had a Pass. On top stands the locked phrase or Topic that led there, or the end of
 * the last Pass. It leaves when the account has a Pass already. On a desktop it stands on the stage, beside the
 * list that led there. Key it by what led there.
 */
export function PaywallScreen(props: PaywallScreenProps) {
  return (
    <Suspense
      fallback={
        <ByWidth
          phone={<PaywallPhoneFrame onClose={props.onClose} />}
          desktop={<PaywallDesktopFrame {...props} />}
        />
      }
    >
      <PaywallContent {...props} />
    </Suspense>
  );
}

function PaywallContent(props: PaywallScreenProps) {
  const paywall = usePaywall(props);
  const { billingApi, clock, counts, phrase, topic, set, onClose, saved } = props;
  const lead = offerLead(phrase, topic, set);

  return (
    <>
      <ByWidth
        phone={
          <PaywallPhone
            paywall={paywall}
            counts={counts}
            lead={lead}
            topicId={topic?.id}
            onClose={onClose}
            save={offeredSave(saved)}
          />
        }
        desktop={
          <PaywallDesktop {...props} paywall={paywall} lead={lead} save={offeredSave(saved)} />
        }
      />
      <SignInSheet
        open={paywall.signIn !== null}
        onOpenChange={(open) => {
          if (!open) paywall.closeSignIn();
        }}
        reason={paywall.signIn ?? "restore"}
        billingApi={billingApi}
        db={paywall.db}
        clock={clock}
        onSignedIn={paywall.finishSignIn}
        finalFocus={paywall.signInOpener}
      />
      <PaywallPopups
        paywall={paywall}
        phrase={phrase}
        topic={topic}
        picture={lead?.picture}
        onSeePass={props.onSeePass}
      />
    </>
  );
}

/** Save stands on the Paywall only for a phrase that was opened from Saved, so that it can be removed. */
function offeredSave(saved: SavedHere | undefined): PhraseSave | undefined {
  return saved?.list === "saved" && saved.isInWalk ? saved.save : undefined;
}
