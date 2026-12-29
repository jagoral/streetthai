import { parseStudioPack, type ContentCatalog } from "@streetthai/content";
import { verbUsesOf } from "@streetthai/content/verb-lines";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import frozenHobbies from "../../../src/content/fixtures/hobbies.json";
import { mountApp, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import {
  clickWithoutScroll,
  endingOn,
  hear,
  line,
  lines,
  movements,
  next,
  picture,
  pictures,
  rowOf,
  say,
  setMotion,
  shown,
  step,
  useMovingPictures,
  word,
} from "./moving-pictures-harness.tsx";
import { boxOf, expectNoOverlap, framesPassed } from "./screen-checks.ts";
import { catalogOf, wordSetPacks } from "./word-set-library.ts";
import { zoomText } from "./zoom-text.ts";

useMovingPictures("hobbies-test");

/** Five of the 21 hobbies with their approved texts of 27 December 2026. Some have a made-up clip address. */
const hobbies = endingOn(parseStudioPack(frozenHobbies.pack), "see-you-at-seven");
const usesOf = verbUsesOf(frozenHobbies.lines, () => true);
const content: ContentCatalog = {
  ...catalogOf([...wordSetPacks, hobbies]),
  getVerbUses: (id) => Promise.resolve(usesOf(id)),
};
const markets = "walk around markets";

test("the first hobby stands open and silent, and a tap says it once", async () => {
  const app = await open();
  expect(app.audio.started).toEqual([]);
  expect(window.scrollY).toBe(0);
  expect(lines()).toEqual([
    expect.stringContaining("I like going to the sea.,"),
    expect.stringContaining("I don't really like going to the sea.,"),
    expect.stringContaining("Do you like going to the sea?,"),
  ]);
  clickWithoutScroll(rowOf("go to the sea"));
  await expect.poll(() => app.audio.started.length).toBe(1);
  await say(app, "go to the sea");
  await framesPassed();
  expect(app.audio.started).toHaveLength(1);
  expect(shown()).toHaveLength(1);
  expect(step()).toBe("1");
  await line("Do you like going to the sea?").click();
  expect(app.audio.started.slice(1)).toEqual([
    usesOf("word-go-to-the-sea")[2]?.lines.male.clip?.url,
  ]);
});

test("the picture of the first hobby stands still until the voice of the tap", async () => {
  await setMotion("no-preference");
  const app = await open();
  expect([step(), next()]).toEqual(["0", "1"]);
  expect(movements()).toEqual([]);
  await word("go to the sea").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  expect(step()).toBe("0");
  app.audio.setClipTime({ position: 0.3, length: 1.15 });
  await expect.poll(step).toBe("1");
  expect(movements()).not.toEqual([]);
});

test("the mark in each line covers all words of the card", async () => {
  const app = await open();
  const marks: (readonly (string | null)[])[] = [];
  for (const { meaning } of hobbies.words) {
    const clips = app.audio.started.length;
    clickWithoutScroll(rowOf(meaning));
    await expect.poll(() => app.audio.started.length).toBe(clips + 1);
    await say(app, meaning);
    marks.push([...new Set([...document.querySelectorAll(".verb-use-verb")].map(spellings))]);
  }
  expect(marks).toEqual([
    ["bpai tá-lee"],
    ["dəən dtà-làat"],
    ["fang pleeng"],
    ["dtè bɔn"],
    ["rɔ́ɔng pleeng"],
  ]);
});

test("each word of a line has its meaning under it, and the last one is the polite word", async () => {
  await open();
  const [, , question] = document.querySelectorAll(".verb-use-line");
  const words = [...(question?.querySelectorAll(".verb-use-word") ?? [])];
  expect(words.map((one) => `${spelling(one)}: ${one.lastElementChild?.textContent}`)).toEqual([
    "chɔ̂ɔp: like",
    "bpai: go",
    "tá-lee: sea",
    "mái: yes or no?",
    "kráp: polite word",
  ]);
});

test("while a sentence plays, the word that the voice says stands out, and no word does before and after", async () => {
  const app = await open();
  const [, softer] = usesOf("word-go-to-the-sea");
  const { starts = [], length = 0 } = softer?.lines.male.clip?.timing ?? {};
  await line("I don't really like going to the sea.").click();
  app.audio.setClipTime({ position: 0, length });
  expect(standingOut()).toEqual([]);
  const said = ["mâi-kɔ̂i", "mâi-kɔ̂i", "chɔ̂ɔp", "bpai", "tá-lee", "tá-lee", "kráp"];
  expect(starts).toHaveLength(said.length);
  for (const [index, position] of starts.entries()) {
    app.audio.setClipTime({ position, length });
    await expect.poll(standingOut).toEqual([said[index]]);
  }
  app.audio.finish();
  await expect.poll(standingOut).toEqual([]);
});

test("another hobby closes the open one, and so does its button", async () => {
  const app = await open();
  await hear(app, "sing");
  await hear(app, "play football");
  expect(document.querySelectorAll(".open-word")).toHaveLength(1);
  expect(rowOf("play football").querySelectorAll(".open-word")).toHaveLength(1);
  await page.getByRole("button", { name: "Close play football" }).click();
  expect(document.querySelectorAll(".open-word")).toHaveLength(0);
});

test("Escape leaves the page while only the example is open, and closes a hobby that was tapped", async () => {
  await page.viewport(1280, 800);
  const app = await open();
  await hear(app, "sing");
  await userEvent.keyboard("{Escape}");
  expect(document.querySelectorAll(".open-word")).toHaveLength(0);
  await expect.element(word("sing")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(word("sing")).not.toBeInTheDocument();
});

test("after How to read the sounds the hobby that was open last is open again, silent and at its place", async () => {
  const app = await open();
  await hear(app, "play football");
  await page.getByRole("link", { name: /^How to read/ }).click();
  await expect.element(word("play football")).not.toBeInTheDocument();
  const clips = app.audio.started.length;
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect.element(line("I like playing football.")).toBeInTheDocument();
  expect(document.querySelectorAll(".open-word")).toHaveLength(1);
  expect(rowOf("play football").querySelectorAll(".open-word")).toHaveLength(1);
  await framesPassed();
  expect(app.audio.started).toHaveLength(clips);
});

test("a page whose hobbies were all closed comes back without an open one", async () => {
  await open();
  await page.getByRole("button", { name: "Close go to the sea" }).click();
  await page.getByRole("link", { name: /^How to read/ }).click();
  await expect.element(word("play football")).not.toBeInTheDocument();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect.element(word("play football")).toBeVisible();
  expect(document.querySelectorAll(".open-word")).toHaveLength(0);
});

test("the hobbies stand in lists, each with the name of its group", async () => {
  await open();
  const sizes = ["Going out", "Music and films", "Sport"].map(
    (name) =>
      page.getByRole("list", { name, exact: true }).element().querySelectorAll(".word-row-play")
        .length,
  );
  expect(sizes).toEqual([2, 1, 2]);
});

test("the names of the groups keep their place above their words when a hobby opens", async () => {
  await open();
  clickWithoutScroll(rowOf("sing"));
  await framesPassed();
  const parts = [...document.querySelectorAll('[data-slot="word-group"], [data-slot="word-row"]')];
  expect(parts).toHaveLength(8);
  expectNoOverlap(parts);
});

test("the page says what a tap brings, and ends without a phrase of its own", async () => {
  await open();
  const hint = page.getByText(/a word to hear it/);
  await expect.element(hint).toBeVisible();
  expect(hint.element().textContent).toContain("a word to hear it and to see how it is used.");
  expect(document.querySelectorAll('[data-slot="closing-row"]')).toHaveLength(0);
});

test("a hobby whose lines have no sound yet opens with its picture and without lines", async () => {
  const app = await open({ ...content, getVerbUses: () => Promise.resolve([]) });
  await hear(app, "sing");
  expect(document.querySelectorAll(".open-word")).toHaveLength(1);
  expect(rowOf("sing").querySelectorAll(picture)).toHaveLength(1);
  expect(document.querySelectorAll(".verb-use")).toHaveLength(0);
});

test.each([
  [320, 640],
  [390, 844],
  [1024, 768],
  [1440, 900],
])("at %i px the longest lines stand whole in their row", async (width, height) => {
  await page.viewport(width, height);
  const app = await open();
  await hear(app, markets);
  const row = rowOf(markets);
  const box = boxOf(row);
  const parts = [...row.querySelectorAll(`${picture}, .open-word-thai, .verb-use`)];
  expect(parts).toHaveLength(5);
  expectNoOverlap(parts);
  const inside = [...row.querySelectorAll(".verb-use-line span, .open-word-thai")].map(boxOf);
  expect(Math.max(...inside.map(({ right }) => right))).toBeLessThan(box.right);
  expect(Math.max(...inside.map(({ bottom }) => bottom))).toBeLessThanOrEqual(box.bottom);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
});

test.each([320, 360])(
  "at %i px with text twice as large the picture covers no word, and the lines stay in their row",
  async (width) => {
    await page.viewport(width, 740);
    await zoomText(2);
    const app = await open();
    await hear(app, markets);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    const parts = [
      ...rowOf(markets).querySelectorAll(
        `${picture}, .word-lanes-english, .open-word-thai, .verb-use`,
      ),
    ];
    expect(parts).toHaveLength(6);
    expectNoOverlap(parts);
  },
);

test("on a small phone no line of a hobby ends inside a Thai word", async () => {
  await page.viewport(320, 640);
  const app = await open();
  await hear(app, markets);
  const words = [...document.querySelectorAll(".verb-use-word")];
  expect(words.length).toBeGreaterThan(9);
  expect(words.filter(isOnTwoLines).map(spelling)).toEqual([]);
});

function isOnTwoLines(part: Element): boolean {
  const syllables = [...(part.firstElementChild?.children ?? [])];
  return new Set(syllables.map((syllable) => Math.round(boxOf(syllable).top))).size > 1;
}

function spelling(part: Element): string {
  return (part.firstElementChild?.textContent ?? "").replaceAll("\u2060", "");
}

function standingOut(): readonly string[] {
  return [...document.querySelectorAll(".verb-use-word[data-now]")].map(spelling);
}

function spellings(part: Element): string {
  return [...part.querySelectorAll(".verb-use-word")].map(spelling).join(" ");
}

async function open(catalog: ContentCatalog = content): Promise<MountedApp> {
  const app = await mountApp(`/phrases/words/${hobbies.id}`, {
    content: catalog,
    movingPictures: pictures,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
  });
  await expect.element(word("go to the sea")).toBeVisible();
  await framesPassed();
  return app;
}
