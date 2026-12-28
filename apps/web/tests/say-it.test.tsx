import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { notEverything } from "../src/features/food/dish-words.ts";
import { foodMemoryKey } from "../src/features/food/food-text.ts";
import { mountApp } from "./app-harness.tsx";
import { slot, useRidePage } from "./ball-ride-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { boxOf, changeSize, loadFonts, pressButton, settle } from "./screen-checks.ts";
import { shortOrdersOf } from "./short-orders.ts";
import { forceText, growText, resetText } from "./zoom-text.ts";

afterEach(resetText);

useRidePage([390, 844]);

let app: Awaited<ReturnType<typeof mountApp>>;

/** The app once the short orders of pad kra pao are recorded. */
const content = {
  ...frozenCatalog,
  getOrderChanges: todaysCatalog.getOrderChanges,
  getShortOrders: async (slug: string) => shortOrdersOf(slug),
};

/** Orders as Food keeps them. */
const usualOrder = "";
const lessOil = "pad-kra-pao:less-oil";
const longOrder = "pad-kra-pao:less-spicy,fried-egg,less-oil,less-rice,more-minced-pork";

const withoutWords = "Try it without the words";

test.each([
  [390, 844],
  [1280, 800],
])(
  "at %i x %i a sentence is heard, said without its words, and compared, and then the whole order",
  async (width, height) => {
    const audio = await learn(width, height, lessOil);
    for (const [index, name] of ["The dish", "Less oil"].entries()) {
      await isOpen(name);
      expect(now()).toBe("Listen, and say it with the voice.");
      expect(wordsShow()).toBe(true);
      expect(audio.started).toHaveLength(2 * index);
      await button("Play this sentence").click();
      await expect.poll(() => audio.started).toHaveLength(2 * index + 1);
      audio.finish();
      await expect.element(button(withoutWords)).toBeVisible();
      expect(wordsShow()).toBe(true);
      await button(withoutWords).click();
      await expect.poll(now).toBe("Now you: say it aloud. Then press Play and compare.");
      expect(wordsShow()).toBe(false);
      expect(button("Go on").elements()).toEqual([]);
      await pressButton(button("Play this sentence"));
      await expect.poll(wordsShow).toBe(true);
      audio.finish();
      await expect
        .poll(now)
        .toBe(
          `Compare yours with the voice. Listen for ${["mǔu: a rising tone. It dips first.", "nɔ̀i: a low tone."][index]}`,
        );
      expect(wordsShow()).toBe(true);
      await button("Go on").click();
    }
    await isOpen("Whole order");
    await expect
      .element(page.getByRole("heading", { name: "This is your whole order." }))
      .toBeVisible();
    expect(wordsShow()).toBe(true);
    await button("Play your whole order").click();
    await linesEnd(audio, 4, 2);
    await expect.poll(linesWithRing).toEqual([true, false]);
    await pressButton(button(withoutWords));
    await expect
      .element(page.getByRole("heading", { name: "You are at the stall. Say your whole order." }))
      .toBeVisible();
    for (const [round, next] of ["Now from English alone", "Once more"].entries()) {
      await expect.element(page.getByText("A bit less oil, please.")).toBeVisible();
      expect(wordsShow()).toBe(false);
      expect(slots("word-meaning").length > 0).toBe(round === 0);
      await pressButton(button("Play your whole order"));
      await expect.poll(wordsShow).toBe(true);
      await linesEnd(audio, 6 + 2 * round, 2);
      await expect.element(button(next)).toBeVisible();
      if (round === 0) await button(next).click();
    }
    await expect
      .element(page.getByRole("heading", { name: "That was your whole order." }))
      .toBeVisible();
    await button("Done").click();
    await expect.element(button("Learn to say it")).toHaveFocus();
  },
);

test("on a phone nothing covers the warning on allergies at any step, no word on a button breaks, and the end is in sight", async () => {
  const audio = await learn(320, 568, lessOil);
  const covered: string[] = [];
  const broken: string[] = [];
  let looks = 0;
  const look = async (step: string) => {
    for (const [width, height, text] of [
      [390, 844, 1],
      [390, 844, 1.3],
      [640, 400, 1],
      [320, 568, 1],
    ] as const) {
      if (text !== 1) growText(text);
      await changeSize(width, height);
      for (const row of coveredRows(warningOnAllergies()))
        covered.push(`${step} at ${width} x ${height}, text ${text}: ${row}`);
      resetText();
      looks += 1;
    }
    forceText(2);
    await changeSize(320, 640);
    broken.push(...brokenOnKeys().map((word) => `${step}: ${word}`));
    resetText();
    await changeSize(320, 568);
  };
  await look("listen");
  await pressButton(button(withoutWords));
  await look("try");
  await pressButton(tab("Less oil"));
  const letters = button(/^New letters/);
  await letters.click();
  await expect
    .element(page.getByText("with your lips a little round.", { exact: false }))
    .toBeVisible();
  await expect.element(letters).toHaveAttribute("aria-expanded", "true");
  await look("new letters");
  await pressButton(tab("Whole order"));
  await look("whole order");
  await pressButton(button(withoutWords));
  for (const next of ["Now from English alone", "Once more"]) {
    await hearOrder(audio, 2);
    await expect.element(button(next)).toBeVisible();
    if (next === "Once more") await expectEndInSight();
    await look(next);
    if (next !== "Once more") await pressButton(button(next));
  }
  expect(looks).toBe(24);
  expect(covered).toEqual([]);
  expect(broken).toEqual([]);
});

test("on a laptop nothing covers the warning on allergies at any step", async () => {
  const audio = await learn(1280, 720, lessOil);
  const covered: string[] = [];
  let looks = 0;
  const look = async (step: string) => {
    for (const [width, height] of [
      [1024, 768],
      [1280, 720],
    ] as const) {
      await changeSize(width, height);
      for (const row of coveredRows(warningOnAllergies()))
        covered.push(`${step} at ${width} x ${height}: ${row}`);
      looks += 1;
    }
  };
  await look("listen");
  await pressButton(button(withoutWords));
  await look("try");
  await pressButton(tab("Less oil"));
  await pressButton(button(/^New letters/));
  await look("new letters");
  await pressButton(tab("Whole order"));
  await look("whole order");
  await pressButton(button(withoutWords));
  for (const next of ["Now from English alone", "Once more"]) {
    await hearOrder(audio, 2);
    await expect.element(button(next)).toBeVisible();
    await look(next);
    if (next !== "Once more") await pressButton(button(next));
  }
  expect(looks).toBe(12);
  expect(covered).toEqual([]);
});

test.each([
  [
    "phone",
    [
      [320, 568],
      [360, 740],
      [390, 844],
    ],
  ],
  [
    "laptop",
    [
      [1024, 768],
      [1280, 800],
    ],
  ],
] as const)(
  "on a %s only the words go, and everything else stays in its place",
  async (_, sizes) => {
    const [[firstWidth, firstHeight]] = sizes;
    const audio = await learn(firstWidth, firstHeight, lessOil);
    for (const [width, height] of sizes) {
      await changeSize(width, height);
      await settle(slot("say-it"));
      const before = places();
      expect(wordsShow()).toBe(true);
      await hearAll(audio, "Play this sentence");
      await pressButton(button(withoutWords));
      await expect.poll(wordsShow).toBe(false);
      expect(places(), `${width} x ${height}`).toEqual(before);
      expect(getComputedStyle(slot("word-meaning")).visibility).toBe("visible");
      await pressButton(button("Show the words"));
      await expect.poll(wordsShow).toBe(true);
      await pressButton(tab("Less oil"));
      await isOpen("Less oil");
      await pressButton(tab("The dish"));
      await isOpen("The dish");
    }
  },
);

test("the words come back in one tap and stay, and a voice that is stopped does not lead on", async () => {
  const audio = await learn(390, 844, lessOil);
  await pressButton(button("Play this sentence"));
  await pressButton(button("Play this sentence"));
  expect(now()).toBe("Listen, and say it with the voice.");
  await hearAll(audio, "Play this sentence");
  await pressButton(button(withoutWords));
  await expect.poll(wordsShow).toBe(false);
  await button("Show the words").click();
  await expect.poll(wordsShow).toBe(true);
  await isOpen("The dish");
  await hearAll(audio, "Play this sentence");
  expect(wordsShow()).toBe(true);
  await expect.element(button(withoutWords)).toBeVisible();
  await pressButton(button("Play this sentence"));
  const { stops } = audio;
  await tab("Less oil").click();
  await expect.poll(() => audio.stops).toBeGreaterThan(stops);
  await expect.element(button("Play this sentence")).toHaveAttribute("aria-pressed", "false");
});

test("with one sentence the button keeps the words in its place, Once more hides them, and Back leads from the vendor to the end and to the order where it was", async () => {
  const audio = await learn(390, 664, usualOrder, 120);
  expect(button("Whole order").elements()).toEqual([]);
  await pressButton(button(withoutWords));
  const { left, top, width } = boxOf(button("Show the words").element());
  await pressButton(button("Play this sentence"));
  await expect.poll(wordsShow).toBe(true);
  await expect.element(button("Show the words")).not.toBeInTheDocument();
  expect(boxOf(button("Keep the words").element())).toMatchObject({ left, top, width });
  await expect.element(page.getByText("Now you: say it aloud.")).not.toBeVisible();
  await expect.element(page.getByText("Compare yours with the voice.").last()).toBeVisible();
  await button("Keep the words").click();
  audio.finish();
  await expect.element(button(withoutWords)).toBeVisible();
  expect(wordsShow()).toBe(true);
  await pressButton(button(withoutWords));
  await hearAll(audio, "Play this sentence");
  await button("Show the vendor").click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  app.router.history.back();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await button("Once more").click();
  await expect.poll(wordsShow).toBe(false);
  await expect.element(button("Play this sentence")).toHaveFocus();
  app.router.history.back();
  await expect.element(button("Learn to say it")).toHaveFocus();
  expect(window.scrollY).toBe(120);
});

test("on a laptop a wish that is added or taken out leaves the Learner in place, and Escape closes the practice before it leads to Food", async () => {
  const audio = await learn(1280, 800, lessOil);
  expect(button("Show the vendor").elements()).toHaveLength(1);
  await pressButton(tab("Less oil"));
  await button("Show the vendor").click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(tab("Less oil")).toHaveAttribute("aria-current", "true");
  await hearAll(audio, "Play this sentence");
  await pressButton(button(withoutWords));
  await button("Fried egg").click();
  await expect.element(tab("Fried egg")).toBeVisible();
  await isOpen("Less oil");
  expect(wordsShow()).toBe(false);
  await pressButton(tab("Whole order"));
  await pressButton(button("Fried egg").first());
  await expect.element(tab("Fried egg")).not.toBeInTheDocument();
  await isOpen("Whole order");
  await pressButton(tab("Less oil"));
  await pressButton(button("Less oil").first());
  await expect
    .element(page.getByRole("heading", { name: "Pad kra pao with minced pork" }))
    .toBeVisible();
  await expect.element(page.elementLocator(slot("say-it"))).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(button("Learn to say it")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("heading", { level: 1, name: "Food" })).toBeVisible();
});

test("on a phone every one of six sentences is in sight when it opens, at every size", async () => {
  await learn(320, 568, longOrder);
  for (const [width, height, text] of [
    [320, 568, 1],
    [390, 844, 1],
    [390, 844, 1.3],
  ] as const) {
    if (text !== 1) growText(text);
    await changeSize(width, height);
    await expectTabsInSight();
    expect(document.documentElement.scrollWidth).toBe(width);
  }
});

test("on a laptop every sentence of a long order, Play and the ways on stay in sight up to the end", async () => {
  const audio = await learn(1280, 720, longOrder);
  await expectTabsInSight();
  expect(document.documentElement.scrollWidth).toBe(1280);
  await isOpen("Whole order");
  await pressButton(button("Play your whole order"));
  for (let line = 0; line < 6; line += 1) {
    await expect.poll(() => audio.started).toHaveLength(line + 1);
    await settle(slot("say-it"));
    const foot = boxOf(slot("say-it-keys"));
    expect(foot.bottom).toBeLessThanOrEqual(720);
    const sounding = slots("say-it-line")[line];
    if (sounding === undefined) throw new Error("the sentence is not there");
    expect(boxOf(sounding).top).toBeGreaterThanOrEqual(0);
    expect(boxOf(sounding).bottom).toBeLessThanOrEqual(foot.top);
    audio.finish();
  }
  await expect.element(button(withoutWords)).toBeInViewport({ ratio: 1 });
  await pressButton(button(withoutWords));
  await hearOrder(audio, 6);
  await pressButton(button("Now from English alone"));
  await hearOrder(audio, 6);
  await expectEndInSight();
});

function button(name: string | RegExp) {
  return page.getByRole("button", { name, exact: true });
}

function isOpen(name: string) {
  return expect.element(tab(name)).toHaveAttribute("aria-current", "true");
}

/** Presses Play and lets the voice end. */
async function hearAll(audio: FakeAudioPlayer, play: string): Promise<void> {
  const before = audio.started.length;
  await pressButton(button(play));
  await expect.poll(() => audio.started).toHaveLength(before + 1);
  audio.finish();
  await expect.element(button(play)).toHaveAttribute("aria-pressed", "false");
}

/** Plays the whole order to its end. */
async function hearOrder(audio: FakeAudioPlayer, lines: number): Promise<void> {
  const before = audio.started.length;
  await pressButton(button("Play your whole order"));
  await linesEnd(audio, before, lines);
}

/** Lets the voice say this many lines, one after the other, after those that it has started `before`. */
async function linesEnd(audio: FakeAudioPlayer, before: number, lines: number): Promise<void> {
  for (let line = 1; line <= lines; line += 1) {
    await expect.poll(() => audio.started).toHaveLength(before + line);
    audio.finish();
  }
}

function linesWithRing(): readonly boolean[] {
  return slots("say-it-line").map((line) => line.querySelector('[data-slot="ring"]') !== null);
}

async function expectEndInSight(): Promise<void> {
  const ready = page.getByRole("heading", { name: "That was your whole order." });
  await expect.element(ready).toBeInViewport({ ratio: 1 });
  await expect.element(button("Done")).toBeInViewport({ ratio: 1 });
  expect(boxOf(ready.element()).top).toBeGreaterThanOrEqual(boxOf(slot("say-it-tabs")).bottom);
}

/** Opens each of six sentences and the whole order, and looks whether its name is in sight then. */
async function expectTabsInSight(): Promise<void> {
  const row = slot("say-it-tabs");
  const tabs = [...row.querySelectorAll("button")];
  expect(tabs).toHaveLength(7);
  for (const one of tabs) {
    one.click();
    await expect.poll(() => one.getAttribute("aria-current"), { interval: 4 }).toBe("true");
    await settle(row);
    const [box, around] = [boxOf(one), boxOf(row)];
    expect(box.left).toBeGreaterThanOrEqual(around.left);
    expect(box.right).toBeLessThanOrEqual(around.right);
  }
  expect(slot("say-it").textContent.split(notEverything)).toHaveLength(2);
}

function tab(name: string) {
  return page
    .getByRole("group", { name: "Your sentences" })
    .getByRole("button", { name, exact: true });
}

/** Opens the lesson for an order that Food has kept. */
async function learn(width: number, height: number, order: string, scrolled = 0) {
  await page.viewport(width, height);
  const local = new Map(order === usualOrder ? [] : [[foodMemoryKey, order]]);
  app = await mountApp("/food/pad-kra-pao", { content, local, before: ["/food"] });
  await loadFonts();
  const start = button("Learn to say it");
  await expect.element(start).toBeVisible();
  await settle(page.getByRole("main").element());
  if (scrolled > 0) window.scrollTo({ top: scrolled, behavior: "instant" });
  await start.click();
  await expect.element(page.elementLocator(slot("say-it"))).toBeVisible();
  await expect.element(button("Play this sentence")).toHaveFocus();
  await settle(slot("say-it"));
  return app.audio;
}

/** What a screen reader hears that there is to do. */
function now(): string {
  return slot("say-it").querySelector('[role="status"]')?.textContent ?? "";
}

function slots(name: string): readonly Element[] {
  return [...document.querySelectorAll(`[data-slot="say-it"] [data-slot="${name}"]`)];
}

function wordsShow(): boolean {
  const words = slots("tone-syllable-text");
  return words.length > 0 && words.every((one) => getComputedStyle(one).visibility === "visible");
}

function places() {
  return ["tone-syllable-text", "word-meaning", "what-to-do", "say-it-keys"].flatMap((name) =>
    slots(name).map((one) => {
      const { top, left, height } = boxOf(one);
      return [name, top, left, height];
    }),
  );
}

function brokenOnKeys(): readonly string[] {
  return [...slot("say-it-keys").querySelectorAll("button")].flatMap((one) =>
    brokenWords(one).map((word) => `${one.textContent}: ${word}`),
  );
}

/** The words that stand on more than one row or reach over the edge of their button. */
function brokenWords(place: Element): readonly string[] {
  const { right } = boxOf(place);
  const texts = document.createTreeWalker(place, NodeFilter.SHOW_TEXT);
  const broken: string[] = [];
  while (texts.nextNode()) {
    const { currentNode } = texts;
    for (const { 0: word, index } of (currentNode.textContent ?? "").matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(currentNode, index);
      range.setEnd(currentNode, index + word.length);
      const rows = [...range.getClientRects()];
      if (rows.length > 1 || rows.some((row) => row.right > right)) broken.push(word);
    }
  }
  return broken;
}

function warningOnAllergies(): Element {
  const warning = [...slot("say-it").querySelectorAll("p")].find(
    ({ textContent }) => textContent === notEverything,
  );
  if (warning === undefined) throw new Error("The lesson has no warning on allergies");
  return warning;
}

/** The rows of a text that something lies over, or that the window cuts, once everything is scrolled to its end. */
function coveredRows(text: Element): readonly string[] {
  for (let around = text.parentElement; around !== null; around = around.parentElement)
    around.scrollTop = around.scrollHeight;
  const range = document.createRange();
  range.selectNodeContents(text);
  return [...range.getClientRects()].flatMap(({ left, right, top, bottom }) =>
    [left + 2, (left + right) / 2, right - 2].some((x) =>
      [top + 2, bottom - 2].some((y) => document.elementFromPoint(x, y) !== text),
    )
      ? [`${top} to ${bottom} of ${window.innerHeight} px`]
      : [],
  );
}
