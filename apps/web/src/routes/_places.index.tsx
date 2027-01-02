import questionFont from "@fontsource/schibsted-grotesk/files/schibsted-grotesk-latin-500-normal.woff2?url";
import { createFileRoute, useHydrated, useLocation, useRouter } from "@tanstack/react-router";
import { Suspense, use, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { soundAddress } from "../audio/kept-clips.ts";
import { saidSoFar } from "../features/about-you/said-lines.ts";
import { landingCode } from "../features/landing/landing-code.ts";
import { loadLandingContent } from "../features/landing/landing-content.ts";
import { LandingMarks } from "../features/landing/landing-marks.tsx";
import type { StartPlace, StartRefs } from "../features/landing/landing-page.tsx";
import { loadStreet } from "../features/landing/street/street-content.ts";
import { useLearner } from "../features/learner/use-learner-voice.ts";
import { where } from "../features/three-places/where.ts";
import { drawnInPage } from "../features/today/first-picture.tsx";
import { knownScenes, scenes, sceneToShow } from "../features/today/first-scene.ts";
import { SceneMark, SceneShown } from "../features/today/first-marks.tsx";
import { TodayFirst, type TodayFirstProps } from "../features/today/today-first.tsx";
import { useTodayParts } from "../features/today/use-today-parts.ts";
import { useOpener } from "../lib/focus-return.ts";

export const Route = createFileRoute("/_places/")({
  beforeLoad: async ({ context: { db } }) => {
    if (!db.learner.read().hasStarted) await landingCode.load();
  },
  loader: async ({ context: { content } }) => {
    const [landing, street] = await Promise.all([loadLandingContent(content), loadStreet(content)]);
    return { landing, street };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: () => ({
    links: [
      { rel: "preconnect", href: soundAddress },
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: questionFont,
        crossOrigin: "anonymous",
      },
    ],
  }),
  component: FirstPage,
});

/**
 * *Today*, or the landing page for somebody who has not started. The HTML holds both, because only the
 * browser knows who opens it (`LandingMarks`). Once the app runs, only the right one is left. Whoever has started never
 * loads the code of the landing page: its HTML waits, hidden, until it goes.
 */
function FirstPage() {
  const { conversationStore, db, focusReturn } = Route.useRouteContext();
  const router = useRouter();
  const startRefs: StartRefs = {
    first: useOpener(focusReturn, startIn("first")).ref,
    bar: useOpener(focusReturn, startIn("bar")).ref,
    last: useOpener(focusReturn, startIn("last")).ref,
  };
  const { landing, street } = Route.useLoaderData();
  const hydrated = useHydrated();
  const { hasStarted } = useLearner(db);
  const startedHere = useRef(false);
  const LandingHere = useLandingCode(hydrated && !hasStarted && landing !== undefined);
  const isToday = hasStarted || landing === undefined || (hydrated && LandingHere === undefined);

  useEffect(() => {
    if (!isToday || !startedHere.current) return;
    startedHere.current = false;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  }, [isToday]);

  const leadsOn = hydrated && !isToday;
  useEffect(() => {
    if (leadsOn) void router.preloadRoute({ to: where.start });
  }, [leadsOn, router]);

  function showToday(): void {
    startedHere.current = true;
    db.learner.start();
  }

  /**
   * The first visit, or *Today* when that is not there, as without a signal. Its button asks for the visit again. Whoever
   * said lines in the conversation of the older app comes to *Today* too, which counts them.
   */
  async function start(from: StartPlace): Promise<void> {
    if (saidSoFar(conversationStore).length > 0) return showToday();
    const matches = await router.preloadRoute({ to: where.start });
    if (matches === undefined || matches.some(({ status }) => status === "error")) {
      return showToday();
    }
    focusReturn.opened(startIn(from));
    await router.navigate({ to: where.start });
  }

  return (
    <>
      <LandingMarks />
      {(!hydrated || isToday) && (
        <div key="home" data-first="home" className="contents">
          <Today />
        </div>
      )}
      {landing !== undefined && (!hydrated || !isToday) && (
        <div key="landing" data-first="landing" className="contents">
          <Suspense>
            {LandingHere === undefined ? (
              <AsInHtml />
            ) : (
              <LandingHere
                content={landing}
                street={street}
                startRefs={startRefs}
                onStart={(from) => void start(from)}
              />
            )}
          </Suspense>
        </div>
      )}
    </>
  );
}

/**
 * The landing page, once its code is there. It is there from the start for somebody new. Somebody who has started may need it
 * later, when another tab forgets them, and *Today* stays until it has come.
 */
function useLandingCode(isNeeded: boolean) {
  const Loaded = useSyncExternalStore(landingCode.subscribe, landingCode.read, landingCode.read);
  useEffect(() => {
    if (isNeeded && Loaded === undefined) landingCode.load().catch(() => undefined);
  }, [isNeeded, Loaded]);
  return Loaded;
}

/** Leaves what the HTML has in this place as it is. */
function AsInHtml(): never {
  return use(never);
}

const never = new Promise<never>(() => undefined);

function startIn(place: StartPlace): string {
  return `landing-start-${place}`;
}

/** The scripts of the page are only for its HTML. The page that React draws after them has the same scene. */
function Today() {
  const early = useRef(false);
  return useHydrated() ? (
    <TodayHere early={early} />
  ) : (
    <>
      <SceneMark />
      <TodayFirst scene={undefined} early={early} isFromServer />
      <SceneShown />
    </>
  );
}

function TodayHere({ early }: Pick<TodayFirstProps, "early">) {
  const isSoundMissing = useLocation({ select: ({ state }) => state.isSoundMissing === true });
  const { openStorage, clock, dailyTalk, content } = Route.useRouteContext();
  const [scene] = useState(() => {
    try {
      return sceneToShow(
        (key) => openStorage().getItem(key),
        clock.now(),
        knownScenes,
        !navigator.onLine,
      );
    } catch {
      return undefined;
    }
  });
  const [drawn] = useState(drawnInPage);
  const parts = useTodayParts(dailyTalk, content, scene ?? scenes.newHere);
  return parts === undefined ? (
    <TodayFirst scene={scene} drawn={drawn} early={early} />
  ) : (
    <parts.TodayOpen
      dailyTalk={parts.dailyTalk}
      isSoundMissing={isSoundMissing}
      scene={scene}
      drawn={drawn}
      early={early}
    />
  );
}
