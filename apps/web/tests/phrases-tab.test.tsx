import { createContentCatalog, libraryFrom, type StudioPack } from "@streetthai/content";
import { useParams } from "@tanstack/react-router";
import { useState } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { LearnerShell } from "../src/components/app-shell.tsx";
import { loadFreeCards } from "../src/features/phrases/phrase-cards.ts";
import type { ListAccess } from "../src/features/phrases/phrase-list.tsx";
import { PhrasesTab } from "../src/features/phrases/phrases-tab.tsx";
import { createFocusReturn } from "../src/lib/focus-return.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenPacks } from "./frozen-pack.ts";
import { renderOnServer } from "./router-harness.tsx";
import { boxOf } from "./screen-checks.ts";

const guest: ListAccess = { hasPaidAccess: false, passEndedAt: null };
const paid: ListAccess = { hasPaidAccess: true, passEndedAt: null };
const ended: ListAccess = { hasPaidAccess: false, passEndedAt: new Date("2026-12-20") };

useRidePage();

test("a Learner with the Pass gets every phrase with its strokes, in one step", async () => {
  const { packs } = await mountTab(paid);
  await expect.poll(countRows).toEqual([15, 0, 0]);
  packs.arrive();
  await expect.poll(countRows).toEqual([49, 0, 0]);
});

test("the Pass opens the locked phrases on the screen that is already there", async () => {
  const { packs, setAccess } = await mountTab(guest);
  await expect.poll(countRows).toEqual([15, 0, 34]);
  expect(packs.asked).toEqual([]);
  setAccess(paid);
  packs.arrive();
  await expect.poll(countRows).toEqual([49, 0, 0]);
});

test("a Learner whose Pass ended loads no card behind a lock", async () => {
  const { packs } = await mountTab(ended);
  await expect.poll(countRows).toEqual([15, 0, 34]);
  expect(packs.asked).toEqual([]);
});

test("a pack that does not load leaves rows that open the phrase, as tall as a card with one row of strokes", async () => {
  const { packs } = await mountTab(paid);
  packs.fail();
  await expect.poll(countRows).toEqual([15, 34, 0]);
  const [plain, card] = ["plain-row", "phrase-row"].map((slot) =>
    Math.min(...rows(slot).map((row) => boxOf(row).height)),
  );
  expect(plain).toBeCloseTo(card ?? 0, 0);
  await page.getByRole("link", { name: "Open: Do you take cards?" }).click();
  await expect.element(page.getByText("opened pay-by-card")).toBeVisible();
});

test("a load that failed runs again when the Learner gets access again", async () => {
  const { packs, setAccess } = await mountTab(paid);
  packs.fail();
  await expect.poll(countRows).toEqual([15, 34, 0]);
  setAccess(ended);
  await expect.poll(countRows).toEqual([15, 0, 34]);
  packs.reconnect();
  setAccess(paid);
  packs.arrive();
  await expect.poll(countRows).toEqual([49, 0, 0]);
});

test("after 5 seconds the rows stand without strokes, and get them when the packs arrive", async () => {
  const { packs, passTime } = await mountTab(paid);
  await expect.poll(countRows).toEqual([15, 0, 0]);
  passTime();
  await expect.poll(countRows).toEqual([15, 34, 0]);
  packs.arrive();
  await expect.poll(countRows).toEqual([49, 0, 0]);
});

test("a Learner who comes back to the tab finds it whole at once", async () => {
  const { packs, show } = await mountTab(paid);
  packs.arrive();
  await expect.poll(countRows).toEqual([49, 0, 0]);
  show(false);
  await expect.element(page.getByText("elsewhere")).toBeVisible();
  const counts: number[] = [];
  const observer = new MutationObserver(() => counts.push(rows("phrase-row").length));
  observer.observe(document.body, { childList: true, subtree: true });
  show(true);
  await expect.poll(countRows).toEqual([49, 0, 0]);
  observer.disconnect();
  expect(new Set(counts)).toEqual(new Set([49]));
});

test("the HTML of the page draws no Pass card, even one the server has loaded", async () => {
  const content = createContentCatalog("internal", libraryFrom(frozenPacks));
  await Promise.all(content.topics.map(({ id }) => content.loadTopic(id)));
  const free = await loadFreeCards(content);
  const html = await renderOnServer({
    path: "/phrases",
    component: () => (
      <PhrasesTab
        content={content}
        free={free}
        clock={{ sleep: () => new Promise(() => {}) }}
        audio={new FakeAudioPlayer()}
        access={paid}
        focusReturn={createFocusReturn()}
      />
    ),
  });
  expect(html.match(/data-slot="phrase-row"/g)).toHaveLength(15);
});

/** How many rows stand with strokes, without strokes, and behind a lock. */
function countRows(): readonly number[] {
  return ["phrase-row", "plain-row", "locked-row"].map((slot) => rows(slot).length);
}

function rows(slot: string): readonly HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)];
}

async function mountTab(first: ListAccess) {
  const packs = slowPacks();
  const wait = Promise.withResolvers<void>();
  const content = createContentCatalog("internal", {
    index: libraryFrom(frozenPacks).index,
    entries: frozenPacks.map((pack) => ({ id: pack.id, load: () => packs.load(pack) })),
  });
  const freeCards = await loadFreeCards(content);
  const controls: Controls = { setAccess: () => {}, show: () => {} };
  const focusReturn = createFocusReturn();
  const audio = new FakeAudioPlayer();

  function Tab() {
    const [access, setAccess] = useState(first);
    const [isShown, show] = useState(true);
    Object.assign(controls, { setAccess, show });
    if (!isShown) return <p>elsewhere</p>;
    return (
      <PhrasesTab
        content={content}
        free={freeCards}
        clock={{ sleep: () => wait.promise }}
        audio={audio}
        access={access}
        focusReturn={focusReturn}
      />
    );
  }

  mountPaths({
    initialPath: "/phrases",
    layout: LearnerShell,
    routes: [
      { path: "/phrases", component: Tab },
      { path: "/phrases/$id", component: Opened },
      { path: "/plans", component: () => null },
    ],
  });
  return {
    packs,
    passTime: () => wait.resolve(),
    setAccess: (access: ListAccess) => controls.setAccess(access),
    show: (isShown: boolean) => controls.show(isShown),
  };
}

interface Controls {
  setAccess: (access: ListAccess) => void;
  show: (isShown: boolean) => void;
}

/** Free packs load at once. The others wait until the test lets them arrive or fail. */
function slowPacks() {
  let network = Promise.withResolvers<void>();
  const asked: string[] = [];
  network.promise.catch(() => {});
  return {
    asked,
    reconnect: () => {
      network = Promise.withResolvers();
    },
    arrive: () => network.resolve(),
    fail: () => network.reject(new TypeError("offline")),
    async load(pack: StudioPack): Promise<StudioPack> {
      if (pack.topic?.access === "pass") {
        asked.push(pack.id);
        await network.promise;
      }
      return pack;
    },
  };
}

function Opened() {
  return <p>opened {useParams({ strict: false, select: ({ id }) => id })}</p>;
}
