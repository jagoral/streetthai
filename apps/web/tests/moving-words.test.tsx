import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp, page } from "vitest/browser";
import { movingWords } from "../src/features/words/moving/moving-words.ts";
import { mountApp, useAppPage, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { boxOf, expectNoOverlap, framesPassed } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const content = createContentCatalog("internal", committedLibrary);
const setId = "size-weight-age-speed";
const moving = content.wordSets
  .filter(({ id }) => id === setId)
  .flatMap(({ words }) => words.filter(({ id }) => Object.hasOwn(movingWords, id)));

useAppPage("moving-words-test", [390, 844]);

beforeEach(resetZoom);
afterEach(() => setMotion("reduce"));

test("every word with a picture is in the set, and nothing is there before a tap", async () => {
  await open();
  expect(moving).toHaveLength(Object.keys(movingWords).length);
  expect(pictures()).toHaveLength(0);
});

test("the picture waits for the voice, goes one step further at the second tap, and starts again at the third", async () => {
  await setMotion("no-preference");
  const app = await open();
  await word("big").click();
  await expect.poll(step).toBe("0");
  await sound(app);
  await expect.poll(step).toBe("1");
  app.audio.finish();
  await playAgain(app, "big");
  await expect.poll(step).toBe("2");
  app.audio.finish();
  await expect.element(word("big")).not.toHaveAttribute("aria-current");
  await word("big").click();
  await expect.poll(step).toBe("0");
  await sound(app);
  await expect.poll(step).toBe("1");
});

test("only the word that played last has a picture, and a word without one shows none", async () => {
  const app = await open();
  await word("big").click();
  await expect.poll(() => pictures().length).toBe(1);
  await word("long").click();
  await expect.poll(() => rowOf("long").querySelector(picture)).not.toBeNull();
  expect(pictures()).toHaveLength(1);
  await word("new").click();
  await expect.poll(() => pictures().length).toBe(0);
  app.audio.finish();
});

test("with reduced motion the picture shows the meaning at once and nothing moves", async () => {
  const app = await open();
  await word("long").click();
  await expect.poll(catLength).toBeGreaterThan(100);
  const length = catLength();
  await sound(app);
  await expect.poll(step).toBe("1");
  expect(catLength()).toBe(length);
  expect(movements()).toEqual([]);
  app.audio.finish();
  await playAgain(app, "long");
  await expect.poll(step).toBe("2");
  expect(movements()).toEqual([]);
});

test("Play all shows no pictures", async () => {
  const app = await open();
  await page.getByRole("button", { name: "Play all", exact: true }).click();
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  await sound(app);
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  expect(pictures()).toHaveLength(0);
});

test.each([
  [360, 844],
  [390, 844],
  [1280, 800],
])("at %s px no picture covers a word, on both taps", async (width, height) => {
  await page.viewport(width, height);
  const app = await open();
  for (const { meaning } of moving) {
    await word(meaning).click();
    for (const taps of ["1", "2"]) {
      if (taps === "2") await playAgain(app, meaning);
      else await sound(app);
      await expect.poll(step).toBe(taps);
      const row = rowOf(meaning);
      const [english, thai] = row.querySelectorAll(".word-lanes > div");
      const shown = row.querySelector(picture);
      if (english === undefined || thai === undefined || shown === null) {
        throw new Error("a row without its parts");
      }
      expect(shown.getBoundingClientRect().width).toBeGreaterThan(110);
      expect(shown.getBoundingClientRect().height).toBeGreaterThan(70);
      expectNoOverlap([english, thai, shown]);
      const [box, ground] = [boxOf(shown), boxOf(row)];
      expect(box.right).toBeLessThanOrEqual(ground.right);
      expect(box.top).toBeGreaterThanOrEqual(ground.top);
      expect(box.bottom).toBeLessThanOrEqual(ground.bottom);
      app.audio.finish();
      await expect.element(word(meaning)).not.toHaveAttribute("aria-current");
    }
  }
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
});

test("the row keeps its height and its words their place when a picture comes", async () => {
  await open();
  const before = places();
  await word("long").click();
  await expect.poll(() => pictures().length).toBe(1);
  expect(places()).toEqual(before);
});

test("with text twice as large there is no room, so no picture shows", async () => {
  await page.viewport(360, 740);
  await zoomText(2);
  await open();
  await word("big").click();
  await expect.poll(() => pictures().length).toBe(1);
  expect(pictures()[0]?.checkVisibility()).toBe(false);
});

const picture = '[data-slot="moving-word"]';

async function open(): Promise<MountedApp> {
  const app = await mountApp(`/phrases/words/${setId}`, {
    content,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
  });
  await expect.element(word("big")).toBeVisible();
  return app;
}

/** The voice begins, and is in the middle of the word a moment later. */
async function sound({ audio }: MountedApp): Promise<void> {
  audio.setClipTime({ position: 0.2, length: 0.8 });
  await framesPassed();
  audio.setClipTime({ position: 0.3, length: 0.8 });
}

async function playAgain(app: MountedApp, meaning: string): Promise<void> {
  await expect.element(word(meaning)).not.toHaveAttribute("aria-current");
  await word(meaning).click();
  await sound(app);
}

function word(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^${RegExp.escape(meaning)},`) });
}

function rowOf(meaning: string): Element {
  const row = word(meaning).element().closest('[data-slot="word-row"]');
  if (row === null) throw new Error(`no row for ${meaning}`);
  return row;
}

/** How far the front of the cat stands from where it starts. */
function catLength(): number {
  const front = document.querySelector(".long-front");
  return front === null ? 0 : new DOMMatrix(getComputedStyle(front).transform).e;
}

function pictures(): readonly Element[] {
  return [...document.querySelectorAll(picture)];
}

function step(): string | null | undefined {
  return document.querySelector(picture)?.getAttribute("data-step");
}

function places(): readonly number[] {
  return [...document.querySelectorAll('[data-slot="word-row"], .word-lanes > div')].flatMap(
    (element) => {
      const { x, y, height } = element.getBoundingClientRect();
      return [x, y, height];
    },
  );
}

/** What of the picture moves now, apart from fading in. */
function movements(): readonly string[] {
  return (document.querySelector(picture)?.getAnimations({ subtree: true }) ?? []).flatMap((one) =>
    one instanceof CSSTransition && one.transitionProperty === "opacity" ? [] : [one.id || "moves"],
  );
}

async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
