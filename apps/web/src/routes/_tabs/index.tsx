import { createFileRoute, useHydrated, useNavigate, useRouter } from "@tanstack/react-router";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";
import { soundAddress } from "../../audio/kept-clips.ts";
import { useAccess } from "../../billing/access-store.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { useAwaitsPaidAccess } from "../../billing/last-access.ts";
import { addressOf, openPlace } from "../../features/conversation/conversation-address.ts";
import { goOnLabel, startAgainLabel } from "../../features/conversation/conversation-labels.ts";
import type { Place } from "../../features/conversation/conversation-places.ts";
import { useOpenConversation } from "../../features/conversation/use-open-conversation.ts";
import { loadHomeContent } from "../../features/home/home-content.ts";
import { HomeScreen } from "../../features/home/home-screen.tsx";
import { HomeStage } from "../../features/home/home-stage.tsx";
import { loadLandingContent, type LandingContent } from "../../features/landing/landing-content.ts";
import { LandingMarks, takeEarlyPress } from "../../features/landing/landing-marks.tsx";
import {
  LandingPage,
  type LandingAccountWay,
  type LandingStatus,
} from "../../features/landing/landing-page.tsx";
import {
  useLacksPoliteWord,
  useLearner,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import type { DayOnHome, DayOnHomeProps } from "../../features/old-lines/day-on-home.tsx";
import type { LocalDay } from "../../features/old-lines/met-days.ts";
import { offerToday } from "../../features/old-lines/offer.ts";
import { useToday } from "../../features/old-lines/use-today.ts";
import { ErrorFallback } from "../../components/error-fallback.tsx";
import { hasExchange } from "../../lib/area-switch.ts";
import { useOpener } from "../../lib/focus-return.ts";
import type { SentBefore } from "../../lib/signed-out.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import { isDesktopWindow, useIsDesktop } from "../../stage/stage-window.ts";

export const Route = createFileRoute("/_tabs/")({
  loader: async ({ context: { content } }) => {
    const [home, landing] = await Promise.all([
      loadHomeContent(content),
      loadLandingContent(content),
    ]);
    return { home, landing };
  },
  head: () => ({ links: [{ rel: "preconnect", href: soundAddress }] }),
  component: FirstPage,
});

/**
 * Home, or the landing page for somebody who has not started. The HTML holds both, because only the
 * browser knows who opens it (`LandingMarks`). Once the app runs, only the right one is left.
 */
function FirstPage() {
  const { db, conversationStore, focusReturn } = Route.useRouteContext();
  const router = useRouter();
  const openConversation = useOpenConversation();
  const opener = useOpener(focusReturn, "landing-start");
  const { landing } = Route.useLoaderData();
  const hydrated = useHydrated();
  const { hasStarted } = useLearner(db);
  const startedHere = useRef(conversationStore.left() !== undefined);
  const isHome = hasStarted || landing === undefined;

  useEffect(() => {
    if (!isHome || !startedHere.current) return;
    startedHere.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  }, [isHome]);

  const leadsOn = hydrated && !isHome;
  useEffect(() => {
    if (!leadsOn) return;
    void router.preloadRoute({ to: "/polite-word" });
    void router.preloadRoute({ to: "/hello" });
  }, [leadsOn, router]);

  function startHere(): void {
    startedHere.current = true;
    db.learner.start();
  }

  /** Whoever has a polite word goes to the conversation, and everybody else chooses one first. */
  async function start({ phrase, hasConversation }: LandingContent): Promise<void> {
    const { voice } = db.learner.read();
    if (voice === undefined) {
      const matches = await router.preloadRoute({ to: "/polite-word" });
      if (isMissing(matches)) return startHere();
      focusReturn.opened("landing-start");
      return router.navigate({ to: "/polite-word", state: { fromLanding: true } });
    }
    const isOpen =
      hasConversation &&
      (await openConversation({ phrase, voice, way: "start", opener: "landing-start" }));
    if (!isOpen) startHere();
  }

  /** Back to the line that was left, in silence. The page is there without a network too, or Home opens. */
  async function resumeConversation(place: Place): Promise<void> {
    if (isMissing(await router.preloadRoute({ to: "/hello" }))) return startHere();
    conversationStore.noteWayIn("resume");
    focusReturn.opened("landing-start");
    return router.navigate({ to: "/hello", hash: addressOf(place), hashScrollIntoView: false });
  }

  return (
    <>
      <LandingMarks />
      {(!hydrated || isHome) && (
        <div key="home" data-first="home" className="contents">
          <HomePage />
        </div>
      )}
      {landing !== undefined && (!hydrated || !isHome) && (
        <Landing
          key="landing"
          content={landing}
          startRef={opener.ref}
          onResume={landing.hasConversation ? resumeConversation : undefined}
          onStart={() => void start(landing)}
        />
      )}
    </>
  );
}

interface LandingProps {
  content: LandingContent;
  startRef: Ref<HTMLButtonElement>;
  onStart: () => void;
  onResume: ((place: Place) => Promise<void>) | undefined;
}

/** The landing page. Only the browser knows whether somebody has left a conversation, so its button changes then. */
function Landing({ content, startRef, onStart, onResume }: LandingProps) {
  const { db, conversationStore } = Route.useRouteContext();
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
    <div data-first="landing" className="contents">
      <LandingPage
        content={content}
        onStart={onStart}
        resume={
          left &&
          onResume && {
            label: goOnLabel(left, choices),
            startAgain: startAgainLabel(left, choices, practice),
            onResume: () => void onResume(left),
            onStartAgain: practice === undefined ? onStart : () => void onResume(practice),
          }
        }
        startRef={startRef}
        account={way}
        isLive={hydrated}
        takeEarly={takeEarlyPress}
      />
      {window}
    </div>
  );
}

interface LandingAccountHere {
  readonly way: LandingAccountWay | undefined;
  /** The sign-in itself, and what follows it. */
  readonly window: ReactNode;
}

/** Sign in on the first page, which only the exchange makes useful: without it an account brings no progress. */
function useLandingAccount(hydrated: boolean): LandingAccountHere {
  const { db, billingApi, clock, progressSync, places, soundsMark } = Route.useRouteContext();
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
      default: (await import("../../features/landing/landing-account.tsx")).LandingAccount,
    }))
  : undefined;

type Preloaded = Awaited<ReturnType<ReturnType<typeof useRouter>["preloadRoute"]>>;

/** Whether a page did not load, as without a network. */
function isMissing(matches: Preloaded): boolean {
  return matches === undefined || matches.some(({ status }) => status === "error");
}

/**
 * Only a day after the first one needs it, so it is not in the code that Home starts with. Where it does not
 * load, Home goes on with the new phrases.
 */
const WithOldPhrases = lazy(async () => {
  try {
    const [part] = await Promise.all([
      import("../../features/old-lines/day-on-home.tsx"),
      isDesktopWindow() && import("../../features/old-lines/old-phrase-stage.tsx"),
    ]);
    return { default: part.WithOldPhrases };
  } catch {
    return { default: ({ children }: DayOnHomeProps) => children(dayWithoutOldPhrases) };
  }
});

const dayWithoutOldPhrases: DayOnHome = { left: 0, instead: undefined, end: undefined };

interface AskedDay {
  readonly on: LocalDay | undefined;
  /** Whether the Learner has met a phrase before that day, also when they have heard all of them again. */
  readonly hasEarlier: boolean;
}

function HomePage() {
  const {
    audio,
    slower,
    db,
    content,
    places,
    metDays,
    clock,
    focusReturn,
    stage,
    soundsMark,
    saved,
    firstSave,
    listScroll,
    conversationStore,
    ...context
  } = Route.useRouteContext();
  const { home } = Route.useLoaderData();
  const access = useAccess(context.access);
  const { voice, choose } = useLearnerVoiceChoice(db);
  const asksVoice = useLacksPoliteWord(db);
  const [hasSkipped] = useState(() => conversationStore.left() === "skipped");
  const [hasSaidLines] = useState(() => conversationStore.hasSaidLines());
  useEffect(() => conversationStore.forgetLeft(), [conversationStore]);
  const source = {
    content,
    places,
    hasPaidAccess: access?.hasPaidAccess,
    isWaiting: useAwaitsPaidAccess(access, context.lastAccess, clock),
  };
  const saving = {
    store: saved,
    firstSave,
    onFirstSave: () => listScroll.forget("phrases"),
  };
  const hydrated = useHydrated();
  const today = useToday(metDays);
  const [asked, setAsked] = useState<AskedDay>({ on: undefined, hasEarlier: false });
  if (hydrated && today !== undefined && asked.on !== today) {
    const met = metDays.read();
    const isOld = [...met.values()].some(({ last }) => last < today);
    const hasUnknown = places.read().opened.some((id) => !met.has(id));
    const hasEarlier = isOld || hasUnknown || offerToday(metDays) !== undefined;
    setAsked({ on: today, hasEarlier });
  }
  const shared = { clock, audio, slower, voice, asksVoice, onVoiceChange: choose, saving };
  const show = (day?: DayOnHome, isWaiting = source.isWaiting) =>
    day?.instead || (
      <ByWidth
        phone={
          <HomeScreen
            {...source}
            isWaiting={isWaiting}
            hasSkipped={hasSkipped}
            hasSaidLines={hasSaidLines}
            voice={voice}
            memory={stage}
            focusReturn={focusReturn}
            soundsMark={soundsMark}
            oldPhrases={day?.left ?? 0}
            dayEnd={day?.end && { until: day.end.until, left: day.end.left }}
          />
        }
        desktop={
          <HomeStage
            {...source}
            {...home}
            {...shared}
            isWaiting={isWaiting}
            hasSkipped={hasSkipped}
            hasSaidLines={hasSaidLines}
            endOfDay={day?.end}
            focusReturn={focusReturn}
            memory={stage}
          />
        }
      />
    );
  if (!asked.hasEarlier) return show();
  return (
    <Suspense fallback={show(undefined, true)}>
      <WithOldPhrases
        key={today}
        source={{ ...source, metDays }}
        stage={shared}
        focusReturn={focusReturn}
        memory={stage}
      >
        {show}
      </WithOldPhrases>
    </Suspense>
  );
}
