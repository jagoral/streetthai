import { useHydrated, useNavigate, useRouteContext } from "@tanstack/react-router";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { ErrorFallback } from "../../components/error-fallback.tsx";
import { hasExchange } from "../../lib/area-switch.ts";
import type { SentBefore } from "../../lib/signed-out.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { openPlace } from "../conversation/conversation-address.ts";
import { goOnLabel, startAgainLabel } from "../conversation/conversation-labels.ts";
import type { Place } from "../conversation/conversation-places.ts";
import { useLearner } from "../learner/use-learner-voice.ts";
import type { LandingContent } from "./landing-content.ts";
import type { LandingAccountWay, LandingStatus } from "./landing-frame.tsx";
import { takeEarlyPress } from "./landing-marks.tsx";
import { LandingPage, type StartPlace, type StartRefs } from "./landing-page.tsx";
import { newlySeenStreet } from "./street/remembered.ts";
import type { StreetContent } from "./street/street-content.ts";

export interface LandingHereProps {
  content: LandingContent;
  street: StreetContent | undefined;
  startRefs: StartRefs;
  onStart: (from: StartPlace) => void;
  onResume: ((place: Place, from: StartPlace) => Promise<void>) | undefined;
}

/** The landing page. Only the browser knows whether somebody has left a conversation, so its button changes then. */
export function LandingHere({ content, street, startRefs, onStart, onResume }: LandingHereProps) {
  const { audio, db, conversationStore, content: catalog } = useRouteContext({ from: "__root__" });
  const hydrated = useHydrated();
  const choices = conversationStore.read();
  const kept = hydrated && onResume !== undefined ? conversationStore.readPlace() : undefined;
  const left = kept && openPlace(kept, choices);
  const practice = left?.part === "learn" ? undefined : conversationStore.readPractice();
  const { isKnown } = useLearner(db);
  const { way, window } = useLandingAccount(hydrated);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (isKnown && dataset["landing"] === "wait") dataset["landing"] = "";
  }, [isKnown]);

  return (
    <>
      <LandingPage
        content={content}
        street={street}
        audio={audio}
        remembered={rememberedStreet}
        onStart={onStart}
        resume={
          left &&
          onResume && {
            label: goOnLabel(left, choices),
            startAgain: startAgainLabel(left, choices, practice),
            onResume: (from) => void onResume(left, from),
            onStartAgain: () =>
              practice === undefined ? onStart("first") : void onResume(practice, "first"),
          }
        }
        startRefs={startRefs}
        account={way}
        isLive={hydrated}
        takeEarly={takeEarlyPress}
        loadTopicLines={catalog.getTopicLines}
      />
      {window}
    </>
  );
}

const rememberedStreet = newlySeenStreet();

interface LandingAccountHere {
  readonly way: LandingAccountWay | undefined;
  /** The sign-in itself, and what follows it. */
  readonly window: ReactNode;
}

/** Sign in on the first page, which only the exchange makes useful: without it an account brings no progress. */
function useLandingAccount(hydrated: boolean): LandingAccountHere {
  const { db, billingApi, clock, progressSync, places, soundsMark } = useRouteContext({
    from: "__root__",
  });
  const navigate = useNavigate();
  const session = useLearnerSession(billingApi.session);
  const [isSigningIn, setSigningIn] = useState(false);
  const [signedOut] = useState(() => progressSync?.left.signedOut());
  const item = useRef<HTMLButtonElement>(null);
  const device = useIsDesktop() ? "device" : "phone";
  const showNewest = useCallback(() => {
    places.refresh();
    soundsMark.refresh();
  }, [places, soundsMark]);
  const chooseWord = useCallback(
    () => void navigate({ to: "/polite-word", replace: true }),
    [navigate],
  );
  if (SignInHere === undefined) return { way: undefined, window: null };
  const isSignedIn = hydrated && session !== null;
  return {
    way: {
      onSignIn: () => setSigningIn(true),
      ref: item,
      status: isSignedIn
        ? isOpening
        : signedOut && hydrated
          ? afterSignOut(signedOut, device)
          : undefined,
    },
    window: progressSync !== undefined && (isSigningIn || isSignedIn) && (
      <ErrorFallback fallback={null}>
        <Suspense fallback={null}>
          <SignInHere
            connection={db}
            billingApi={billingApi}
            clock={clock}
            isSigningIn={isSigningIn}
            onSigningInChange={setSigningIn}
            item={item}
            sync={progressSync}
            onNewest={showNewest}
            onWordless={chooseWord}
          />
        </Suspense>
      </ErrorFallback>
    ),
  };
}

const isOpening = { text: "You are signed in. The app is looking for your progress." };

/**
 * Somebody else may read it, so it speaks to nobody. The app says "safe in the account" only when the account has confirmed
 * everything before the sign-out.
 */
const afterSignOut = (sent: SentBefore, device: string): LandingStatus =>
  sent === "all"
    ? { text: "Signed out. The progress is safe in the account.", afterLink: "to see it." }
    : {
        text: `Signed out. The progress is still on this ${device}.`,
        afterLink: "to see it.",
      };

/** While the exchange is switched off, the build leaves its code out. */
const SignInHere = hasExchange
  ? lazy(async () => ({
      default: (await import("./landing-account.tsx")).LandingAccount,
    }))
  : undefined;
