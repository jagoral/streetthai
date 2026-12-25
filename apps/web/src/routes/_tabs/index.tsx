import type { Voice } from "@streetthai/content";
import { createFileRoute, useHydrated } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAccess } from "../../billing/access-store.ts";
import { useAwaitsPaidAccess } from "../../billing/last-access.ts";
import { loadHomeContent } from "../../features/home/home-content.ts";
import { HomeScreen } from "../../features/home/home-screen.tsx";
import { HomeStage } from "../../features/home/home-stage.tsx";
import { loadLandingContent, type LandingContent } from "../../features/landing/landing-content.ts";
import { LandingMarks, takeEarlyPress } from "../../features/landing/landing-marks.tsx";
import { LandingPage } from "../../features/landing/landing-page.tsx";
import { useLearner, useLearnerVoiceChoice } from "../../features/learner/use-learner-voice.ts";
import { ByWidth } from "../../stage/by-width.tsx";

export const Route = createFileRoute("/_tabs/")({
  loader: async ({ context: { content } }) => {
    const [home, landing] = await Promise.all([
      loadHomeContent(content),
      loadLandingContent(content),
    ]);
    return { home, landing };
  },
  head: () => ({ links: [{ rel: "preconnect", href: "https://audio.streetthai.app" }] }),
  component: FirstPage,
});

/**
 * Home, or the landing page for somebody who has not pressed Start. The HTML holds both, because only the
 * browser knows who opens it (`LandingMarks`). Once the app runs, only the right one is left.
 */
function FirstPage() {
  const { db } = Route.useRouteContext();
  const { landing } = Route.useLoaderData();
  const hydrated = useHydrated();
  const { hasStarted } = useLearner(db);
  const startedHere = useRef(false);
  const isHome = hasStarted || landing === undefined;

  useEffect(() => {
    if (!isHome || !startedHere.current) return;
    startedHere.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  }, [isHome]);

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
          onStart={() => {
            startedHere.current = true;
            db.learner.start();
          }}
        />
      )}
    </>
  );
}

interface LandingStatesProps {
  content: LandingContent;
  onStart: () => void;
}

/** The three states that the HTML holds. The one that was painted goes on as the live page. */
function LandingStates({ content, onStart }: LandingStatesProps) {
  const { audio, db, clock } = Route.useRouteContext();
  const hydrated = useHydrated();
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
          isLive={hydrated}
          takeEarly={takeEarlyPress}
        />
      </div>
    ));
}

const states: readonly (Voice | undefined)[] = [undefined, "male", "female"];

function HomePage() {
  const {
    audio,
    slower,
    db,
    content,
    places,
    clock,
    focusReturn,
    stage,
    soundsMark,
    listScroll,
    ...context
  } = Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow("home"), [listScroll]);
  const access = useAccess(context.access);
  const { voice, choose } = useLearnerVoiceChoice(db);
  const source = {
    content,
    places,
    hasPaidAccess: access?.hasPaidAccess === true,
    isWaiting: useAwaitsPaidAccess(access, context.lastAccess, clock),
  };
  return (
    <ByWidth
      phone={
        <HomeScreen
          {...source}
          voice={voice}
          memory={stage}
          focusReturn={focusReturn}
          soundsMark={soundsMark}
        />
      }
      desktop={
        <HomeStage
          {...source}
          {...Route.useLoaderData().home}
          clock={clock}
          audio={audio}
          slower={slower}
          voice={voice}
          onVoiceChange={choose}
        />
      }
    />
  );
}
