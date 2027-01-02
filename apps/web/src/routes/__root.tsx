import type { FoodText } from "../features/food/food-text.ts";
import { pageColors } from "@streetthai/ui";
import {
  HeadContent,
  Outlet,
  ScriptOnce,
  Scripts,
  useChildMatches,
  createRootRouteWithContext,
  useHydrated,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode, useState } from "react";
import type { StallVisits } from "../features/stall/stall-visits.ts";
import type { ContentCatalog } from "@streetthai/content";
import type { AudioPlayer } from "../audio/audio-player.ts";
import { watchPresses } from "../audio/presses.ts";
import type { ClickSoundsSetting } from "../audio/click-sounds-setting.ts";
import type { ClickSounds } from "../audio/click-sounds.ts";
import type { SlowerStore } from "../audio/slower-store.ts";
import type { AccessStore } from "../billing/access-store.ts";
import type { BillingApiClient } from "../billing/api-client.ts";
import type { Clock } from "../billing/clock.ts";
import type { LastAccess } from "../billing/last-access.ts";
import type { PaddleCheckoutAdapter } from "../billing/paddle-adapter.ts";
import type { PaymentNotes } from "../billing/payment-note.ts";
import { AppFrame } from "../components/app-shell.tsx";
import { foodMark, politeMark } from "../components/device-marks.tsx";
import { ThemeProvider } from "../components/theme-provider.tsx";
import type { DbConnection } from "../db/use-street-thai-db.ts";
import { ErrorFallback } from "../components/error-fallback.tsx";
import type { SessionStore } from "../billing/session-store.ts";
import { useLearnerSession } from "../billing/use-entitlement.ts";
import type { ClaimQuestionProps } from "../features/account/claim-question.tsx";
import type { EndedSessionProps } from "../features/account/ended-session.tsx";
import { RailAccount } from "../features/account/rail-account.tsx";
import { landingPhrases } from "../features/landing/landing-content.ts";
import { landingPaths } from "../features/landing/landing-marks.tsx";
import { startOnWayToLearn } from "../features/landing/way-to-learn.ts";
import { useOwnWords } from "../features/conversation/own-words.ts";
import type { ConversationStore } from "../features/conversation/conversation-store.ts";
import type { LateDailyTalk } from "../features/talk-page/late-daily-talk.ts";
import { useLearner } from "../features/learner/use-learner-voice.ts";
import type { FirstSave } from "../features/saved/first-save.ts";
import type { SavedStore } from "../features/saved/saved-store.ts";
import type { HighPoliteNote } from "../features/learner/high-polite-note.ts";
import type { SoundsMark } from "../features/sounds/sounds-mark.ts";
import type { MissedStore } from "../features/answer-drill/missed-store.ts";
import type { DaysPhone } from "../features/my-days/days-phone.ts";
import type { MetDaysStore } from "../features/old-lines/met-days.ts";
import type { PlaceStore } from "../features/topics/places.ts";
import type { FocusReturn } from "../lib/focus-return.ts";
import type { MeaningsSetting } from "../features/phrases/meanings-setting.ts";
import type { MovingPictures } from "../features/words/moving/moving-pictures.ts";
import type { NumbersFirst } from "../features/price-drill/numbers-first.tsx";
import type { EnglishFirst } from "../features/words/english-first.ts";
import { hasExchange } from "../lib/area-switch.ts";
import type { AreaStorage } from "../lib/area.ts";
import type { ListScroll } from "../lib/list-scroll.ts";
import { useLastPlace } from "../lib/came-from.tsx";
import { shownPath } from "../lib/shown-path.ts";
import { PlacesRail } from "../features/three-places/places-rail.tsx";
import { isInPlaces } from "../features/three-places/where.ts";
import type { OpenWords } from "../features/words/open-words.ts";
import { phoneTextScript } from "../lib/phone-text.ts";
import { loadingScript } from "../lib/watch-loading.ts";
import type { ProgressSync } from "../sync/lazy-sync.ts";
import type { StageMemory } from "../stage/stage-memory.ts";
import stylesHref from "../styles.css?url";

export interface RouterContext {
  db: DbConnection;
  /** What belongs to the person who uses this browser now, and to nobody else. */
  openStorage: () => AreaStorage;
  registerServiceWorker: () => void;
  content: ContentCatalog;
  audio: AudioPlayer;
  clickSounds: ClickSounds;
  clickSoundsSetting: ClickSoundsSetting;
  englishFirst: EnglishFirst;
  numbersFirst: NumbersFirst;
  food: FoodText;
  meaningsSetting: MeaningsSetting;
  slower: SlowerStore;
  clock: Clock;
  billingApi: BillingApiClient;
  paddle: PaddleCheckoutAdapter;
  payments: PaymentNotes;
  access: AccessStore;
  lastAccess: LastAccess;
  saved: SavedStore;
  firstSave: FirstSave;
  places: PlaceStore;
  metDays: MetDaysStore;
  missedAnswers: MissedStore;
  focusReturn: FocusReturn;
  listScroll: ListScroll;
  openWords: OpenWords;
  stage: StageMemory;
  soundsMark: SoundsMark;
  highPoliteNote: HighPoliteNote;
  conversationStore: ConversationStore;
  stallVisits: StallVisits;
  dailyTalk: LateDailyTalk;
  movingPictures: MovingPictures;
  /** What *My days* asks of the phone. Only a test puts its own in the place of the browser's. */
  daysPhone?: DaysPhone;
  /** Only while the exchange with the account is switched on. */
  progressSync?: ProgressSync | undefined;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: light)",
        content: pageColors.light,
      },
      {
        name: "theme-color",
        media: "(prefers-color-scheme: dark)",
        content: pageColors.dark,
      },
      { title: "StreetThai" },
    ],
    links: [
      { rel: "stylesheet", href: stylesHref },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootDocument,
  component: RootComponent,
});

/** Whether this page stands without the rail and the tab bar, because nobody has pressed Start here. */
function useIsBeforeStart(): boolean {
  const { db, content } = Route.useRouteContext();
  const { hasStarted } = useLearner(db);
  const path = useRouterState({ select: shownPath });
  return !hasStarted && landingPaths.has(path) && landingPhrases(content).first !== undefined;
}

/** Whether the Learner came here from the three places. Learn and the tab Phrases never belong to them. */
function useIsFromPlaces(): boolean {
  const from = useLastPlace();
  const path = useRouterState({ select: shownPath });
  return from !== undefined && path !== "/" && path !== "/phrases";
}

/** Reads the marks of the device again when another tab changes them, or the browser's Back shows this page. */
function refreshWhenBack(page: Window, refresh: () => void): () => void {
  const listening = new AbortController();
  const { signal } = listening;
  page.addEventListener("storage", refresh, { signal });
  page.addEventListener("pageshow", refresh, { signal });
  return () => listening.abort();
}

/** Only Safari on iOS has this mark, so no other browser loads the drawing. */
function offerLaunchImagesOnIos(): void {
  if (!("standalone" in navigator)) return;
  void import("../lib/launch-image.ts").then(
    ({ offerLaunchImages }) => offerLaunchImages(window),
    () => {},
  );
}

interface RootDocumentProps {
  children: ReactNode;
}

/** The scripts of the page are only for its HTML, so the build leaves them out of the code for the browser. */
function RootDocument({ children }: RootDocumentProps) {
  const hydrated = useHydrated();
  const isBeforeStart = useIsBeforeStart();
  return (
    <html
      lang="en"
      data-hydrated={hydrated}
      data-landing={isBeforeStart ? "" : undefined}
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body>
        {import.meta.env.SSR && <ScriptOnce>{loadingScript}</ScriptOnce>}
        <ThemeProvider
          beforePaint={import.meta.env.SSR ? `${politeMark}${foodMark}${phoneTextScript}` : ""}
        >
          {children}
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { registerServiceWorker, db, billingApi, clock, clickSounds, clickSoundsSetting, saved } =
    Route.useRouteContext();
  const { progressSync } = Route.useRouteContext();
  const isHydrated = useHydrated();
  useOwnWords();
  useEffect(registerServiceWorker, [registerServiceWorker]);
  useEffect(() => progressSync?.start(), [progressSync]);
  useEffect(offerLaunchImagesOnIos, []);
  useEffect(() => void saved.load(), [saved]);
  useEffect(() => refreshWhenBack(window, db.learner.refresh), [db]);
  const { history } = useRouter();
  useEffect(() => startOnWayToLearn(history, db.learner), [history, db]);
  useEffect(
    () => watchPresses(window, { sounds: clickSounds, setting: clickSoundsSetting }),
    [clickSounds, clickSoundsSetting],
  );
  /** No question stands in the way of paying. It comes on the next page. */
  const isPaying = useChildMatches({
    select: (matches) =>
      matches.some(({ routeId }) => routeId === "/plans" || routeId === "/settings/pass"),
  });
  const isWhole = useChildMatches({
    select: (matches) =>
      matches.some(
        ({ routeId }) =>
          routeId === "/sounds" ||
          routeId === "/hello" ||
          routeId === "/polite-word" ||
          routeId === "/new_/talk" ||
          routeId === "/new_/start" ||
          isInPlaces(routeId),
      ),
  });
  return (
    <AppFrame
      isWhole={isWhole}
      rail={useIsFromPlaces() ? <PlacesRail /> : undefined}
      foot={<RailAccount connection={db} billingApi={billingApi} clock={clock} />}
    >
      <Outlet />
      {ClaimQuestion !== undefined && isHydrated && !isPaying && progressSync !== undefined && (
        <ClaimQuestion
          sessionStore={billingApi.session}
          look={progressSync.lookOnce}
          loadAnew={progressSync.loadAnew}
          meaningOf={progressSync.unclaimed.meaningOf}
        />
      )}
      {EndedSession !== undefined && isHydrated && !isPaying && progressSync !== undefined && (
        <EndedSession
          left={progressSync.left}
          connection={db}
          billingApi={billingApi}
          clock={clock}
        />
      )}
    </AppFrame>
  );
}

interface ClaimQuestionWhenSignedInProps extends ClaimQuestionProps {
  readonly sessionStore: SessionStore;
}

/**
 * Looks once after each sign-in. When the code of a question does not come, the page stays as it is, and the next start
 * asks.
 */
function ClaimQuestionWhenSignedIn({ sessionStore, ...props }: ClaimQuestionWhenSignedInProps) {
  const session = useLearnerSession(sessionStore);
  return (
    session !== null && (
      <ErrorFallback key={session.token} fallback={null}>
        <Suspense fallback={null}>
          <PhraseQuestion {...props} />
        </Suspense>
      </ErrorFallback>
    )
  );
}

const PhraseQuestion = lazy(async () => ({
  default: (await import("../features/account/claim-question.tsx")).ClaimQuestion,
}));

/** Loads the question when a session has ended. It stays until the next load, so that a sign-in in it can finish. */
function EndedSessionWhenLeft(props: EndedSessionProps) {
  const session = useLearnerSession(props.billingApi.session);
  const [hasEnded, setHasEnded] = useState(false);
  if (!hasEnded && session === null && props.left.isToAsk()) setHasEnded(true);
  return (
    hasEnded && (
      <ErrorFallback fallback={null}>
        <Suspense fallback={null}>
          <EndedSessionQuestion {...props} />
        </Suspense>
      </ErrorFallback>
    )
  );
}

const EndedSessionQuestion = lazy(async () => ({
  default: (await import("../features/account/ended-session.tsx")).EndedSession,
}));

/** While the switch is off, the build leaves its code out. */
const EndedSession = hasExchange ? EndedSessionWhenLeft : undefined;
const ClaimQuestion = hasExchange ? ClaimQuestionWhenSignedIn : undefined;
