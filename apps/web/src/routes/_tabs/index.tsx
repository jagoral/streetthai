import type { Voice } from "@streetthai/content";
import { createFileRoute, useHydrated, useRouter } from "@tanstack/react-router";
import { Suspense, lazy, useEffect, useRef, useState, type Ref } from "react";
import { soundAddress } from "../../audio/kept-clips.ts";
import { useAccess } from "../../billing/access-store.ts";
import { useAwaitsPaidAccess } from "../../billing/last-access.ts";
import { addressOf, openPlace } from "../../features/conversation/conversation-address.ts";
import { goOnLabel, startAgainLabel } from "../../features/conversation/conversation-labels.ts";
import { otherVoice, type Place } from "../../features/conversation/conversation-places.ts";
import { loadHomeContent } from "../../features/home/home-content.ts";
import { HomeScreen } from "../../features/home/home-screen.tsx";
import { HomeStage } from "../../features/home/home-stage.tsx";
import { loadLandingContent, type LandingContent } from "../../features/landing/landing-content.ts";
import { LandingMarks, takeEarlyPress } from "../../features/landing/landing-marks.tsx";
import { LandingPage } from "../../features/landing/landing-page.tsx";
import {
  useLacksPoliteWord,
  useLearner,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import type { DayOnHome, DayOnHomeProps } from "../../features/old-lines/day-on-home.tsx";
import type { LocalDay } from "../../features/old-lines/met-days.ts";
import { offerToday } from "../../features/old-lines/offer.ts";
import { useToday } from "../../features/old-lines/use-today.ts";
import { useOpener } from "../../lib/focus-return.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import { isDesktopWindow } from "../../stage/stage-window.ts";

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
 * Home, or the landing page for somebody who has not pressed Start. The HTML holds both, because only the
 * browser knows who opens it (`LandingMarks`). Once the app runs, only the right one is left.
 */
function FirstPage() {
  const { audio, db, conversationStore, focusReturn } = Route.useRouteContext();
  const router = useRouter();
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

  const leadsOn = hydrated && !isHome && landing.hasConversation;
  useEffect(() => {
    if (leadsOn) void router.preloadRoute({ to: "/hello" });
  }, [leadsOn, router]);

  function startHere(): void {
    startedHere.current = true;
    db.learner.start();
  }

  /** The neighbour's clip starts without sound inside the tap. Without a network Start opens Home. */
  async function openConversation({ phrase }: LandingContent): Promise<void> {
    const { voice } = db.learner.read();
    const url = voice && phrase.lines[otherVoice(voice)].clip?.url;
    if (url !== undefined) audio.prepare(url);
    const matches = await router.preloadRoute({ to: "/hello" });
    if (matches === undefined || matches.some(({ status }) => status === "error")) {
      audio.stop();
      startHere();
      return;
    }
    lead("start", "");
  }

  /** Back to the line that was left, in silence. The page is there without a network too, or Home opens. */
  async function resumeConversation(place: Place): Promise<void> {
    const matches = await router.preloadRoute({ to: "/hello" });
    if (matches === undefined || matches.some(({ status }) => status === "error")) startHere();
    else lead("resume", addressOf(place));
  }

  function lead(way: "start" | "resume", hash: string): void {
    conversationStore.noteWayIn(way);
    focusReturn.opened("landing-start");
    void router.navigate({ to: "/hello", hash, hashScrollIntoView: false });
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
        <LandingStates
          key="landing"
          content={landing}
          startRef={opener.ref}
          onResume={landing.hasConversation ? resumeConversation : undefined}
          onStart={() => {
            if (landing.hasConversation) void openConversation(landing);
            else startHere();
          }}
        />
      )}
    </>
  );
}

interface LandingStatesProps {
  content: LandingContent;
  startRef: Ref<HTMLButtonElement>;
  onStart: () => void;
  onResume: ((place: Place) => Promise<void>) | undefined;
}

/** The three states that the HTML holds. The one that was painted goes on as the live page. */
function LandingStates({ content, startRef, onStart, onResume }: LandingStatesProps) {
  const { audio, db, clock, conversationStore } = Route.useRouteContext();
  const hydrated = useHydrated();
  const choices = conversationStore.read();
  const kept = hydrated && onResume !== undefined ? conversationStore.readPlace() : undefined;
  const left = kept && openPlace(kept, choices);
  const practice = left?.part === "learn" ? undefined : conversationStore.readPractice();
  const { voice, isKnown } = useLearner(db);
  const [painted] = useState(() => db.learner.read().voice);

  useEffect(() => {
    const { dataset } = document.documentElement;
    if (isKnown && dataset["landing"] === "wait") dataset["landing"] = "";
  }, [isKnown]);

  return states
    .filter((state) => !hydrated || state === painted)
    .map((state) => (
      <div key={state ?? "none"} data-first={state ?? "none"} className="contents">
        <LandingPage
          content={content}
          voice={hydrated ? voice : state}
          audio={audio}
          clock={clock}
          onChoose={db.learner.chooseFirst}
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
          isLive={hydrated}
          takeEarly={takeEarlyPress}
        />
      </div>
    ));
}

const states: readonly (Voice | undefined)[] = [undefined, "male", "female"];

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
