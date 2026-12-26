import { createContentCatalog, parseStudioPack, type StudioPack } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import frozenSet from "../../../src/content/fixtures/size-weight-age-speed.json";
import {
  movingPictures,
  type MovingPictures,
} from "../src/features/words/moving/moving-pictures.ts";
import { sizeWeightAgeSpeed } from "../src/features/words/moving/size-weight-age-speed.tsx";
import { browserMotion, type RideMotion } from "../src/ride/ride-motion.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { boxOf, expectNoOverlap, framesPassed } from "./screen-checks.ts";
import { catalogOf, wordSetPacks } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const setId = "size-weight-age-speed";
/** The set as the checked library had it on 26 December 2026, because the room for a picture depends on the words. */
const content = catalogOf([
  ...wordSetPacks,
  endingOn(parseStudioPack(frozenSet), "see-you-at-seven"),
]);
/** Counts the pauses of the pictures: 100 ms with each frame, and never past `until`. */
const clock = { now: 0, until: Infinity };
const steppedMotion: RideMotion = {
  reduced: browserMotion.reduced,
  nextFrame: (draw) =>
    browserMotion.nextFrame(() => {
      clock.now = Math.min(clock.now + 100, clock.until);
      draw(clock.now);
    }),
};
const pictures: MovingPictures = {
  load: (id) =>
    Promise.resolve(id === setId ? { ...sizeWeightAgeSpeed, motion: steppedMotion } : undefined),
};
const moving = content.wordSets
  .filter(({ id }) => id === setId)
  .flatMap(({ words }) => words.filter(({ id }) => Object.hasOwn(sizeWeightAgeSpeed.drawings, id)));

useAppPage("moving-words-test", [390, 844]);

beforeEach(async () => {
  Object.assign(clock, { now: 0, until: Infinity });
  await resetZoom();
});
afterEach(() => setMotion("reduce"));

test("a set has a picture for each of its words or for none, and the page is empty before a tap", async () => {
  const { wordSets } = createContentCatalog("internal", committedLibrary);
  const sets = await Promise.all(
    wordSets.map(async ({ id, words }) => ({
      words: words.map((each) => each.id),
      drawn: Object.keys((await movingPictures.load(id))?.drawings ?? {}),
    })),
  );
  const withPictures = sets.filter(({ drawn }) => drawn.length > 0);
  expect(withPictures).toHaveLength(1);
  for (const { words, drawn } of withPictures) {
    expect(drawn.toSorted()).toEqual(words.toSorted());
  }
  await open();
  expect(shown()).toHaveLength(0);
});

test("a tap on every word, one right after the other, leaves only the last picture", async () => {
  const app = await open();
  for (const { meaning } of moving) await word(meaning).click();
  expect(shown()).toHaveLength(0);
  await say(app, moving.at(-1)?.meaning ?? "");
  await expect.poll(step).toBe("1");
  expect(shown()).toHaveLength(1);
  expect(rowOf(moving.at(-1)?.meaning ?? "").querySelector(picture)).not.toBeNull();
});

test("a word without a picture shows none", async () => {
  const app = await open({ movingPictures: { load: () => Promise.resolve(undefined) } });
  await word("big").click();
  await say(app, "big");
  expect(shown()).toHaveLength(0);
});

test("pictures that do not load leave the words as they are", async () => {
  const app = await open({
    movingPictures: { load: () => Promise.reject(new Error("no connection")) },
  });
  await word("big").click();
  await say(app, "big");
  expect(app.audio.started).toHaveLength(1);
  expect(shown()).toHaveLength(0);
});

test("the first voice has no picture, and the second one moves it, a step further at each tap", async () => {
  await setMotion("no-preference");
  const app = await open();
  for (const wanted of ["1", "2"]) {
    const clips = app.audio.started.length;
    await word("big").click();
    app.audio.setClipTime({ position: 0.4, length: 0.8 });
    await framesPassed();
    expect(shown()).toHaveLength(0);
    await say(app, "big");
    await expect.poll(() => app.audio.started.length).toBe(clips + 2);
    expect(next()).toBe(wanted);
    expect(step()).toBe(wanted === "1" ? "0" : "1");
    app.audio.setClipTime({ position: 0.02, length: 0.8 });
    await expect.poll(step).toBe(wanted);
    expect(next()).toBeNull();
    await say(app, "big");
    expect(step()).toBe(wanted);
  }
  expect(new Set(app.audio.started).size).toBe(1);
});

test("a known word sounds once, and its picture moves after the voice, a step at each tap", async () => {
  const app = await open();
  for (const _ of [1, 2]) await seeStep(app, "big");
  for (const wanted of ["1", "2", "1"]) {
    const clips = app.audio.started.length;
    await word("big").click();
    await framesPassed();
    expect(shown()).toHaveLength(0);
    await say(app, "big");
    await expect.poll(step).toBe(wanted);
    await pausesPassed();
    expect(step()).toBe(wanted);
    expect(app.audio.started).toHaveLength(clips + 1);
  }
});

test("a word that comes back without a sound still shows its picture", async () => {
  const app = await open();
  await seeStep(app, "big");
  expect(step()).toBe("1");
});

test("a tap on another word before the word comes back plays only the other word", async () => {
  const { audio } = await open();
  clock.until = clock.now + 500;
  await word("big").click();
  await say({ audio }, "big");
  await expect.poll(step).toBe("1");
  await word("fast").click();
  clock.until = Infinity;
  await pausesPassed();
  expect(audio.started).toHaveLength(2);
});

test.each(["a click beside the words", "a key"])(
  "%s stops the word that comes back",
  async (press) => {
    const { audio } = await open();
    await word("big").click();
    await say({ audio }, "big");
    await expect.poll(() => audio.started.length).toBe(2);
    if (press === "a key") await userEvent.keyboard("{Shift}");
    else await page.getByRole("heading", { level: 1 }).click();
    await expect.element(word("big")).not.toHaveAttribute("aria-current");
    await pausesPassed();
    expect(audio.started).toHaveLength(2);
    expect(step()).toBe("1");
  },
);

test("a tap on the word while it comes back plays it for the second picture", async () => {
  const { audio } = await open();
  await word("big").click();
  await say({ audio }, "big");
  await expect.poll(() => audio.started.length).toBe(2);
  await word("big").click();
  expect(audio.started).toHaveLength(3);
  await say({ audio }, "big");
  await expect.poll(step).toBe("2");
});

test("Play all does not wait for the word that comes back", async () => {
  const { audio } = await open();
  await word("fast").click();
  await say({ audio }, "fast");
  await expect.poll(() => audio.started.length).toBe(2);
  await page.getByRole("button", { name: "Play all", exact: true }).click();
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  expect(shown()).toHaveLength(0);
});

test("a word that is stopped before its end shows no picture", async () => {
  const app = await open();
  await word("big").click();
  app.audio.setClipTime({ position: 0.05, length: 0.8 });
  await framesPassed();
  await word("big").click();
  await expect.element(word("big")).not.toHaveAttribute("aria-current");
  await framesPassed();
  expect(shown()).toHaveLength(0);
});

test("the device remembers the words whose two steps were seen", async () => {
  const local = new Map<string, string>();
  const app = await open({ local });
  for (const meaning of ["big", "fast"]) {
    for (const _ of [1, 2]) await seeStep(app, meaning);
  }
  await expect.poll(() => [...local.values()]).toContain("word-big word-fast");
});

test("only the word that played last has a picture", async () => {
  const app = await open();
  for (const meaning of ["big", "fast"]) {
    await word(meaning).click();
    await say(app, meaning);
    await expect.poll(() => rowOf(meaning).querySelector(picture)).not.toBeNull();
    expect(shown()).toHaveLength(1);
  }
});

test("with reduced motion the picture is there at once as it is in the end, and nothing moves", async () => {
  const app = await open();
  for (const wanted of ["1", "2"]) {
    const clips = app.audio.started.length;
    await word("fast").click();
    await say(app, "fast");
    await expect.poll(step).toBe(wanted);
    expect(next()).toBeNull();
    expect(movements()).toEqual([]);
    await expect.poll(() => app.audio.started.length).toBe(clips + 2);
    await say(app, "fast");
    expect(step()).toBe(wanted);
    expect(movements()).toEqual([]);
  }
});

test("without that wish the picture stands until the voice comes, moves, and stands still in the end", async () => {
  await setMotion("no-preference");
  const app = await open();
  await word("fast").click();
  await say(app, "fast");
  await expect.poll(() => app.audio.started.length).toBe(2);
  expect(movements()).toEqual([]);
  app.audio.setClipTime({ position: 0.02, length: 0.8 });
  await expect.poll(movements).not.toEqual([]);
  await expect.poll(movements, { timeout: 3000 }).toEqual([]);
});

test("Play all shows no pictures", async () => {
  const app = await open();
  await page.getByRole("button", { name: "Play all", exact: true }).click();
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  app.audio.setClipTime({ position: 0.8, length: 0.8 });
  await framesPassed();
  expect(shown()).toHaveLength(0);
});

test.each([
  [360, 844],
  [390, 844],
  [1280, 800],
])("at %s px no picture covers a word", async (width, height) => {
  await page.viewport(width, height);
  const app = await open();
  for (const { meaning } of moving) {
    await word(meaning).click();
    await say(app, meaning);
    await expect.poll(() => shown().length).toBe(1);
    const row = rowOf(meaning);
    const [english, thai] = row.querySelectorAll(".word-lanes > div");
    const drawn = row.querySelector(picture);
    if (english === undefined || thai === undefined || drawn === null) {
      throw new Error("a row without its parts");
    }
    expect(drawn.getBoundingClientRect().width).toBeGreaterThan(110);
    expect(drawn.getBoundingClientRect().height).toBeGreaterThan(70);
    expectNoOverlap([english, thai, drawn]);
    const [box, ground] = [boxOf(drawn), boxOf(row)];
    expect(box.right).toBeLessThanOrEqual(ground.right);
    expect(box.top).toBeGreaterThanOrEqual(ground.top);
    expect(box.bottom).toBeLessThanOrEqual(ground.bottom);
  }
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
});

test("the row keeps its height and its words their place when a picture comes", async () => {
  const app = await open();
  const before = places();
  await word("big").click();
  await say(app, "big");
  await expect.poll(() => shown().length).toBe(1);
  expect(places()).toEqual(before);
});

test("with text twice as large there is no room, so no picture shows", async () => {
  await page.viewport(360, 740);
  await zoomText(2);
  const app = await open();
  await word("big").click();
  await say(app, "big");
  await expect.poll(() => shown().length).toBe(1);
  expect(shown()[0]?.checkVisibility()).toBe(false);
});

/** The phrase that the set ends on in the library is not in the small one. */
function endingOn(pack: StudioPack, endsOn: string): StudioPack {
  return pack.wordSet === undefined ? pack : { ...pack, wordSet: { ...pack.wordSet, endsOn } };
}

const picture = '[data-slot="moving-picture"]';

async function open(setup: AppSetup = {}): Promise<MountedApp> {
  const app = await mountApp(`/phrases/words/${setId}`, {
    content,
    movingPictures: pictures,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
    ...setup,
  });
  await expect.element(word("big")).toBeVisible();
  await framesPassed();
  return app;
}

/** The voice comes to the end of the word. */
async function say({ audio }: Pick<MountedApp, "audio">, meaning: string): Promise<void> {
  audio.finish();
  await expect.element(word(meaning)).not.toHaveAttribute("aria-current");
}

/** One tap from the first voice to the end of the second. */
async function seeStep(app: MountedApp, meaning: string): Promise<void> {
  const clips = app.audio.started.length;
  await word(meaning).click();
  await say(app, meaning);
  await expect.poll(() => app.audio.started.length).toBe(clips + 2);
  await say(app, meaning);
}

/** Longer than all pauses of a picture together. */
async function pausesPassed(): Promise<void> {
  for (const _ of Array.from({ length: 10 })) await framesPassed();
}

function word(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^${RegExp.escape(meaning)},`) });
}

function rowOf(meaning: string): Element {
  const row = word(meaning).element().closest('[data-slot="word-row"]');
  if (row === null) throw new Error(`no row for ${meaning}`);
  return row;
}

function shown(): readonly Element[] {
  return [...document.querySelectorAll(picture)];
}

function step(): string | null | undefined {
  return document.querySelector(picture)?.getAttribute("data-step");
}

function next(): string | null | undefined {
  return document.querySelector(picture)?.getAttribute("data-next");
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
