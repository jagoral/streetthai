import { createContentCatalog, parseStudioPack, type StudioPack } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import frozenActions from "../../../src/content/fixtures/everyday-actions.json";
import frozenSet from "../../../src/content/fixtures/size-weight-age-speed.json";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { everydayActions } from "../src/features/words/moving/everyday-actions.tsx";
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
const actionsId = "everyday-actions";
/** The sets as the checked library had them on 26 and 27 December 2026. */
const content = catalogOf([
  ...wordSetPacks,
  endingOn(parseStudioPack(frozenSet), "see-you-at-seven"),
  endingOn(parseStudioPack(frozenActions), "see-you-at-seven"),
]);
const { wordSets: wholeSets } = await content.loadLists();
const drawnSets = new Map([
  [setId, sizeWeightAgeSpeed],
  [actionsId, everydayActions],
]);
/** Counts the wait for the voice: 100 ms with each frame, and never past `until`. */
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
  has: (id) => drawnSets.has(id),
  load: (id) => {
    const set = drawnSets.get(id);
    return Promise.resolve(set && { ...set, motion: steppedMotion });
  },
};

useAppPage("moving-words-test", [390, 844]);

beforeEach(async () => {
  Object.assign(clock, { now: 0, until: Infinity });
  await resetZoom();
});
afterEach(() => setMotion("reduce"));

test("a set has a picture for each of its words or for none, and no row is open before a tap", async () => {
  const { wordSets } = await createContentCatalog("internal", committedLibrary).loadLists();
  const sets = await Promise.all(
    wordSets.map(async ({ id, words }) => ({
      words: words.map((each) => each.id),
      drawn: Object.keys((await movingPictures.load(id))?.drawings ?? {}),
      isKnown: movingPictures.has(id),
    })),
  );
  const withPictures = sets.filter(({ isKnown }) => isKnown);
  expect(withPictures).toHaveLength(drawnSets.size);
  expect(sets.filter(({ drawn }) => drawn.length > 0)).toEqual(withPictures);
  for (const { words, drawn } of withPictures) {
    expect(drawn.toSorted()).toEqual(words.toSorted());
  }
  await open();
  expect(shown()).toHaveLength(0);
});

test("a tap on every word, one right after the other, leaves only the last one open, and only it sounds", async () => {
  const app = await open();
  const words = wordsIn(setId);
  clock.until = 0;
  for (const { meaning } of words) await word(meaning).click();
  expect(app.audio.started).toHaveLength(0);
  clock.until = Infinity;
  await expect.poll(() => app.audio.started.length).toBe(1);
  expect(shown()).toHaveLength(1);
  const last = words.at(-1)?.meaning ?? "";
  expect(rowOf(last).querySelector(picture)).not.toBeNull();
  await say(app, last);
  expect(step()).toBe("1");
});

test("a word without a picture plays in its row", async () => {
  const app = await open({
    movingPictures: { has: () => false, load: () => Promise.resolve(undefined) },
  });
  await word("big").click();
  await say(app, "big");
  expect(app.audio.started).toHaveLength(1);
  expect(shown()).toHaveLength(0);
});

test("pictures that do not load leave the words as they are", async () => {
  const app = await open({
    movingPictures: { has: () => true, load: () => Promise.reject(new Error("no connection")) },
  });
  await word("big").click();
  await say(app, "big");
  expect(app.audio.started).toHaveLength(1);
  expect(shown()).toHaveLength(0);
});

test("the row opens at the tap, and the voice moves the picture, a step further at each tap", async () => {
  await setMotion("no-preference");
  const app = await open();
  for (const wanted of ["1", "2", "1", "2"]) {
    const clips = app.audio.started.length;
    await word("big").click();
    expect(next()).toBe(wanted);
    expect(step()).toBe(wanted === "1" ? "0" : "1");
    await expect.poll(() => app.audio.started.length).toBe(clips + 1);
    app.audio.setClipTime({ position: 0.02, length: 0.8 });
    await expect.poll(step).toBe(wanted);
    expect(next()).toBeNull();
    await say(app, "big");
    expect(step()).toBe(wanted);
  }
});

test("the clip of a row that opens runs without sound inside the tap, and once it sounds it sounds once", async () => {
  const app = await open();
  clock.until = 0;
  await word("big").click();
  expect(app.audio.prepared).toHaveLength(1);
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  expect(app.audio.started).toHaveLength(0);
  clock.until = Infinity;
  await hear(app, "big", { taps: 0 });
  await word("big").click();
  expect(app.audio.prepared).toHaveLength(1);
  await say(app, "big");
  await framesPassed();
  expect(app.audio.started).toHaveLength(2);
});

test("a clip that begins with a long silence starts with the tap", async () => {
  const app = await open({}, actionsId);
  await word("come").click();
  expect(app.audio.prepared).toHaveLength(0);
  expect(app.audio.started).toHaveLength(1);
});

test("the voice comes 320 ms after the tap, with the silence of its clip counted", async () => {
  const app = await open();
  clock.until = 0;
  await word("big").click();
  await framesPassed();
  clock.until = 159;
  await framesPassed();
  await framesPassed();
  expect(app.audio.started).toHaveLength(0);
  expect(app.audio.silent).toBe(app.audio.prepared[0]);
  clock.until = 160;
  await expect.poll(() => app.audio.started.length).toBe(1);
});

test("a second tap before the voice keeps the row silent and open, and the next tap shows the same step", async () => {
  await setMotion("no-preference");
  const app = await open();
  clock.until = 0;
  await word("big").click();
  await word("big").click();
  clock.until = Infinity;
  await expect.element(word("big")).not.toHaveAttribute("aria-current");
  await framesPassed();
  await framesPassed();
  expect(app.audio.started).toHaveLength(0);
  expect(app.audio.silent).toBeUndefined();
  expect([step(), next()]).toEqual(["0", "1"]);
  await hear(app, "big");
  expect(step()).toBe("1");
});

test("a word that does not play keeps its row open and says so", async () => {
  const app = await open();
  await word("big").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  app.audio.fail(new ClipPlaybackError("the clip"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  expect(shown()).toHaveLength(1);
});

test("a browser that refuses the voice after the tap leaves the picture ready, and the next tap sounds", async () => {
  await setMotion("no-preference");
  const app = await open();
  await word("big").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  app.audio.fail(new DOMException("The browser paused the clip.", "NotAllowedError"));
  await expect.element(word("big")).not.toHaveAttribute("aria-current");
  expect([step(), next()]).toEqual(["0", "1"]);
  await hear(app, "big");
  expect(app.audio.prepared).toHaveLength(1);
  expect(step()).toBe("1");
});

test("a tap on another word closes the open one", async () => {
  const app = await open();
  for (const meaning of ["big", "fast"]) {
    await hear(app, meaning);
    expect(rowOf(meaning).querySelector(picture)).not.toBeNull();
    expect(shown()).toHaveLength(1);
  }
});

test("the head of an open row closes it, stops the word and gives the focus back", async () => {
  const app = await open();
  await word("big").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await page.getByRole("button", { name: "Close big" }).click();
  expect(shown()).toHaveLength(0);
  await expect.element(word("big")).toHaveFocus();
  await expect.element(word("big")).not.toHaveAttribute("aria-current");
  await framesPassed();
  expect(app.audio.started).toHaveLength(1);
});

test("a row that closes before its voice stays silent", async () => {
  const app = await open();
  clock.until = 0;
  await word("small").click();
  await userEvent.keyboard("{Escape}");
  clock.until = Infinity;
  await framesPassed();
  expect(shown()).toHaveLength(0);
  expect(app.audio.silent).toBeUndefined();
  expect(app.audio.started).toHaveLength(0);
});

test("Escape closes the open word first, and leaves the page only after that", async () => {
  await page.viewport(1280, 800);
  const app = await open();
  await hear(app, "big");
  await userEvent.keyboard("{Escape}");
  expect(shown()).toHaveLength(0);
  expect(app.router.state.location.pathname).toBe(`/phrases/words/${setId}`);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => app.router.state.location.pathname).not.toContain(setId);
});

test("with reduced motion the picture is there at once as it is in the end, and nothing moves", async () => {
  const app = await open();
  for (const wanted of ["1", "2"]) {
    const clips = app.audio.started.length;
    await word("fast").click();
    expect(step()).toBe(wanted);
    expect(next()).toBeNull();
    expect(movements(document.body)).toEqual([]);
    await expect.poll(() => app.audio.started.length).toBe(clips + 1);
    app.audio.setClipTime({ position: 0.02, length: 0.8 });
    await framesPassed();
    await say(app, "fast");
    expect(step()).toBe(wanted);
    expect(movements(document.body)).toEqual([]);
  }
});

test.each([...drawnSets.keys()])(
  "in %s every picture stands until the voice, moves in both steps, and rests in the end",
  async (id) => {
    await setMotion("no-preference");
    const app = await open({}, id);
    for (const { meaning } of wordsIn(id)) {
      for (const wanted of ["1", "2"]) {
        const clips = app.audio.started.length;
        await word(meaning).click();
        await expect.poll(() => app.audio.started.length).toBe(clips + 1);
        app.audio.setClipTime({ position: 0.02, length: 0.8 });
        await expect.poll(step).toBe(wanted);
        expect(movements(), `${meaning}, step ${wanted}`).not.toEqual([]);
        finishMovements();
        await framesPassed();
        expect(movements(), `${meaning}, step ${wanted}`).toEqual([]);
        await say(app, meaning);
      }
    }
  },
);

test("Play all closes the open word and opens none", async () => {
  const app = await open();
  await hear(app, "fast");
  await page.getByRole("button", { name: "Play all", exact: true }).click();
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  await framesPassed();
  expect(shown()).toHaveLength(0);
});

test.each(
  [...drawnSets.keys()].flatMap((id) => [
    { id, width: 320, height: 640 },
    { id, width: 1024, height: 768 },
    { id, width: 1440, height: 900 },
  ]),
)(
  "in $id at $width px an open row shows its picture and its word whole, and covers nothing",
  async ({ id, width, height }) => {
    await page.viewport(width, height);
    const app = await open({}, id);
    for (const { meaning } of wordsIn(id)) {
      await hear(app, meaning);
      const row = rowOf(meaning);
      const [english, drawn, thai] = [".word-lanes-english span", picture, ".open-word-thai"].map(
        (part) => row.querySelector(part),
      );
      if (!english || !drawn || !thai) throw new Error("a row without its parts");
      const ground = boxOf(row);
      const seen = boxOf(drawn);
      expect(seen.right - seen.left).toBeCloseTo(
        Math.min(ground.right - ground.left, height * 0.58),
        0,
      );
      expectNoOverlap([english, thai, drawn]);
      expect(boxOf(thai).bottom).toBeLessThanOrEqual(ground.bottom);
      expect(boxOf(thai).right).toBeLessThanOrEqual(ground.right);
      expect(
        row.querySelector(".word-lanes-thai")?.checkVisibility({ visibilityProperty: true }),
      ).toBe(false);
      const foot = document.querySelector('[data-slot="screen-footer"]')?.getBoundingClientRect();
      expect(ground.bottom).toBeLessThanOrEqual((foot?.top ?? height) + 1);
      expect(ground.top).toBeGreaterThanOrEqual(0);
    }
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
  },
);

test.each([
  [390, 844, 200],
  [1100, 820, 215],
])(
  "at %s px the tapped word keeps its place when an open word before it closes",
  async (width, height, place) => {
    await page.viewport(width, height);
    const app = await open();
    await hear(app, "big");
    const row = rowOf("small");
    const scroller = row.closest("[data-ride-scroller]") ?? document.documentElement;
    scroller.scrollBy({ top: boxOf(row).top - place, behavior: "instant" });
    await framesPassed();
    expect(boxOf(row).top).toBeCloseTo(place, 0);
    clickWithoutScroll(row);
    await expect.poll(() => row.querySelector(picture)).not.toBeNull();
    expect(boxOf(row).top).toBeCloseTo(place, 0);
  },
);

test("on a desktop only the words of the same column make room", async () => {
  await page.viewport(1440, 900);
  const app = await open();
  const across = (meaning: string) => boxOf(rowOf(meaning)).top - boxOf(rowOf("new")).top;
  const before = across("fast");
  await hear(app, "big");
  expect(across("fast")).toBeCloseTo(before, 0);
  expect(boxOf(rowOf("small")).top).toBeGreaterThan(boxOf(rowOf("old (things, not people)")).top);
});

test("with text twice as large the open row still fits", async () => {
  await page.viewport(360, 740);
  await zoomText(2);
  const app = await open({}, actionsId);
  await hear(app, "work");
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);
  const thai = rowOf("work").querySelector(".open-word-thai");
  if (thai === null) throw new Error("no word under the picture");
  expect(boxOf(thai).right).toBeLessThanOrEqual(360);
});

function wordsIn(id: string) {
  return wholeSets.filter((set) => set.id === id).flatMap(({ words }) => words);
}

/** The phrase that the set ends on in the library is not in the small one. */
function endingOn(pack: StudioPack, endsOn: string): StudioPack {
  return pack.wordSet === undefined ? pack : { ...pack, wordSet: { ...pack.wordSet, endsOn } };
}

const picture = '[data-slot="moving-picture"]';

async function open(setup: AppSetup = {}, id: string = setId): Promise<MountedApp> {
  const app = await mountApp(`/phrases/words/${id}`, {
    content,
    movingPictures: pictures,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
    ...setup,
  });
  await expect.element(word(wordsIn(id)[0]?.meaning ?? "")).toBeVisible();
  await framesPassed();
  return app;
}

/** The voice comes to the end of the word. */
async function say({ audio }: Pick<MountedApp, "audio">, meaning: string): Promise<void> {
  audio.finish();
  await expect.element(word(meaning)).not.toHaveAttribute("aria-current");
}

/** One tap, and its voice to the end. */
async function hear(app: MountedApp, meaning: string, { taps = 1 } = {}): Promise<void> {
  const clips = app.audio.started.length;
  if (taps > 0) await word(meaning).click();
  await expect.poll(() => app.audio.started.length).toBe(clips + 1);
  await say(app, meaning);
}

function word(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^${RegExp.escape(meaning)},`) });
}

function rowOf(meaning: string): Element {
  const row = word(meaning).element().closest('[data-slot="word-row"]');
  if (row === null) throw new Error(`no row for ${meaning}`);
  return row;
}

/** A click of the browser tools scrolls the row to a place of its own first. */
function clickWithoutScroll(row: Element): void {
  row.querySelector("button")?.click();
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

/** What of the picture moves now, or of another part of the page, apart from fading. */
function movements(part = document.querySelector(picture)): readonly string[] {
  return (part?.getAnimations({ subtree: true }) ?? []).flatMap((one) =>
    one instanceof CSSTransition && one.transitionProperty === "opacity" ? [] : [one.id || "moves"],
  );
}

/** Takes every movement to its end. One without an end throws. */
function finishMovements(): void {
  for (const one of document.querySelector(picture)?.getAnimations({ subtree: true }) ?? []) {
    one.finish();
  }
}

async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
