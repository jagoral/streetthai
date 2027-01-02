import type { ContentCatalog } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import {
  RouterProvider,
  createMemoryHistory,
  createRouter,
  type AnyRoute,
  type AnyRouter,
} from "@tanstack/react-router";
import { flushSync } from "react-dom";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeAll, beforeEach, expect, onTestFinished } from "vitest";
import { page } from "vitest/browser";
import { networkClips } from "../src/audio/kept-clips.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { createAccessStore } from "../src/billing/access-store.ts";
import { createPaymentNotes } from "../src/billing/payment-note.ts";
import { createLastAccess } from "../src/billing/last-access.ts";
import type { LearnerSession } from "../src/billing/session-store.ts";
import { politeWordKey, startedKey } from "../src/db/learner-voice-store.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { createFirstSave } from "../src/features/saved/first-save.ts";
import type { SavedPlace } from "../src/features/saved/saved-words.ts";
import { createSavedStore } from "../src/features/saved/saved-store.ts";
import { createConversationStore } from "../src/features/about-you/conversation-store.ts";
import { createHighPoliteNote } from "../src/features/learner/high-polite-note.ts";
import { createSoundsMark } from "../src/features/sounds/sounds-mark.ts";
import { createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { createStallVisits } from "../src/features/stall/stall-visits.ts";
import type { DailyTalk } from "../src/features/talk-page/daily-talk.ts";
import {
  createLateDailyTalk,
  type LateDailyTalk,
} from "../src/features/talk-page/late-daily-talk.ts";
import { createMetDaysStore } from "../src/features/met-days/met-days.ts";
import { createPlaceStore } from "../src/features/topics/places.ts";
import { createMeaningsSetting } from "../src/features/phrases/meanings-setting.ts";
import { createNumbersFirst } from "../src/features/price-drill/numbers-first.tsx";
import { createEnglishFirst } from "../src/features/words/english-first.ts";
import {
  movingPictures,
  type MovingPictures,
} from "../src/features/words/moving/moving-pictures.ts";
import type { DaysPhone } from "../src/features/my-days/days-phone.ts";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { createListScroll } from "../src/lib/list-scroll.ts";
import { createOpenWords } from "../src/features/words/open-words.ts";
import { Route as rootRoute, type RouterContext } from "../src/routes/__root.tsx";
import { Route as tabsRoute } from "../src/routes/_tabs.tsx";
import { Route as foodRoute } from "../src/routes/_tabs/food.tsx";
import { Route as homeRoute } from "../src/routes/_tabs/index.tsx";
import { Route as dishRoute } from "../src/routes/food.$slug.tsx";
import { Route as helloRoute } from "../src/routes/hello.tsx";
import { Route as politeWordRoute } from "../src/routes/polite-word.tsx";
import { Route as stallRoute } from "../src/routes/stall.tsx";
import { Route as phrasesRoute } from "../src/routes/_tabs/phrases.tsx";
import { Route as buildUpRepliesRoute } from "../src/routes/phrases.build.$id.replies.tsx";
import { Route as buildUpRoute } from "../src/routes/phrases.build.$id.tsx";
import { Route as repliesRoute } from "../src/routes/phrases.$id.replies.tsx";
import { Route as phraseRoute } from "../src/routes/phrases.$id.tsx";
import { Route as wordSetRoute } from "../src/routes/phrases.words.$id.tsx";
import { Route as wordsRoute } from "../src/routes/phrases.words.index.tsx";
import { Route as plansRoute } from "../src/routes/plans.tsx";
import { Route as answersRoute } from "../src/routes/answers.tsx";
import { Route as earlierRoute } from "../src/routes/earlier.tsx";
import { Route as pricesRoute } from "../src/routes/prices.tsx";
import { Route as savedRoute } from "../src/routes/saved.tsx";
import { Route as helpRoute } from "../src/routes/settings.help.tsx";
import { Route as soundsRoute } from "../src/routes/sounds.tsx";
import { Route as topicRoute } from "../src/routes/topics.$id.tsx";
import { Route as placesRoute } from "../src/routes/new.tsx";
import { Route as todayRoute } from "../src/routes/new.index.tsx";
import { Route as placesFoodRoute } from "../src/routes/new.food.index.tsx";
import { Route as placesDishRoute } from "../src/routes/new.food.$slug.tsx";
import { Route as placesRepliesRoute } from "../src/routes/new.phrases.$id.replies.tsx";
import { Route as placesPhraseRoute } from "../src/routes/new.phrases.$id.tsx";
import { Route as placesTopicRoute } from "../src/routes/new.topics.$id.tsx";
import { Route as daysRoute } from "../src/routes/new.days.index.tsx";
import { Route as dayRoute } from "../src/routes/new.days.told.tsx";
import { Route as monthRoute } from "../src/routes/new.days.hear.tsx";
import { Route as heldRoute } from "../src/routes/new.days.held.tsx";
import { Route as peopleRoute } from "../src/routes/new.days.people.tsx";
import { Route as startRoute } from "../src/routes/new_.start.tsx";
import { Route as talkRoute } from "../src/routes/new_.talk.tsx";
import { Route as placesPhrasesRoute } from "../src/routes/new.phrases.index.tsx";
import { Route as linesRoute } from "../src/routes/new.phrases.lines.tsx";
import { Route as placeRoute } from "../src/routes/new.phrases.places.$id.tsx";
import { Route as practiseRoute } from "../src/routes/new.phrases.practise.tsx";
import { Route as settingsRoute } from "../src/routes/_tabs/settings.tsx";
import { where } from "../src/features/three-places/where.ts";
import { createFoodText } from "../src/features/food/food-text.ts";
import { focusNewTitles } from "../src/lib/title-focus.ts";
import { browserMotion, type RideMotion } from "../src/ride/ride-motion.ts";
import { RideMotionContext } from "../src/ride/use-ball-ride.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import globalCss from "../src/styles.css?inline";
import {
  FakeBillingServer,
  FakeClock,
  FakePaddle,
  clearTestDatabases,
  day0,
  openTestConnection,
} from "./billing-harness.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeClickSounds, clickSoundsSetting } from "./fake-click-sounds.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { mapStorage } from "./map-storage.ts";
import { loadFonts, type PageSize } from "./screen-checks.ts";

let dbName = "";

/**
 * Loads the styles and gives each test an empty device. Call it once per file, with its own name.
 * The page has its `size` before each test and is not set back after one. Vitest does nothing when the size
 * is already right, and each change can stop the page for good in Chromium (microsoft/playwright#44939).
 */
export function useAppPage(name: string, size: PageSize = [414, 896]): void {
  dbName = name;

  beforeAll(async () => {
    const style = document.createElement("style");
    style.textContent = `${designTokensCss}${globalCss}`;
    document.head.append(style);
    await loadFonts();
  });

  beforeEach(async () => {
    await page.viewport(...size);
    await clearTestDatabases(name);
  });

  afterEach(() => {
    document.documentElement.classList.remove("dark");
  });
}

export interface AppSetup {
  /** The ids that are saved on the device, the last one last. */
  saved?: readonly string[];
  signedInAs?: LearnerSession | null;
  /** Where the saves live, as the words after a save say. */
  savedPlace?: SavedPlace;
  serve?: (server: FakeBillingServer) => void;
  /** Changes the device's storage before the app opens it. */
  device?: (connection: DbConnection) => DbConnection;
  /** Lets the server's answer about access, and the wait for it, never end. */
  neverAnswers?: boolean;
  /** Whether nobody has pressed Start on this device, so that `/` is the landing page. */
  isNew?: boolean;
  /** Whether nobody has chosen a polite word on this device, so that a page with a line asks for it. */
  hasNoWord?: boolean;
  /** What the browser keeps for the app besides its database. */
  local?: Map<string, string>;
  /** The addresses that were open before the first one, for a page that was loaded again. */
  before?: readonly string[];
  /** The moving pictures of the Word Sets, unless they are those of the app. */
  movingPictures?: MovingPictures;
  /** What the browser answers when it is asked to keep the saves. */
  persist?: () => Promise<boolean>;
  /** The library, unless it is the frozen one. */
  content?: ContentCatalog;
  /** When the app opens, unless it is `day0`. */
  now?: Date;
  /** What *My days* asks of the phone. */
  daysPhone?: DaysPhone;
  /** The signal and the recordings of the phone, for the daily talk. */
  talkPhone?: TalkPhoneParts;
  /** The page comes from the server first, as after a reload. */
  isFromServer?: boolean;
  /** What the ball rides with, unless it is the browser. */
  rideMotion?: RideMotion;
}

type TalkPhoneParts = Pick<DailyTalk, "clips" | "signal">;

export interface MountedApp {
  router: AnyRouter;
  audio: FakeAudioPlayer;
  clickSounds: FakeClickSounds;
  paddle: FakePaddle;
  server: FakeBillingServer;
  /** Lets the time stand still until the returned function is called, so that a line stays. */
  clock: FakeClock;
  /** The ids that the device has stored, newest first. */
  stored: () => Promise<readonly string[]>;
  /** The address without its origin. */
  address: () => string;
  /** Lets React do everything now that it put off, such as to begin to count. */
  catchUp: () => void;
  /** Closes the app and leaves the device as it is. */
  close: () => Promise<void>;
}

/** Home, the Topics, the phrase pages, Saved and the Paywall with their real routes, on a device of their own. */
export async function mountApp(path: string, setup: AppSetup = {}): Promise<MountedApp> {
  const {
    saved = [],
    signedInAs = null,
    savedPlace,
    serve,
    device,
    before = [],
    content = frozenCatalog,
    local = new Map<string, string>(),
  } = setup;
  if (setup.isNew !== true) local.set(startedKey, "1");
  if (setup.isNew !== true && setup.hasNoWord !== true && !local.has(politeWordKey))
    local.set(politeWordKey, "krap");
  const localStorage = mapStorage(local);
  const own = openTestConnection(dbName, () => localStorage);
  const { db } = await own.open();
  await db.memoryBank.change({
    save: saved.map((id, order) => ({
      id,
      savedAt: new Date(day0.getTime() + order).toISOString(),
    })),
    remove: [],
  });
  const connection = device?.(own) ?? own;
  const server = new FakeBillingServer(signedInAs);
  serve?.(server);
  const clock = new FakeClock(setup.now);
  if (setup.neverAnswers === true) {
    clock.hold();
    server.answer = () => new Promise(() => {});
  }
  const audio = new FakeAudioPlayer();
  const paddle = new FakePaddle();
  const clickSounds = new FakeClickSounds();
  const access = createAccessStore({
    connection,
    billingApi: server.api,
    clock: { now: clock.now, sleep: neverEnds },
  });
  const openStorage = () => localStorage;
  const metDays = createMetDaysStore(openStorage, clock);
  const context: RouterContext = {
    db: connection,
    openStorage,
    registerServiceWorker: () => {},
    content,
    audio,
    clickSounds,
    clickSoundsSetting: clickSoundsSetting(),
    englishFirst: createEnglishFirst(() => window.localStorage),
    numbersFirst: createNumbersFirst(() => localStorage),
    food: createFoodText(() => localStorage),
    meaningsSetting: createMeaningsSetting(() => localStorage),
    slower: createSlowerStore(),
    clock,
    billingApi: server.api,
    paddle,
    payments: createPaymentNotes(() => localStorage),
    access,
    lastAccess: createLastAccess({
      access,
      openStorage: () => localStorage,
      session: server.api.session,
      clock,
    }),
    saved: createSavedStore({
      ...(savedPlace !== undefined && { place: () => savedPlace }),
      connection,
      clock,
      openStorage: () => localStorage,
      inTurn: (work) => work(),
    }),
    firstSave: createFirstSave(
      () => localStorage,
      () => (setup.persist === undefined ? undefined : { persist: setup.persist }),
    ),
    places: createPlaceStore(() => localStorage, metDays),
    metDays,
    missedAnswers: createMissedStore(() => localStorage),
    focusReturn: createFocusReturn(),
    listScroll: createListScroll(),
    openWords: createOpenWords(),
    stage: createStageMemory(),
    soundsMark: createSoundsMark(() => localStorage),
    highPoliteNote: createHighPoliteNote(() => localStorage),
    conversationStore: createConversationStore(() => localStorage),
    dailyTalk: onPhone(
      createLateDailyTalk({
        openStorage,
        openDeviceStorage: () => localStorage,
        clock,
        metDays,
        clips: networkClips,
      }),
      setup.talkPhone,
    ),
    stallVisits: createStallVisits(() => localStorage),
    movingPictures: setup.movingPictures ?? movingPictures,
    ...(setup.daysPhone !== undefined && { daysPhone: setup.daysPhone }),
  };
  const routerAt = (...entries: readonly string[]) =>
    createRouter({
      routeTree,
      context,
      history: createMemoryHistory({ initialEntries: [...entries] }),
      scrollRestoration: true,
    });
  const container = document.createElement("div");
  document.body.append(container);
  if (setup.isFromServer === true) {
    const onServer = routerAt(path.replace(/#.*$/, ""));
    await onServer.load();
    container.innerHTML = renderToString(<RouterProvider router={onServer} />);
  }
  const router = routerAt(...before, path);
  focusNewTitles(router);
  const app = () => (
    <RideMotionContext value={setup.rideMotion ?? browserMotion}>
      <RouterProvider router={router} />
    </RideMotionContext>
  );
  const isFromServer = setup.isFromServer === true;
  if (isFromServer) await router.load();
  const root = isFromServer
    ? hydrateRoot(container, app(), { onRecoverableError: reportError })
    : createRoot(container);
  const draw = () => root.render(app());
  if (!isFromServer) draw();
  let closing: Promise<void> | undefined;
  const close = () => {
    closing ??= db.close();
    root.unmount();
    container.remove();
    return closing;
  };
  onTestFinished(close);
  await expect.poll(() => container.querySelector("main")).not.toBeNull();
  return {
    router,
    audio,
    clickSounds,
    paddle,
    server,
    clock,
    stored: async () => {
      await db.memoryBank.preload();
      return (db.memoryBank.phrases() ?? []).map(({ id }) => id);
    },
    address: () => router.state.location.href,
    catchUp: () => flushSync(draw),
    close,
  };
}

/** The wait for the server's answer about access. It never overtakes the answer, however slow the device is. */
const neverEnds = () => new Promise<void>(() => {});

const routeTree = joinRoutes();

/** Joins the pages as `routeTree.gen.ts` does, without the API route, whose code runs on a server only. */
function joinRoutes() {
  Object.assign(rootRoute.options, { shellComponent: undefined });
  place(tabsRoute, rootRoute, { id: "/_tabs" });
  place(homeRoute, tabsRoute, { id: "/", path: "/" });
  place(foodRoute, tabsRoute, { id: "/food", path: "/food" });
  place(dishRoute, rootRoute, { id: "/food/$slug", path: "/food/$slug" });
  place(phrasesRoute, tabsRoute, { id: "/phrases", path: "/phrases" });
  place(phraseRoute, rootRoute, { id: "/phrases/$id", path: "/phrases/$id" });
  place(repliesRoute, phraseRoute, { id: "/replies", path: "/replies" });
  place(buildUpRoute, rootRoute, { id: "/phrases/build/$id", path: "/phrases/build/$id" });
  place(buildUpRepliesRoute, buildUpRoute, { id: "/replies", path: "/replies" });
  place(wordsRoute, rootRoute, { id: "/phrases/words/", path: "/phrases/words/" });
  place(wordSetRoute, rootRoute, { id: "/phrases/words/$id", path: "/phrases/words/$id" });
  place(plansRoute, rootRoute, { id: "/plans", path: "/plans" });
  place(answersRoute, rootRoute, { id: "/answers", path: "/answers" });
  place(earlierRoute, rootRoute, { id: "/earlier", path: "/earlier" });
  place(pricesRoute, rootRoute, { id: "/prices", path: "/prices" });
  place(savedRoute, rootRoute, { id: "/saved", path: "/saved" });
  place(helpRoute, rootRoute, { id: "/settings/help", path: "/settings/help" });
  place(soundsRoute, rootRoute, { id: "/sounds", path: "/sounds" });
  place(helloRoute, rootRoute, { id: "/hello", path: "/hello" });
  place(politeWordRoute, rootRoute, { id: "/polite-word", path: "/polite-word" });
  place(stallRoute, rootRoute, { id: "/stall", path: "/stall" });
  place(topicRoute, rootRoute, { id: "/topics/$id", path: "/topics/$id" });
  place(settingsRoute, tabsRoute, { id: "/settings", path: "/settings" });
  place(placesRoute, rootRoute, { id: where.today, path: where.today });
  place(todayRoute, placesRoute, { id: "/", path: "/" });
  place(talkRoute, rootRoute, { id: "/new_/talk", path: where.talk });
  place(startRoute, rootRoute, { id: "/new_/start", path: where.start });
  for (const [route, path] of [
    [daysRoute, where.days],
    [dayRoute, where.day],
    [monthRoute, where.month],
    [heldRoute, where.held],
    [peopleRoute, where.people],
    [placesPhrasesRoute, where.phrases],
    [linesRoute, where.lines],
    [placeRoute, where.place],
    [practiseRoute, where.practise],
    [placesPhraseRoute, where.phrase],
    [placesFoodRoute, where.dishes],
    [placesDishRoute, where.dish],
    [placesTopicRoute, where.topic],
  ] as const) {
    const inPlaces = path.slice(where.today.length);
    place(route, placesRoute, { id: inPlaces, path: inPlaces });
  }
  place(placesRepliesRoute, placesPhraseRoute, { id: "/replies", path: "/replies" });
  return rootRoute.addChildren([
    tabsRoute.addChildren([homeRoute, phrasesRoute, foodRoute, settingsRoute]),
    placesRoute.addChildren([
      todayRoute,
      daysRoute,
      dayRoute,
      monthRoute,
      heldRoute,
      peopleRoute,
      placesPhrasesRoute,
      linesRoute,
      placeRoute,
      practiseRoute,
      placesPhraseRoute.addChildren([placesRepliesRoute]),
      placesFoodRoute,
      placesDishRoute,
      placesTopicRoute,
    ]),
    talkRoute,
    startRoute,
    dishRoute,
    phraseRoute.addChildren([repliesRoute]),
    buildUpRoute.addChildren([buildUpRepliesRoute]),
    wordsRoute,
    wordSetRoute,
    plansRoute,
    answersRoute,
    earlierRoute,
    pricesRoute,
    savedRoute,
    helpRoute,
    soundsRoute,
    topicRoute,
    politeWordRoute,
    helloRoute,
    stallRoute,
  ]);
}

interface RoutePlace {
  id: string;
  path?: string;
}

function place(route: AnyRoute, parent: AnyRoute, at: RoutePlace): void {
  Object.assign(route.options, { ...at, getParentRoute: () => parent });
}

/** The daily talk of the app on another phone, the same one each time. */
function onPhone(ofApp: LateDailyTalk, phone: TalkPhoneParts | undefined): LateDailyTalk {
  if (phone === undefined) return ofApp;
  let opening: Promise<DailyTalk> | undefined;
  return () => {
    opening ??= ofApp().then((talk) => ({ ...talk, ...phone }));
    return opening;
  };
}
