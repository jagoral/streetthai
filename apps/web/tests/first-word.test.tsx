import { designTokensCss } from "@streetthai/ui";
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  useHydrated,
} from "@tanstack/react-router";
import { use, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeAll, expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import {
  createLearnerVoiceStore,
  politeWordKey,
  startedKey,
} from "../src/db/learner-voice-store.ts";
import type { DbConnection } from "../src/db/use-street-thai-db.ts";
import { createFoodMemory } from "../src/features/food/food-memory.ts";
import { DishScreen } from "../src/features/food/dish-screen.tsx";
import { useLearnerVoiceChoice } from "../src/features/learner/use-learner-voice.ts";
import globalCss from "../src/styles.css?inline";
import { mapStorage } from "./map-storage.ts";
import { packDish } from "./dish-content.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { PhraseCardPage } from "./phrase-card-page.tsx";
import { seedPhrases } from "./phrase-content.ts";

beforeAll(() => {
  const style = document.createElement("style");
  style.textContent = `${designTokensCss}${globalCss}`;
  document.head.append(style);
});

test.for(["phrase", "dish"] as const)(
  "somebody who says kâ never sees kráp on a %s page, also when the page is ready later than the app",
  async (name) => {
    const { container, html } = await serverPage(name);
    expect(container.textContent).toContain("kráp");
    expect(wordsSaid(container)).not.toContain("kráp");

    const gate = Promise.withResolvers<void>();
    const seen: string[] = [];
    const observer = new MutationObserver(() => seen.push(wordsSaid(container)));
    observer.observe(document.documentElement, {
      attributes: true,
      characterData: true,
      childList: true,
      subtree: true,
    });
    const root = hydrateRoot(container, await screen(name, learnerWhoSaysKa(), gate.promise));
    onTestFinished(() => {
      observer.disconnect();
      root.unmount();
    });
    await expect.poll(() => html.dataset["hydrated"]).toBe("true");
    expect(wordsSaid(container)).not.toContain("kráp");
    expect(wordsSaid(container)).not.toContain("kâ");

    gate.resolve();
    await expect.element(page.getByText(/^kâ/).first()).toBeVisible();
    await expect.poll(loadingLine).toBe("none");
    expect(seen.filter((text) => text.includes("kráp"))).toEqual([]);
    await expect.poll(() => html.dataset["polite"]).toBeUndefined();
  },
);

test("the page says that it is still loading only for somebody who waits for their word", async () => {
  const { html } = await serverPage("phrase");
  expect(loadingLine()).toContain("This page is still loading.");
  html.dataset["hydrated"] = "true";
  expect(loadingLine()).toContain("This page is still loading.");
  delete html.dataset["polite"];
  expect(loadingLine()).toBe("none");
});

type ScreenName = "phrase" | "dish";

/** The HTML of a page as the server sends it, on the device of somebody who says kâ. */
async function serverPage(name: ScreenName) {
  const html = document.documentElement;
  html.dataset["polite"] = "ka";
  html.dataset["hydrated"] = "false";
  const container = document.createElement("div");
  container.innerHTML = renderToString(await screen(name, learnerWhoSaysKa()));
  document.body.append(container);
  onTestFinished(() => {
    container.remove();
    delete html.dataset["polite"];
    delete html.dataset["hydrated"];
  });
  return { container, html };
}

/** The app around one page, which waits for `gate` as a page does whose code comes late. */
async function screen(name: ScreenName, connection: DbConnection, gate?: Promise<void>) {
  const Page = name === "phrase" ? PhraseOf : DishOf;
  const rootRoute = createRootRoute({
    component: () => (
      <Root>
        <Outlet />
      </Root>
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "/",
        component: () => {
          if (gate !== undefined) use(gate);
          return <Page connection={connection} />;
        },
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  return <RouterProvider router={router} />;
}

interface RootProps {
  children: ReactNode;
}

function Root({ children }: RootProps) {
  const hydrated = useHydrated();
  if (hydrated) document.documentElement.dataset["hydrated"] = "true";
  return children;
}

interface PageProps {
  connection: DbConnection;
}

function PhraseOf({ connection }: PageProps) {
  const { voice, choose } = useLearnerVoiceChoice(connection);
  return (
    <PhraseCardPage
      card={phrase}
      audio={audio}
      slower={slower}
      learnerVoice={voice}
      onLearnerVoiceChange={choose}
    />
  );
}

const food = createFoodMemory(() => mapStorage());

function DishOf({ connection }: PageProps) {
  const { voice } = useLearnerVoiceChoice(connection);
  return (
    <DishScreen
      food={food}
      dish={packDish("pad-thai")}
      audio={audio}
      slower={slower}
      voice={voice}
    />
  );
}

const audio = new FakeAudioPlayer();
const slower = createSlowerStore();
const phrase = firstPhrase();

function firstPhrase() {
  const [first] = seedPhrases();
  if (first === undefined) throw new Error("the seed has no phrase cards");
  return first;
}

const loadingLine = () => getComputedStyle(document.body, "::after").content;
const open = () => new Promise<never>(() => {});

/** A device whose marks say kâ and whose database never opens. */
function learnerWhoSaysKa(): DbConnection {
  const marks = new Map([
    [politeWordKey, "ka"],
    [startedKey, "1"],
  ]);
  const learner = createLearnerVoiceStore({
    open,
    openStorage: () => ({ getItem: (key) => marks.get(key) ?? null, setItem: () => {} }),
    sleep: () => new Promise(() => {}),
  });
  return { open, current: () => undefined, learner };
}

/** The line and the chosen polite word that are in sight. The switch itself also names the other word. */
function wordsSaid(container: HTMLElement): string {
  const said = '[data-slot="tone-syllables"], [data-slot="lesson-line"], [aria-pressed="true"]';
  return [...container.querySelectorAll<HTMLElement>(said)].map((part) => part.innerText).join(" ");
}
