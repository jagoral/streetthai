import type { TopicSummary, WordSetSummary } from "@streetthai/content";
import { Suspense } from "react";
import type { ClickSoundsSetting } from "../../audio/click-sounds-setting.ts";
import type { AccessStore } from "../../billing/access-store.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { SignInSheet } from "../account/sign-in-sheet.tsx";
import type { PhraseSave, SavedHere } from "../saved/use-saved.tsx";
import { CheckoutPopup } from "./checkout-popup.tsx";
import type { Places } from "../topics/places.ts";
import type { OfferCounts } from "./offer.ts";
import { PaywallDesktop, PaywallDesktopFrame } from "./paywall-desktop.tsx";
import { PaywallPhone, PaywallPhoneFrame } from "./paywall-phone.tsx";
import { usePaywall, type PaywallOptions } from "./use-paywall.ts";

export interface PaywallScreenProps extends PaywallOptions {
  readonly counts: OfferCounts;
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
  readonly motion?: RideMotion | undefined;
  /** What Save shows and does, and the list that led here. Without it there is no Save. */
  readonly saved?: SavedHere | undefined;
}

/**
 * The Paywall sells one thing, the 90-Day Thailand Pass (ADR-0012), in three forms: from a locked
 * phrase or Topic, which stands on top with its strokes in grey; after a Pass ended, with the end date on top;
 * and while a Pass is active, as an extension with the days ahead. On a desktop it stands on the stage,
 * beside the list that led there. Key it by what led there, so that leaving an offer empties the box.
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
  const { connection, billingApi, clock, counts, phrase, topic, onClose, onGoToSettings, saved } =
    props;

  return (
    <>
      <ByWidth
        phone={
          <PaywallPhone
            paywall={paywall}
            connection={connection}
            counts={counts}
            phrase={phrase}
            topic={topic}
            onClose={onClose}
            onGoToSettings={onGoToSettings}
            save={offeredSave(saved)}
          />
        }
        desktop={<PaywallDesktop paywall={paywall} save={offeredSave(saved)} {...props} />}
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
      <CheckoutPopup paywall={paywall} />
    </>
  );
}

/** Save stands on the Paywall only for a phrase that was opened from Saved, so that it can be removed. */
function offeredSave(saved: SavedHere | undefined): PhraseSave | undefined {
  return saved?.list === "saved" && saved.isInWalk ? saved.save : undefined;
}
