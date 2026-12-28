import { noPlaces } from "../src/features/topics/places.ts";
import { loadFonts, pressButton, type PageSize } from "./screen-checks.ts";
import { resetZoom } from "./zoom-text.ts";
import type { PhraseCard, TopicSummary } from "@streetthai/content";
import { designTokensCss } from "@streetthai/ui";
import { useParams, useSearch } from "@tanstack/react-router";
import { createRoot } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, expect } from "vitest";
import { page } from "vitest/browser";
import { createAccessStore } from "../src/billing/access-store.ts";
import { createPaymentNotes, type PaymentNotes } from "../src/billing/payment-note.ts";
import type { LearnerSession } from "../src/billing/session-store.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { EU_ART_16M_CONSENT_LABEL } from "../src/features/paywall/offer.ts";
import { PaywallScreen } from "../src/features/paywall/paywall-screen.tsx";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import globalCss from "../src/styles.css?inline";
import { phrases } from "./ball-ride-harness.tsx";
import {
  FakeBillingServer,
  FakeClock,
  FakePaddle,
  clearTestDatabases,
  openFirst,
  openTestConnection,
} from "./billing-harness.ts";
import { contentShown } from "./content-shown.ts";
import { clickSoundsSetting } from "./fake-click-sounds.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { mapStorage } from "./map-storage.ts";
import { mountRoutes, type MountedRoutes } from "./router-harness.tsx";

export const buyWords = "Try free for 7 days";
/** The button of an account that had its free days. */
export const againWords = "Get the Thailand Pass - $9.99 a month";
/** The button under the tick. */
export const goOn = page.getByRole("button", { name: "Go on to the card" });
export const consent = page.getByRole("checkbox", {
  name: new RegExp(`^${EU_ART_16M_CONSENT_LABEL}`),
});
export const alert = page.getByRole("alert");
/** The popup with the agreement, and then with Paddle's form. */
export const checkout = page.getByRole("dialog", { name: "Start your free trial" });
export const paysByCard = { type: "checkout.payment_started", inOwnWindow: false } as const;

const counts = {
  passAbilities: [
    { topicId: "getting-around", text: "Ask the way, guide a taxi driver and rent a scooter" },
    {
      topicId: "home",
      text: "Talk to a delivery rider, say what is broken and ask about the rent",
    },
    { topicId: "plans", text: "Invite friends, agree on a time and a place, and book a table" },
  ],
  pass: { phrases: 34, wordSets: 20, buildUps: 5 },
  passAnswered: 34,
  free: { phrases: 15, wordSets: 7, buildUps: 3 },
  dishes: 6,
  hasPrices: true,
  hasAnswers: true,
  hasSoundIntro: true,
  hasFirstConversation: true,
};
const unmounts: (() => Promise<void>)[] = [];
let dbName = "";

/** Loads the styles and gives each test an empty database. Call it once per file, with its own name. */
export function usePaywallPage(name: string, size: PageSize = [360, 780]): void {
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

  afterEach(async () => {
    for (const unmount of unmounts.splice(0)) await unmount();
    await resetZoom();
    document.documentElement.classList.remove("dark");
    await clearTestDatabases(name);
  });
}

/** Who opens the Paywall, from where, and what the server answers. */
export interface PaywallSetup {
  phrase?: PhraseCard | undefined;
  /** The id of the locked Topic that leads there. */
  topic?: string | undefined;
  signedInAs?: LearnerSession | null;
  connection?: DbConnection;
  /** What this device remembers of an earlier payment. */
  payments?: PaymentNotes;
  serve?: (server: FakeBillingServer) => void;
  /** The server answers about access only after this, and the clock stands still until then. */
  holdsAnswer?: Promise<void>;
}

export interface MountedPaywall {
  server: FakeBillingServer;
  paddle: FakePaddle;
  clock: FakeClock;
  /** Where the screen asked to go, in order. */
  calls: string[];
  /** Leaves the Paywall without its Close button, as the browser's Back does. */
  leave: () => void;
}

export async function mountPaywall(setup: PaywallSetup = {}): Promise<MountedPaywall> {
  const { screen, unmounted, ...mounted } = await preparePaywall(setup);
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  root.render(screen(setup.phrase));
  const leave = () => {
    root.unmount();
    container.remove();
  };
  unmounted(leave);
  await contentShown(container);
  await expect.poll(() => document.querySelector("main h1")).not.toBeNull();
  return { ...mounted, leave };
}

export interface MountedDesktopPaywall extends Omit<MountedPaywall, "leave"> {
  router: MountedRoutes["router"];
}

/** The Paywall in a 1280x800 window, at its own address, so that its list can lead to other pages. */
export async function mountDesktopPaywall(
  setup: PaywallSetup = {},
  { width, height } = { width: 1280, height: 800 },
): Promise<MountedDesktopPaywall> {
  await page.viewport(width, height);
  const { screen, unmounted, ...mounted } = await preparePaywall(setup);
  const { router, unmount } = mountRoutes({
    initialPath: addressOf(setup),
    routes: [
      {
        path: "/plans",
        component: function Plans() {
          const id: unknown = Reflect.get(useSearch({ strict: false }), "phrase");
          return screen(phrases.find((card) => card.id === id));
        },
      },
      { path: "/topics/$id", component: OpenedTopic },
      { path: "/settings/$page", component: () => <p>a Settings page</p> },
    ],
  });
  unmounted(unmount);
  await expect.poll(() => document.querySelector("main h1, main h2")).not.toBeNull();
  return { ...mounted, router };
}

interface PreparedPaywall extends Omit<MountedPaywall, "leave"> {
  screen: (phrase: PhraseCard | undefined) => React.ReactNode;
  /** Runs `unmount` and closes the database after the test. */
  unmounted: (unmount: () => void) => void;
}

async function preparePaywall({
  signedInAs = null,
  connection = openTestConnection(dbName),
  payments = memoryNotes(),
  serve,
  holdsAnswer,
  topic,
}: PaywallSetup): Promise<PreparedPaywall> {
  await openFirst(connection);
  const server = new FakeBillingServer(signedInAs);
  serve?.(server);
  if (holdsAnswer !== undefined) {
    const { answer } = server;
    server.answer = () => holdsAnswer.then(answer);
  }
  const paddle = new FakePaddle();
  const clock = new FakeClock();
  if (holdsAnswer !== undefined) clock.hold();
  const calls: string[] = [];
  const accessStore = createAccessStore({ connection, billingApi: server.api, clock });
  const memory = createStageMemory();
  return {
    server,
    paddle,
    clock,
    calls,
    screen: (phrase) => (
      <PaywallScreen
        key={phrase?.id}
        connection={connection}
        billingApi={server.api}
        paddle={paddle}
        payments={payments}
        clock={clock}
        counts={counts}
        phrase={phrase}
        topics={frozenCatalog.topics}
        sets={[]}
        places={noPlaces}
        hasPrices={false}
        hasAnswers={false}
        topic={frozenCatalog.topics.find(({ id }) => id === topic) ?? topicWith(phrase?.id)}
        accessStore={accessStore}
        memory={memory}
        clickSoundsSetting={clickSoundsSetting()}
        onClose={() => calls.push("close")}
        onOpenLead={() => calls.push(phrase === undefined ? "topic" : "phrase")}
        onSeePass={() => calls.push("pass")}
      />
    ),
    unmounted: (unmount) =>
      unmounts.push(async () => {
        unmount();
        const { db } = await connection.open();
        await db.close();
      }),
  };
}

/** Ticks the box and goes on to Paddle's form, from the popup that the buy button opened. */
export async function agree(): Promise<void> {
  await consent.click();
  await goOn.click();
}

/**
 * From the offer to the card without the wait of real clicks, for the tests that begin at the card. The real ones
 * are in `buyButton.click()` and `agree()`.
 */
export async function pressToCard({ paddle }: Pick<MountedPaywall, "paddle">): Promise<void> {
  await pressButton(page.getByRole("button", { name: buyWords }));
  await pressAgree(paddle);
}

/** The tick and the button after it, without the wait of real clicks. */
export async function pressAgree(paddle: MountedPaywall["paddle"]): Promise<void> {
  const before = paddle.opened.length;
  await pressButton(consent);
  await pressButton(goOn);
  await expect.poll(() => paddle.opened.length, { interval: 4 }).toBe(before + 1);
}

/** The notes of a device that has none yet. */
export function memoryNotes(): PaymentNotes {
  const storage = mapStorage(new Map());
  return createPaymentNotes(() => storage);
}

function addressOf({ phrase, topic }: PaywallSetup): string {
  if (phrase !== undefined) return `/plans?phrase=${phrase.id}`;
  return topic === undefined ? "/plans" : `/plans?topic=${topic}`;
}

function topicWith(phraseId: string | undefined): TopicSummary | undefined {
  return frozenCatalog.topics.find(({ scenes }) =>
    scenes.some(({ phrases: inScene }) => inScene.some(({ id }) => id === phraseId)),
  );
}

function OpenedTopic() {
  const { id } = useParams({ strict: false });
  return <p>{`the Topic ${id}`}</p>;
}
