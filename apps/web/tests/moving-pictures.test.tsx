import {
  createContentCatalog,
  parseStudioPack,
  type ContentCatalog,
  type StudioPack,
  type VerbUse,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, beforeEach, expect, test } from "vitest";
import { cdp, page, userEvent } from "vitest/browser";
import frozenActions from "../../../src/content/fixtures/everyday-actions.json";
import frozenSet from "../../../src/content/fixtures/size-weight-age-speed.json";
import frozenPlaces from "../../../src/content/fixtures/where-things-are.json";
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
const placesId = "where-things-are";
/** The sets as the checked library had them on 26 and 27 December 2026. */
const content: ContentCatalog = {
  ...catalogOf([
    ...wordSetPacks,
    endingOn(parseStudioPack(frozenSet), "see-you-at-seven"),
    endingOn(parseStudioPack(frozenActions), "see-you-at-seven"),
    endingOn(parseStudioPack(frozenPlaces), "see-you-at-seven"),
  ]),
  getVerbUses: () => Promise.resolve([]),
};
const { wordSets: wholeSets } = await content.loadLists();
const drawnSets = new Map([
  [setId, sizeWeightAgeSpeed],
  [actionsId, everydayActions],
]);
/** With a set of longer words, each under a picture of the other sets. */
const openSets = new Map([
  ...drawnSets,
  [
    placesId,
    {
      ...sizeWeightAgeSpeed,
      drawings: Object.fromEntries(
        parseStudioPack(frozenPlaces).words.flatMap(({ id }, index) => {
          const drawing = Object.values(sizeWeightAgeSpeed.drawings)[index % 10];
          return drawing === undefined ? [] : [[id, drawing] as const];
        }),
      ),
    },
  ],
]);
/** Three lines for "go", "work" and "wait", with the sound of other words. */
const uses: readonly VerbUse[] = parseStudioPack(frozenActions)
  .words.slice(2, 5)
  .map(({ lines: said }, index) => ({
    id: `use-${index}`,
    meaning: ["What do you do?", "I work online", "What did you do before?"][index] ?? "",
    isAnswer: false,
    verbAt: 0,
    lines: said,
  }));
const withUses: ContentCatalog = {
  ...content,
  getVerbUses: (id) =>
    Promise.resolve(["word-do-go", "word-do-work", "word-do-wait"].includes(id) ? uses : []),
};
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
  has: (id) => openSets.has(id),
  load: (id) => {
    const set = openSets.get(id);
    return Promise.resolve(set && { ...set, motion: steppedMotion });
  },
};

useAppPage("moving-words-test", [390, 844]);

beforeEach(async () => {
  Object.assign(clock, { now: 0, until: Infinity });
  localStorage.removeItem(englishFirstKey);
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

test.each([...openSets.keys()])(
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
        for (const slide of slides()) slide.finish();
        await framesPassed();
        expect(movements(), `${meaning}, step ${wanted}`).toEqual([]);
        await say(app, meaning);
      }
    }
  },
);

test("Play all gives each word the whole screen: one voice, one movement, the Learner's turn, the next word", async () => {
  await setMotion("no-preference");
  const app = await open();
  await hear(app, "fast");
  const clips = app.audio.started.length;
  for (const [index, { meaning }] of wordsIn(setId).entries()) {
    if (index === 0) await playAll().click();
    await expect.poll(() => app.audio.started.length).toBe(clips + index + 1);
    const release = app.clock.hold();
    await expect.element(wordNumber(index + 1)).toBeVisible();
    expect(shown()).toHaveLength(1);
    expect(stageWord().element().textContent).toContain(meaning);
    expect([step(), next()]).toEqual(["0", "1"]);
    app.audio.setClipTime({ position: 0.02, length: 0.8 });
    await expect.poll(step).toBe("1");
    expect(movements()).not.toEqual([]);
    app.audio.finish();
    await expect.element(yourTurn()).toBeVisible();
    expect(step()).toBe("1");
    expect(app.audio.started).toHaveLength(clips + index + 1);
    release();
  }
  await expect.element(stage()).not.toBeInTheDocument();
  expect(app.audio.started).toHaveLength(clips + wordsIn(setId).length);
  await expect.element(playAll()).toHaveFocus();
});

test("the picture of the first word is there before its voice, which starts without sound inside the tap", async () => {
  const app = await open();
  const release = app.clock.hold();
  await playAll().click();
  await expect.element(stage()).toBeVisible();
  expect(shown()).toHaveLength(1);
  expect(app.audio.prepared).toHaveLength(1);
  expect(app.audio.started).toHaveLength(0);
  await expect.element(stage().getByRole("button", { name: "Stop" })).toHaveFocus();
  release();
  await expect.poll(() => app.audio.started).toEqual(app.audio.prepared);
});

test("a tap on the word of the stage plays it once more with the second step, and not while it sounds", async () => {
  await setMotion("no-preference");
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  app.clock.hold();
  await stageWord().click();
  expect(app.audio.started).toHaveLength(1);
  for (const [taps, wanted] of ["1", "2", "1"].entries()) {
    if (taps > 0) await stageWord().click();
    await expect.poll(() => app.audio.started.length).toBe(taps + 1);
    app.audio.setClipTime({ position: 0.02, length: 0.8 });
    await expect.poll(step).toBe(wanted);
    app.audio.finish();
    await expect.element(yourTurn()).toBeVisible();
  }
  await expect.element(wordNumber(1)).toBeVisible();
});

test("the arrows of the stage lead to the word before and after, and end at the first and the last", async () => {
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await expect.element(arrow("Word before")).toHaveAttribute("aria-disabled", "true");
  await arrow("Next word").click();
  await expect.poll(() => app.audio.started.length).toBe(2);
  await expect.element(wordNumber(2)).toBeVisible();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(() => app.audio.started.length).toBe(3);
  await expect.element(wordNumber(3)).toBeVisible();
  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(wordNumber(2)).toBeVisible();
  for (const at of [3, 4, 5, 6, 7, 8, 9, 10, 10]) {
    await userEvent.keyboard("{ArrowRight}");
    await expect.element(wordNumber(at)).toBeVisible();
  }
  await expect.element(arrow("Next word")).toHaveAttribute("aria-disabled", "true");
});

test.each([
  ["Stop", 390],
  ["Escape", 390],
  ["Escape", 1280],
])("%s at %s px stops the word and leads back to the list", async (way, width) => {
  await page.viewport(width, 800);
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await (way === "Stop"
    ? stage().getByRole("button", { name: "Stop" }).click()
    : userEvent.keyboard("{Escape}"));
  await expect.element(stage()).not.toBeInTheDocument();
  expect(app.audio.stops).toBe(1);
  expect(app.router.state.location.pathname).toBe(`/phrases/words/${setId}`);
  await expect.element(playAll()).toHaveFocus();
});

test("a word that does not play on the stage is passed over, and the list says so in the end", async () => {
  const app = await open();
  await playAll().click();
  for (const [index] of wordsIn(setId).entries()) {
    await expect.poll(() => app.audio.started.length).toBe(index + 1);
    if (index === 1) app.audio.fail(new ClipPlaybackError("the clip"));
    else app.audio.finish();
  }
  await expect.element(stage()).not.toBeInTheDocument();
  await expect.element(page.getByText("1 word did not play.")).toBeVisible();
});

test("a Learner whose screen reader names the words hears them in the list", async () => {
  localStorage.setItem(englishFirstKey, "on");
  const app = await open();
  await playAll().click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await expect.element(word("big")).toHaveAttribute("aria-current", "true");
  await expect.element(stage()).not.toBeInTheDocument();
});

test.each(
  [...openSets.keys()].flatMap((id) => [
    { id, width: 320, height: 640 },
    { id, width: 390, height: 844 },
    { id, width: 1024, height: 600 },
    { id, width: 1440, height: 900 },
  ]),
)(
  "in $id at $width px every word of the stage is whole, with nothing to scroll",
  async ({ id, width, height }) => {
    await page.viewport(width, height);
    const app = await open({}, id);
    await playAll().click();
    for (const [index] of wordsIn(id).entries()) {
      await expect.poll(() => app.audio.started.length).toBe(index + 1);
      await expect.element(wordNumber(index + 1, wordsIn(id).length)).toBeVisible();
      const popup = stage().element();
      expect(popup.scrollHeight).toBeLessThanOrEqual(popup.clientHeight);
      expect(popup.scrollWidth).toBeLessThanOrEqual(popup.clientWidth);
      app.audio.finish();
    }
  },
);

test.each(
  [...openSets.keys()].flatMap((id) => [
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

test("while a row opens, its picture is uncovered only as far as the next word has made room", async () => {
  const app = await open();
  await setMotion("no-preference");
  await word("big").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  const row = rowOf("big");
  const uncovered = row.querySelector(".open-word");
  const sliding = slides();
  expect(sliding.length).toBeGreaterThan(2);
  for (const slide of sliding) slide.pause();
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
  const across = (meaning: string) => boxOf(rowOf(meaning)).top - boxOf(rowOf("new")).top;
  const before = across("fast");
  await hear(app, "big");
  expect(across("fast")).toBeCloseTo(before, 0);
  expect(boxOf(rowOf("small")).top).toBeGreaterThan(boxOf(rowOf("old (things, not people)")).top);
});

test.each(
  [...openSets.keys()].flatMap((id) => [
    { id, width: 390, height: 844 },
    { id, width: 1024, height: 768 },
  ]),
)(
  "in $id at $width px every open word comes to rest at one size",
  async ({ id, width, height }) => {
    await page.viewport(width, height);
    const app = await open({}, id);
    const sizes: string[] = [];
    for (const { meaning } of wordsIn(id)) {
      await hear(app, meaning);
      for (let look = 0; look < 6; look += 1) {
        await framesPassed();
        const thai = rowOf(meaning).querySelector('.open-word-thai [data-slot="tone-syllables"]');
        sizes.push(`${meaning}: ${thai?.getAttribute("data-size")}`);
      }
    }
    expect([...new Set(sizes)]).toEqual(wordsIn(id).map(({ meaning }) => `${meaning}: long`));
  },
);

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

test("the open row of a verb shows its lines, and a tap plays one of them once", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  expect(lines()).toEqual(
    ["What do you do?,", "I work online.,", "What did you do before?,"].map((start) =>
      expect.stringContaining(start),
    ),
  );
  await framesPassed();
  expect(app.audio.started).toHaveLength(1);
  await line("I work online.").click();
  expect(app.audio.started.slice(1)).toEqual([clipOfUse(1)]);
  await expect.element(line("I work online.")).toHaveAttribute("aria-current", "true");
  app.audio.finish();
  await expect.element(line("I work online.")).not.toHaveAttribute("aria-current");
  await framesPassed();
  expect(app.audio.started).toHaveLength(2);
  expect(step()).toBe("1");
});

test("a line that is tapped before the voice of its verb plays alone", async () => {
  const app = await open({ content: withUses }, actionsId);
  clock.until = 0;
  await word("go").click();
  await line("What do you do?").click();
  clock.until = Infinity;
  await framesPassed();
  expect(app.audio.started).toEqual([clipOfUse(0)]);
});

test("a second tap stops a line, and so do its verb, another line and the head of the row", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  const first = line("What do you do?");
  await first.click();
  await first.click();
  await expect.element(first).not.toHaveAttribute("aria-current");
  await first.click();
  await line("I work online.").click();
  await expect.element(first).not.toHaveAttribute("aria-current");
  await word("work").click();
  await expect.element(line("I work online.")).not.toHaveAttribute("aria-current");
  await expect.element(word("work")).toHaveAttribute("aria-current", "true");
  await first.click();
  const clips = app.audio.started.length;
  await page.getByRole("button", { name: "Close work" }).click();
  expect(lines()).toEqual([]);
  await framesPassed();
  expect(app.audio.started).toHaveLength(clips);
  await expect.element(word("work")).not.toHaveAttribute("aria-current");
});

test("a line that does not play says so under itself", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  await line("I work online.").click();
  app.audio.fail(new ClipPlaybackError("offline"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await expect.element(line("I work online.")).toHaveAccessibleDescription(/didn't play/);
});

test("a verb without lines opens as before", async () => {
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "sleep");
  expect(shown()).toHaveLength(1);
  expect(lines()).toEqual([]);
});

test.each([
  [actionsId, 320, 640, "a word to hear it and to see how it is used."],
  [actionsId, 1024, 768, "a word to hear it and to see how it is used."],
  [setId, 320, 640, "a word to hear it."],
])("%s at %i px says what a tap brings", async (id, width, height, told) => {
  await page.viewport(width, height);
  await open({ content: withUses }, id);
  const hint = page.getByText(/a word to hear it/);
  await expect.element(hint).toBeVisible();
  expect(hint.element().textContent).toContain(told);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
});

test("lines that do not load leave the words as they are", async () => {
  const app = await open(
    { content: { ...content, getVerbUses: () => Promise.reject(new Error("no connection")) } },
    actionsId,
  );
  await hear(app, "work");
  expect(shown()).toHaveLength(1);
  expect(lines()).toEqual([]);
});

test.each([
  [actionsId, 0],
  [setId, 1],
])("%s ends with %i phrases, because lines under each word take their place", async (id, count) => {
  await open({ content: withUses }, id);
  expect(document.querySelectorAll('[data-slot="closing-row"]')).toHaveLength(count);
});

test("with text twice as large on a small phone the lines stay in their row", async () => {
  await page.viewport(320, 640);
  await zoomText(2);
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  const row = boxOf(rowOf("work"));
  const boxes = [...document.querySelectorAll(".verb-use-line > span")].map(boxOf);
  expect(Math.max(...boxes.map(({ right }) => right))).toBeLessThan(row.right);
});

test.each([
  [320, 640],
  [390, 844],
  [1024, 768],
  [1440, 900],
])("at %i px picture, word and lines stand free of each other", async (width, height) => {
  await page.viewport(width, height);
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  const row = rowOf("work");
  const parts = [...row.querySelectorAll(`${picture}, .open-word-thai, .verb-use`)];
  expect(parts).toHaveLength(5);
  expectNoOverlap(parts);
  expect(Math.max(...parts.map((part) => boxOf(part).bottom))).toBeLessThanOrEqual(
    boxOf(row).bottom,
  );
  expect(boxOf(parts[0] ?? row).right - boxOf(parts[0] ?? row).left).toBeGreaterThan(200);
});

test.each([
  [1024, 600],
  [390, 640],
])(
  "at %i px a row that is tapped right after a scroll opens from its place",
  async (width, height) => {
    await page.viewport(width, height);
    await setMotion("no-preference");
    await open({ content: withUses }, actionsId);
    const row = rowOf("wake up");
    row.scrollIntoView({ block: "center" });
    const tappedAt = boxOf(row).top;
    clickWithoutScroll(row);
    await expect.poll(() => row.querySelectorAll(picture).length).toBe(1);
    for (const slide of row.getAnimations()) {
      slide.pause();
      slide.currentTime = 0;
    }
    expect(boxOf(row).top).toBeCloseTo(tappedAt, 0);
  },
);

test.each([
  [1366, 650],
  [1280, 720],
  [1280, 600],
])("in a low window of %i by %i px the last line stands above the fade", async (width, height) => {
  await page.viewport(width, height);
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "work");
  const last = [...rowOf("work").querySelectorAll(".verb-use")].at(-1);
  const foot = document.querySelector('[data-slot="screen-footer"]');
  if (last === undefined || foot === null) throw new Error("no line or no foot");
  const free = () => {
    const end = foot.querySelector(".bottom-full") ?? foot;
    return boxOf(end).top - boxOf(last).bottom;
  };
  await expect.poll(free).toBeGreaterThanOrEqual(0);
  expect(boxOf(rowOf("work")).top).toBeGreaterThanOrEqual(0);
});

test("on a desktop the last line of the last verb stands free above the foot of the page", async () => {
  await page.viewport(1440, 900);
  await setMotion("no-preference");
  const app = await open({ content: withUses }, actionsId);
  await hear(app, "wait");
  const foot = document.querySelector('[data-slot="screen-footer"]');
  if (foot === null) throw new Error("no foot");
  const covered = () => boxOf(rowOf("wait")).bottom - boxOf(foot).top;
  await expect.poll(covered).toBeLessThanOrEqual(1);
  await expect.poll(() => foot.querySelectorAll(".bottom-full").length).toBe(0);
});

function wordsIn(id: string) {
  return wholeSets.filter((set) => set.id === id).flatMap(({ words }) => words);
}

/** The phrase that the set ends on in the library is not in the small one. */
function endingOn(pack: StudioPack, endsOn: string): StudioPack {
  return pack.wordSet === undefined ? pack : { ...pack, wordSet: { ...pack.wordSet, endsOn } };
}

function lines(): readonly (string | null)[] {
  return [...document.querySelectorAll('[data-slot="verb-use"] button')].map((one) =>
    one.getAttribute("aria-label"),
  );
}

function line(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^${RegExp.escape(meaning)}`) });
}

function clipOfUse(at: number): string | undefined {
  return uses[at]?.lines.male.clip?.url;
}

const picture = '[data-slot="moving-picture"]';
const englishFirstKey = "streetthai.english-first.v1";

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

function stage() {
  return page.getByRole("dialog");
}

function stageWord() {
  return stage().getByRole("button", { name: /, / });
}

function wordNumber(at: number, of = wordsIn(setId).length) {
  return stage().getByText(`${at} of ${of}`, { exact: true });
}

function yourTurn() {
  return stage().getByText("Your turn: say it");
}

function arrow(name: string) {
  return stage().getByRole("button", { name });
}

function playAll() {
  return page.getByRole("button", { name: "Play all", exact: true });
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

/** The movements that make room for an open row. A click waits until its row stands still. */
function slides(): readonly Animation[] {
  return document.getAnimations().filter(({ effect }) => effect?.getTiming().duration === 300);
}

async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}
