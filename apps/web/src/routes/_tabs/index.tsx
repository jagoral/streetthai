import {
  createFileRoute,
  useHydrated,
  useLocation,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { soundAddress } from "../../audio/kept-clips.ts";
import { useAccess } from "../../billing/access-store.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { useAwaitsPaidAccess, useListAccess } from "../../billing/last-access.ts";
import { hasAnswers } from "../../features/answer-drill/met-phrases.ts";
import { addressOf, openPlace } from "../../features/conversation/conversation-address.ts";
import { goOnLabel, startAgainLabel } from "../../features/conversation/conversation-labels.ts";
import type { Place } from "../../features/conversation/conversation-places.ts";
import { useOpenConversation } from "../../features/conversation/use-open-conversation.ts";
import { loadHomeContent } from "../../features/home/home-content.ts";
import { HomeScreen } from "../../features/home/home-screen.tsx";
import { HomeStage } from "../../features/home/home-stage.tsx";
import type { LearnWays } from "../../features/home/learn-ways.ts";
import { PracticeWays } from "../../features/home/practice-ways.tsx";
import { loadLandingContent, type LandingContent } from "../../features/landing/landing-content.ts";
import { LandingMarks, takeEarlyPress } from "../../features/landing/landing-marks.tsx";
import type { LandingAccountWay, LandingStatus } from "../../features/landing/landing-frame.tsx";
import {
  LandingPage,
  type StartPlace,
  type StartRefs,
} from "../../features/landing/landing-page.tsx";
import { newlySeenStreet } from "../../features/landing/street/remembered.ts";
import { loadStreet, type StreetContent } from "../../features/landing/street/street-content.ts";
import {
  useLacksPoliteWord,
  useLearner,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import type { DayOnHome, DayOnHomeProps } from "../../features/old-lines/day-on-home.tsx";
import type { LocalDay } from "../../features/old-lines/met-days.ts";
import { offerToday } from "../../features/old-lines/offer.ts";
import { useDayPart } from "../../features/old-lines/use-day-part.ts";
import { useToday } from "../../features/old-lines/use-today.ts";
import { ErrorFallback } from "../../components/error-fallback.tsx";
import { hasExchange } from "../../lib/area-switch.ts";
import { learnPlace } from "../../lib/list-scroll.ts";
import { ChooseTopic } from "../../features/topics/choose-topic.tsx";
import { metIds } from "../../features/topics/opened-phrases.ts";
import { usePlaces } from "../../features/topics/places.ts";
import { FocusHandover, takeFocus, type LeftFocus } from "../../lib/focus-handover.tsx";
import { useOpener } from "../../lib/focus-return.ts";
import type { SentBefore } from "../../lib/signed-out.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import { isDesktopWindow, useIsDesktop } from "../../stage/stage-window.ts";

export const Route = createFileRoute("/_tabs/")({
  loader: async ({ context: { content } }) => {
    const [home, landing, street] = await Promise.all([
      loadHomeContent(content),
      loadLandingContent(content),
      loadStreet(content),
    ]);
    return { home, landing, street };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => ({ links: [{ rel: "preconnect", href: soundAddress }] }),
  component: FirstPage,
});

const rememberedStreet = newlySeenStreet();

/**
 * Home, or the landing page for somebody who has not started. The HTML holds both, because only the
 * browser knows who opens it (`LandingMarks`). Once the app runs, only the right one is left.
 */
function FirstPage() {
  const { db, conversationStore, focusReturn } = Route.useRouteContext();
  const router = useRouter();
  const openConversation = useOpenConversation();
  const startRefs: StartRefs = {
    first: useOpener(focusReturn, startIn("first")).ref,
    bar: useOpener(focusReturn, startIn("bar")).ref,
    last: useOpener(focusReturn, startIn("last")).ref,
  };
  const { landing, street } = Route.useLoaderData();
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
  async function start(
    { phrase, hasConversation }: LandingContent,
    from: StartPlace,
  ): Promise<void> {
    const { voice } = db.learner.read();
    if (voice === undefined) {
      const matches = await router.preloadRoute({ to: "/polite-word" });
      if (isMissing(matches)) return startHere();
      focusReturn.opened(startIn(from));
      return router.navigate({ to: "/polite-word", state: { fromLanding: true } });
    }
    const isOpen =
      hasConversation &&
      (await openConversation({ phrase, voice, way: "start", opener: startIn(from) }));
    if (!isOpen) startHere();
  }

  /** Back to the line that was left, in silence. The page is there without a network too, or Home opens. */
  async function resumeConversation(place: Place, from: StartPlace): Promise<void> {
    if (isMissing(await router.preloadRoute({ to: "/hello" }))) return startHere();
    conversationStore.noteWayIn("resume");
    focusReturn.opened(startIn(from));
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
          street={street}
          startRefs={startRefs}
          onResume={landing.hasConversation ? resumeConversation : undefined}
          onStart={(from) => void start(landing, from)}
        />
      )}
    </>
  );
}

function startIn(place: StartPlace): string {
  return `landing-start-${place}`;
}

interface LandingProps {
  content: LandingContent;
  street: StreetContent | undefined;
  startRefs: StartRefs;
  onStart: (from: StartPlace) => void;
  onResume: ((place: Place, from: StartPlace) => Promise<void>) | undefined;
}

/** The landing page. Only the browser knows whether somebody has left a conversation, so its button changes then. */
function Landing({ content, street, startRefs, onStart, onResume }: LandingProps) {
  const { audio, db, conversationStore, content: catalog } = Route.useRouteContext();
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
 * The program of today. It is not in the code that Home starts with. Where it does not load, Home goes on with
 * the new phrases.
 */
async function loadProgram(): Promise<Program> {
  if (loadedProgram !== undefined) return loadedProgram;
  try {
    const [part] = await Promise.all([
      import("../../features/old-lines/day-on-home.tsx"),
      isDesktopWindow() && import("../../features/old-lines/old-phrase-stage.tsx"),
    ]);
    loadedProgram = part.WithOldPhrases;
    return loadedProgram;
  } catch {
    return ProgramWithoutOldPhrases;
  }
}

type Program = ComponentType<DayOnHomeProps>;

let loadedProgram: Program | undefined;

function ProgramWithoutOldPhrases({ children }: DayOnHomeProps) {
  return children(dayWithoutOldPhrases);
}

/**
 * The program, once it is loaded. It builds the page again, so it waits for the end of a sound, and of a press on Play
 * whose sound is still to come. Nobody loses a phrase that they have just started.
 */
function useProgram(isAsked: boolean, isSounding: boolean): Program | undefined {
  const [loaded, setLoaded] = useState<LoadedProgram>({ program: loadedProgram });
  const [shown, setShown] = useState<LoadedProgram>({ program: undefined });
  const { program } = loaded;
  if (isAsked && !isSounding && program !== undefined && shown.program === undefined)
    setShown(loaded);
  useEffect(() => {
    if (!isAsked || program !== undefined) return undefined;
    let isHere = true;
    void loadProgram().then((next) => {
      if (isHere) setLoaded({ program: next });
    });
    return () => {
      isHere = false;
    };
  }, [isAsked, program]);
  return shown.program;
}

interface LoadedProgram {
  readonly program: Program | undefined;
}

const dayWithoutOldPhrases: DayOnHome = {
  repeats: undefined,
  instead: undefined,
  steps: undefined,
  end: undefined,
  more: undefined,
  goesOn: false,
};

/** Learn, which begins again when the Learner has chosen another Topic, so that it shows the changed plan. */
function HomePage() {
  const { chosen, key } = useLocation({
    select: ({ state }) => ({ chosen: state.chosen, key: state.chosen && state.key }),
    structuralSharing: true,
  });
  const lastKey = useRef(key);
  useEffect(() => {
    if (lastKey.current === key) return;
    lastKey.current = key;
    const heading = '[data-slot="day-done"] h2, main:not([data-slot="day-done"]) h1';
    document.querySelector<HTMLElement>(heading)?.focus({ preventScroll: true });
  }, [key]);
  return <LearnPage key={key} chosen={chosen} />;
}

interface LearnPageProps {
  chosen: string | undefined;
}

interface AskedDay {
  readonly on: LocalDay | undefined;
  /** Whether the Learner has met a phrase before that day, also when they have heard all of them again. */
  readonly hasEarlier: boolean;
}

function LearnPage({ chosen }: LearnPageProps) {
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
  useLayoutEffect(() => listScroll.follow(learnPlace), [listScroll]);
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
    const { opened, unheard = [] } = places.read();
    const hasUnknown = opened.some((id) => !met.has(id) && !unheard.includes(id));
    const hasReturned = (offerToday(metDays)?.lines.length ?? 0) > 0;
    const hasEarlier = isOld || hasUnknown || hasReturned;
    setAsked({ on: today, hasEarlier });
  }
  const [isSounding, setSounding] = useState(false);
  const Program = useProgram(asked.on !== undefined, isSounding);
  const leftFocus = useRef<LeftFocus>(undefined);
  useLayoutEffect(() => {
    if (Program === undefined || leftFocus.current === undefined) return;
    takeFocus(leftFocus.current);
    leftFocus.current = undefined;
  }, [Program]);
  const listAccess = useListAccess(access, context.lastAccess);
  const ways: LearnWays = {
    chooseTopic: (
      <ChooseTopic
        topics={content.topics}
        places={places}
        access={listAccess}
        dayPart={useDayPart(metDays, stage)}
        memory={stage}
      />
    ),
    practice: (
      <PracticeWays
        hasPrices={content.priceCount > 0}
        hasAnswers={hasAnswers(content.phrases)}
        access={listAccess}
        met={metIds(usePlaces(places)).size}
        focusReturn={focusReturn}
      />
    ),
  };
  const shared = {
    clock,
    audio,
    slower,
    voice,
    asksVoice,
    onVoiceChange: choose,
    saving,
    ways,
    chosen,
  };
  const show = (day?: DayOnHome, isWaiting = source.isWaiting) =>
    day?.instead || (
      <ByWidth
        phone={
          <HomeScreen
            {...source}
            ways={ways}
            chosen={chosen}
            isWaiting={isWaiting}
            hasSkipped={hasSkipped}
            hasSaidLines={hasSaidLines}
            voice={voice}
            memory={stage}
            focusReturn={focusReturn}
            soundsMark={soundsMark}
            repeats={day?.repeats}
            more={day?.more}
            steps={day?.steps}
            dayEnd={day?.end && { until: day.end.until }}
          />
        }
        desktop={
          <HomeStage
            {...source}
            {...home}
            {...shared}
            {...(day?.goesOn && { chosen: undefined })}
            isWaiting={isWaiting}
            hasSkipped={hasSkipped}
            hasSaidLines={hasSaidLines}
            endOfDay={day?.end}
            more={day?.more}
            steps={day?.steps}
            isBeforeProgram={day === undefined}
            onSound={day === undefined ? setSounding : undefined}
            focusReturn={focusReturn}
            memory={stage}
          />
        }
      />
    );
  if (Program === undefined) {
    const isWaiting = (asked.on !== undefined && asked.hasEarlier) || source.isWaiting;
    return <FocusHandover left={leftFocus}>{show(undefined, isWaiting)}</FocusHandover>;
  }
  return (
    <Suspense fallback={show(undefined, asked.hasEarlier || source.isWaiting)}>
      <Program
        key={today}
        source={{ ...source, metDays }}
        stage={shared}
        memory={stage}
        hadConversation={hasSaidLines && !asked.hasEarlier}
      >
        {show}
      </Program>
    </Suspense>
  );
}
