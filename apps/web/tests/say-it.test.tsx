import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { notEverything } from "../src/features/food/dish-words.ts";
import { mountApp } from "./app-harness.tsx";
import { slot, useRidePage } from "./ball-ride-harness.tsx";
import { todaysCatalog } from "./dish-content.ts";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { boxOf, loadFonts, settle } from "./screen-checks.ts";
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

const wishesOfFive = ["Less spicy", "Fried egg", "Less oil", "Less rice", "More meat"];

const withoutWords = "Try it without the words";

const phoneAndLaptop = [
  [390, 844],
  [1280, 800],
] as const;

test.each(phoneAndLaptop)(
  "at %i x %i a sentence is heard, said without its words, and compared, and then the whole order",
  async (width, height) => {
    const audio = await learn(width, height, ["Less oil"]);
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
      await button("Play this sentence").click();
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
    for (const played of [5, 6]) {
      await expect.poll(() => audio.started).toHaveLength(played);
      audio.finish();
    }
    await button(withoutWords).click();
    await expect
      .element(page.getByRole("heading", { name: "You are at the stall. Say your whole order." }))
      .toBeVisible();
    for (const [round, next] of ["Now from English alone", "Once more"].entries()) {
      await expect.element(page.getByText("A bit less oil, please.")).toBeVisible();
      expect(wordsShow()).toBe(false);
      expect(slots("word-meaning").length > 0).toBe(round === 0);
      await button("Play your whole order").click();
      await expect.poll(wordsShow).toBe(true);
      for (const played of [7, 8]) {
        await expect.poll(() => audio.started).toHaveLength(played + 2 * round);
        audio.finish();
      }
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

test.each([
  [320, 568, ["Less oil"]],
  [1280, 720, wishesOfFive],
] as const)(
  "at %i x %i the end of a long order says in sight that the Learner can order",
  async (width, height, wishes) => {
    const audio = await learn(width, height, wishes);
    await tab("Whole order").click();
    const hearOrder = async () => {
      const before = audio.started.length;
      await button("Play your whole order").click();
      for (let line = 1; line <= wishes.length + 1; line += 1) {
        await expect.poll(() => audio.started).toHaveLength(before + line);
        audio.finish();
      }
    };
    await hearOrder();
    await button(withoutWords).click();
    await hearOrder();
    await button("Now from English alone").click();
    await hearOrder();
    const ready = page.getByRole("heading", { name: "That was your whole order." });
    await expect.element(ready).toBeInViewport({ ratio: 1 });
    await expect.element(button("Done")).toBeInViewport({ ratio: 1 });
    expect(boxOf(ready.element()).top).toBeGreaterThanOrEqual(boxOf(slot("say-it-tabs")).bottom);
  },
);

test("while the voice brings the words back, the button keeps them, and stays in its place", async () => {
  const audio = await learn(390, 844, []);
  await button(withoutWords).click();
  const { left, top, width } = boxOf(button("Show the words").element());
  await button("Play this sentence").click();
  await expect.poll(wordsShow).toBe(true);
  await expect.element(button("Show the words")).not.toBeInTheDocument();
  expect(boxOf(button("Keep the words").element())).toMatchObject({ left, top, width });
  await expect.element(page.getByText("Now you: say it aloud.")).not.toBeVisible();
  await expect.element(page.getByText("Compare yours with the voice.").last()).toBeVisible();
  await button("Keep the words").click();
  audio.finish();
  await expect.element(button(withoutWords)).toBeVisible();
  expect(wordsShow()).toBe(true);
});

test.each([
  [320, 568, 1],
  [390, 844, 1],
  [390, 844, 1.3],
  [640, 400, 1],
  [1024, 768, 1],
  [1280, 720, 1],
])(
  "at %i x %i with text times %f nothing covers the warning on allergies at any step",
  async (width, height, text) => {
    if (text !== 1) growText(text);
    const audio = await learn(width, height, ["Less oil"]);
    const covered: Record<string, readonly string[]> = {};
    const look = (step: string) => {
      covered[step] = coveredRows(warningOnAllergies());
    };
    look("listen");
    await button(withoutWords).click();
    look("try");
    await tab("Less oil").click();
    await button(/^New letters/).click();
    look("new letters");
    await tab("Whole order").click();
    look("whole order");
    await button(withoutWords).click();
    for (const next of ["Now from English alone", "Once more"]) {
      const before = audio.started.length;
      await button("Play your whole order").click();
      for (const played of [1, 2]) {
        await expect.poll(() => audio.started).toHaveLength(before + played);
        audio.finish();
      }
      await expect.element(button(next)).toBeVisible();
      look(next);
      if (next !== "Once more") await button(next).click();
    }
    expect(Object.keys(covered)).toHaveLength(6);
    expect(Object.values(covered).flat()).toEqual([]);
  },
);

test("after the whole order the ring waits where Play starts, on the first line", async () => {
  const audio = await learn(390, 844, ["Less oil"]);
  await tab("Whole order").click();
  await button("Play your whole order").click();
  for (const played of [1, 2]) {
    await expect.poll(() => audio.started).toHaveLength(played);
    audio.finish();
  }
  await expect
    .poll(() =>
      slots("say-it-line").map((line) => line.querySelector('[data-slot="ring"]') !== null),
    )
    .toEqual([true, false]);
});

test("Show the words brings them back in one tap, and Play then leaves them there", async () => {
  const audio = await learn(390, 844, ["Less oil"]);
  await hearAll(audio, "Play this sentence");
  await button(withoutWords).click();
  await expect.poll(wordsShow).toBe(false);
  await button("Show the words").click();
  await expect.poll(wordsShow).toBe(true);
  await isOpen("The dish");
  await hearAll(audio, "Play this sentence");
  expect(wordsShow()).toBe(true);
  await expect.element(button(withoutWords)).toBeVisible();
});

test.each([[320, 568], [360, 740], ...phoneAndLaptop, [1024, 768]] as const)(
  "at %i x %i only the words go, and everything else stays in its place",
  async (width, height) => {
    const audio = await learn(width, height, ["Less oil"]);
    const before = places();
    await hearAll(audio, "Play this sentence");
    await button(withoutWords).click();
    await expect.poll(wordsShow).toBe(false);
    expect(places()).toEqual(before);
    expect(getComputedStyle(slot("word-meaning")).visibility).toBe("visible");
  },
);

test("Once more hides the words again, and Play keeps the focus", async () => {
  const audio = await learn(390, 844, []);
  expect(button("Whole order").elements()).toEqual([]);
  await sayAlone(audio);
  await expect.element(button("Show the vendor")).toBeVisible();
  await button("Once more").click();
  await expect.poll(wordsShow).toBe(false);
  await expect.element(button("Play this sentence")).toHaveFocus();
});

test("a voice that is stopped does not lead on, and another sentence ends it", async () => {
  const audio = await learn(390, 844, ["Less oil"]);
  await button("Play this sentence").click();
  await button("Play this sentence").click();
  expect(now()).toBe("Listen, and say it with the voice.");
  await button("Play this sentence").click();
  const { stops } = audio;
  await button("Less oil").click();
  await expect.poll(() => audio.stops).toBeGreaterThan(stops);
  await expect.element(button("Play this sentence")).toHaveAttribute("aria-pressed", "false");
});

test("on a phone Back leads from the vendor to the end of the practice, and then to the order where it was", async () => {
  const audio = await learn(390, 664, [], 120);
  await sayAlone(audio);
  await button("Show the vendor").click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  app.router.history.back();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(button("Once more")).toBeVisible();
  app.router.history.back();
  await expect.element(button("Learn to say it")).toHaveFocus();
  expect(window.scrollY).toBe(120);
});

test("on a laptop one Show the vendor stays, and Escape closes the practice before it leads to Food", async () => {
  await learn(1280, 800, ["Less oil"]);
  expect(button("Show the vendor").elements()).toHaveLength(1);
  await tab("Less oil").click();
  await button("Show the vendor").click();
  await expect.element(page.getByRole("dialog")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(tab("Less oil")).toHaveAttribute("aria-current", "true");
  await userEvent.keyboard("{Escape}");
  await expect.element(button("Learn to say it")).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("heading", { level: 1, name: "Food" })).toBeVisible();
});

test.each([
  [320, 568, 1],
  [390, 844, 1],
  [390, 844, 1.3],
  [1280, 720, 1],
])(
  "at %i x %i with text times %f every one of six sentences is in sight when it opens",
  async (width, height, text) => {
    if (text !== 1) growText(text);
    await learn(width, height, wishesOfFive);
    const row = slot("say-it-tabs");
    const tabs = [...row.querySelectorAll("button")];
    expect(tabs).toHaveLength(7);
    for (const one of tabs) {
      await userEvent.click(one);
      await expect.poll(() => one.getAttribute("aria-current")).toBe("true");
      await settle(row);
      const [box, around] = [boxOf(one), boxOf(row)];
      expect(box.left).toBeGreaterThanOrEqual(around.left);
      expect(box.right).toBeLessThanOrEqual(around.right);
    }
    expect(document.documentElement.scrollWidth).toBe(width);
    expect(slot("say-it").textContent.split(notEverything)).toHaveLength(2);
  },
);

test("with text twice as large no word on the buttons of the practice breaks", async () => {
  const audio = await learn(320, 640, ["Less oil"]);
  forceText(2);
  expect(brokenOnKeys()).toEqual([]);
  await tab("Whole order").click();
  await button(withoutWords).click();
  await button("Play your whole order").click();
  for (const played of [1, 2]) {
    await expect.poll(() => audio.started).toHaveLength(played);
    audio.finish();
  }
  await expect.element(button("Now from English alone")).toBeVisible();
  expect(brokenOnKeys()).toEqual([]);
});

test("on a laptop Play and the ways on stay in sight under a long order", async () => {
  const audio = await learn(1280, 720, wishesOfFive);
  await tab("Whole order").click();
  await button("Play your whole order").click();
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
});

test("on a laptop a wish that is added or taken out during the practice leaves the Learner in place", async () => {
  const audio = await learn(1280, 800, ["Less oil"]);
  await tab("Less oil").click();
  await hearAll(audio, "Play this sentence");
  await button(withoutWords).click();
  await button("Fried egg").click();
  await expect.element(tab("Fried egg")).toBeVisible();
  await isOpen("Less oil");
  expect(wordsShow()).toBe(false);
  await tab("Whole order").click();
  await button("Fried egg").first().click();
  await expect.element(tab("Fried egg")).not.toBeInTheDocument();
  await isOpen("Whole order");
  await tab("Less oil").click();
  await button("Less oil").first().click();
  await expect
    .element(page.getByRole("heading", { name: "Pad kra pao with minced pork" }))
    .toBeVisible();
});

test("a new letter opens the help of the sound intro, in place", async () => {
  await learn(390, 844, ["Less oil"]);
  await button("Less oil").click();
  const letters = button(/^New letters/);
  await letters.click();
  await expect
    .element(page.getByText("with your lips a little round.", { exact: false }))
    .toBeVisible();
  await expect.element(letters).toHaveAttribute("aria-expanded", "true");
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
  await button(play).click();
  await expect.poll(() => audio.started).toHaveLength(before + 1);
  audio.finish();
  await expect.element(button(play)).toHaveAttribute("aria-pressed", "false");
}

/** Goes through one sentence to its end. */
async function sayAlone(audio: FakeAudioPlayer): Promise<void> {
  await hearAll(audio, "Play this sentence");
  await button(withoutWords).click();
  await hearAll(audio, "Play this sentence");
}

function tab(name: string) {
  return page
    .getByRole("group", { name: "Your sentences" })
    .getByRole("button", { name, exact: true });
}

async function learn(width: number, height: number, wishes: readonly string[], scrolled = 0) {
  await page.viewport(width, height);
  app = await mountApp("/food", { content });
  await loadFonts();
  await page.getByRole("link", { name: /^Pad kra pao/ }).click();
  for (const name of wishes) await button(name).click();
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
