import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { movingPictures } from "../src/features/words/moving/moving-pictures.ts";
import { boxOf, framesPassed } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { zoomText } from "./zoom-text.ts";
import {
  actionsId,
  clickWithoutScroll,
  clock,
  drawnSets,
  hear,
  movements,
  next,
  open,
  openSets,
  picture,
  rowOf,
  say,
  setId,
  setMotion,
  shown,
  slides,
  step,
  useMovingPictures,
  word,
  wordsIn,
} from "./moving-pictures-harness.tsx";

useMovingPictures("moving-pictures-test");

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

test("each set with pictures has its own test file", () => {
  const files = Object.keys(import.meta.glob("./moving-set-*.test.tsx"));
  expect(files.toSorted()).toEqual(
    [...openSets.keys()].map((id) => `./moving-set-${id}.test.tsx`).toSorted(),
  );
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

test("while a row opens, its picture is uncovered only as far as the next word has made room", async () => {
  const app = await open();
  await setMotion("no-preference");
  await holdAnimations();
  await word("big").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  const row = rowOf("big");
  const uncovered = row.querySelector(".open-word");
  const sliding = slides();
  expect(sliding.length).toBeGreaterThan(2);
  for (const time of [0, 60, 150, 299]) {
    for (const slide of sliding) slide.currentTime = time;
    if (uncovered === null) throw new Error("no open row");
    const hidden = Number(/ ([\d.]+)px\)$/.exec(getComputedStyle(uncovered).clipPath)?.[1] ?? 0);
    const edge = boxOf(uncovered).bottom - hidden;
    expect(edge).toBeLessThanOrEqual(boxOf(rowOf("small")).top + 1);
  }
});

test("on a desktop only the words of the same column make room", async () => {
  await page.viewport(1440, 900);
  const app = await open();
  const before = below("fast");
  await hear(app, "big");
  expect(below("fast")).toBeCloseTo(before, 0);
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

/** How much lower than the first row a row stands. */
function below(meaning: string): number {
  return boxOf(rowOf(meaning)).top - boxOf(rowOf("new")).top;
}
