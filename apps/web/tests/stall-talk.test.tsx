import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { roundFrom } from "../src/features/stall/first-round.ts";
import { ball, largeWords, openTalk, title, voice, type Opened } from "./conversation-harness.tsx";
import { useRidePage } from "./ball-ride-harness.tsx";
import { act, glide } from "./build-up-harness.tsx";
import {
  boxOf,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  expectTextInside,
} from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const stall = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
if (stall === undefined) throw new Error("the library has no talk at the stall");
useRidePage([390, 844]);
afterEach(resetZoom);

const apart = 'section [data-glide$="-letters"], h1, header, [data-slot="key-caption"]';

const start = { part: "stall", key: "own-to-go" } as const;

test("the first line says where the Learner is, and hides its words until they are asked for", async () => {
  await open();
  await expect.element(page.getByText("You have just ordered an iced tea.")).toBeVisible();
  expect(title()).toBe("I’ll take it to go, please.");
  expect(largeWords()).toEqual([]);
  expect(voice()).toContain("Say it aloud, or press Play first.");
  expect(voice()).not.toContain("glàp");
  await page.getByRole("button", { name: "Show the first word" }).click();
  await expect.poll(largeWords).toEqual(["ao"]);
  expect(voice()).not.toContain("glàp");
  await page.getByRole("button", { name: "Show all the words" }).click();
  await expect.poll(largeWords).toContain("bâan");
  await page.getByRole("button", { name: "Hide the words" }).click();
  await expect.poll(largeWords).toEqual([]);
  await expect.element(page.getByRole("button", { name: "Show the first word" })).toBeVisible();
});

test("the note goes along with the sound, and the first line explains the polite word", async () => {
  const { audio, motion } = await open();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect.element(page.getByText("Listen and compare.").first()).toBeVisible();
  await glide(motion, 400);
  expect(audio.started).toEqual([stall?.lines.toGo.lines.male.clip?.url]);
  await hearAll({ audio, motion });
  await expect
    .element(page.getByText(/^Say it once more, or go on\. Women usually say kâ/).first())
    .toBeVisible();
});

test("a woman reads why kâ becomes ká in her first question", async () => {
  const { audio, motion } = await openTalk({ part: "stall", key: "own-ask-price" }, stall, {
    voice: "female",
  });
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await glide(motion, 400);
  await hearAll({ audio, motion });
  await expect.element(page.getByText(/In a question, kâ becomes ká\.$/).first()).toBeVisible();
});

test("on the lowest phone the note is in sight once the line was heard, and the next line is at the top", async () => {
  await page.viewport(320, 568);
  const { audio, motion } = await open();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await glide(motion, 400);
  await hearAll({ audio, motion });
  const player = document.querySelector('[data-slot="conversation-player"]');
  await expect.poll(noteBottom).toBeLessThanOrEqual(player?.getBoundingClientRect().top ?? 0);
  await next();
  await expect.poll(() => window.scrollY).toBe(0);
});

test("the seller is heard before the English shows, and then stands small over the next line", async () => {
  const { audio, motion } = await open();
  await next();
  await glide(motion, 1500);
  expect(title()).toBe("Listen to the seller.");
  expect(audio.started.at(-1)).toBe(stall?.lines.wait.lines.female.clip?.url);
  await act(() => audio.finish());
  await expect.poll(title).toBe("Wait a moment, please.");
  await glide(motion, 400);
  await next();
  await glide(motion, 1500);
  await expect.element(page.getByRole("button", { name: /Seller: Wait a moment/ })).toBeVisible();
  expect(title()).toBe("How much is this?");
  await expect
    .element(page.getByText("Your tea is ready. Ask the price aloud.").first())
    .toBeVisible();
  expect(ball().isSeen).toBe(true);
});

test.each([
  [1024, 600],
  [1280, 633],
  [1280, 720],
  [1440, 800],
  [1440, 900],
])("a laptop of %i x %i shows each own line whole, with what to do", async (width, height) => {
  await page.viewport(width, height);
  const opened = await open(true);
  for (let line = 0; line < 4; line += 1) {
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(height);
    const player = document.querySelector('[data-slot="conversation-player"]');
    const words = page.getByRole("button", { name: /^Show the/ }).element();
    expect(boxOf(words).bottom).toBeLessThanOrEqual(player?.getBoundingClientRect().top ?? 0);
    if (line === 3) break;
    await goOn(opened);
    await goOn(opened);
  }
});

test("the seller takes no card, the page says that this is usual, and the last line says that the Learner pays in cash", async () => {
  expect(stall?.lines.onlyCash.meaning).toBe("I only take cash.");
  const opened = await openTalk({ part: "stall", key: "own-ask-to-pay" }, stall);
  await goOn(opened);
  await expect.element(cashAdvice()).not.toBeInTheDocument();
  await hearAll(opened);
  await expect.element(cashAdvice()).toBeVisible();
  await next();
  await glide(opened.motion, 1500);
  await expect.element(cashAdvice()).not.toBeInTheDocument();
  await expect.element(page.getByText("You pay in cash. Thank the seller.").first()).toBeVisible();
});

test.for([
  { width: 320, height: 568, zoom: 1 },
  { width: 320, height: 640, zoom: 2 },
  { width: 390, height: 844, zoom: 1 },
  { width: 1280, height: 720, zoom: 1 },
  { width: 1280, height: 720, zoom: 2 },
])("the sentence on cash fits at $width x $height with text at $zoom", async (room) => {
  await page.viewport(room.width, room.height);
  if (room.zoom > 1) await zoomText(room.zoom);
  const isWide = room.width >= 1024;
  const opened = await openTalk({ part: "stall", key: "own-ask-to-pay" }, stall, { isWide });
  await goOn(opened);
  await hearAll(opened);
  await expect.element(cashAdvice()).toBeVisible();
  const main = page.getByRole("main").element();
  expectTextInside(main);
  expectNoOverlap([...main.querySelectorAll(apart)]);
  cashAdvice().element().scrollIntoView({ block: "center" });
  const player = document.querySelector('[data-slot="conversation-player"]');
  expect(boxOf(cashAdvice().element()).bottom).toBeLessThanOrEqual(
    player?.getBoundingClientRect().top ?? 0,
  );
});

test("the talk has eight lines and ends on the four of the Learner, which play", async () => {
  const opened = await open();
  const titles = await playAll(opened);
  expect(titles).toEqual([
    "I’ll take it to go, please.",
    "Listen to the seller.",
    "How much is this?",
    "Listen to the seller.",
    "Can I pay by card?",
    "Listen to the seller.",
    "Thank you.",
    "Listen to the seller.",
  ]);
  expect(title()).toBe("Your tea is paid for.");
  await expect.element(page.getByText("AI voice")).toBeVisible();
  const rows = page.getByRole("button", { name: /^Play\. / });
  expect(rows.all()).toHaveLength(4);
  await page.getByRole("button", { name: /^Play\. How much is this/ }).click();
  await glide(opened.motion, 1500);
  expect(opened.audio.started.at(-1)).toBe(stall?.lines.askPrice.lines.male.clip?.url);
  await page.getByRole("button", { name: "Say it all again" }).click();
  await glide(opened.motion, 1500);
  expect(title()).toBe("I’ll take it to go, please.");
  await playAll(opened);
  await page.getByRole("button", { name: "Done" }).click();
  expect(opened.log).toEqual(["home"]);
});

test("the Learner picks the price by ear, and only then reads it", async () => {
  const { audio, motion } = await openPrice();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await glide(motion, 400);
  expect(audio.started).toEqual([stall?.prices[0].card.lines.female.clip?.url]);
  const twenty = page.getByRole("button", { name: "20 baht" });
  await twenty.click({ force: true });
  expect(title()).toBe("Listen to the seller.");
  await hearAll({ audio, motion });
  expect(title()).toBe("What is the price?");
  expect(voice()).toContain("Your turn: What is the price?");
  expect(document.querySelector('[data-slot="trail"]')?.innerHTML).not.toMatch(/baht/);
  expect(largeWords()).toEqual([]);
  expect(voice()).toContain("Choose the price you hear.");
  expect(voice()).not.toMatch(/baht|yîi/);
  await expect.element(page.getByRole("button", { name: /^Next/ })).not.toBeInTheDocument();
  await twenty.click();
  await expect.poll(title).toBe("Twenty baht.");
  await expect.element(page.getByText("Right.").first()).toBeVisible();
  await expect.element(page.getByRole("button", { name: /^Next/ })).toHaveFocus();
});

test("a wrong price is corrected, and the talk goes on", async () => {
  const { audio, motion } = await openPrice();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await glide(motion, 400);
  await hearAll({ audio, motion });
  await page.getByRole("button", { name: "50 baht" }).click();
  await expect.poll(title).toBe("Twenty baht.");
  await expect.element(page.getByText("Not quite. You picked 50 baht.").first()).toBeVisible();
  await page.getByRole("button", { name: "Try another price" }).click();
  await glide(motion, 400);
  expect(title()).toBe("Listen to the seller.");
  expect(audio.started.at(-1)).toBe(stall?.prices[1]?.card.lines.female.clip?.url);
  await hearAll({ audio, motion });
  await page.getByRole("button", { name: "50 baht" }).click();
  await expect.poll(title).toBe("Fifty baht.");
  await expect
    .element(page.getByRole("button", { name: "Try another price" }))
    .not.toBeInTheDocument();
  await next();
  await expect.poll(title).toBe("Can I pay by card?");
});

test("before the pick every price is one plain stroke of the same size, and then its curves come", async () => {
  const { audio, motion } = await openPrice();
  const seen: unknown[] = [];
  for (const baht of [20, 50, 100]) {
    if (baht === 20) await page.getByRole("button", { name: "Play", exact: true }).click();
    else await page.getByRole("button", { name: "Try another price" }).click();
    await glide(motion, 400);
    await hearAll({ audio, motion });
    await expect.poll(title).toBe("What is the price?");
    const { width, height } = boxOf(largeLine());
    seen.push([largeStrokes(), width, height]);
    await page.getByRole("button", { name: `${baht === 20 ? 50 : 20} baht` }).click();
    await expect.poll(largeStrokes).not.toEqual(["text-stroke-locked"]);
  }
  const [first] = seen;
  expect(first).toEqual([["text-stroke-locked"], expect.any(Number), expect.any(Number)]);
  expect(seen).toEqual([first, first, first]);
});

test("on a desktop the numbers pick a price", async () => {
  await page.viewport(1280, 720);
  const { audio, motion } = await openPrice(true);
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await glide(motion, 400);
  await hearAll({ audio, motion });
  await userEvent.keyboard("1");
  await expect.poll(title).toBe("Twenty baht.");
});

test("on a desktop Space plays the line also while Next has the focus", async () => {
  await page.viewport(1280, 720);
  const { audio, motion } = await open(true);
  await expect.element(page.getByRole("button", { name: /^Next/ })).toHaveFocus();
  await userEvent.keyboard(" ");
  await glide(motion, 400);
  expect(title()).toBe("I’ll take it to go, please.");
  expect(audio.started).toEqual([stall?.lines.toGo.lines.male.clip?.url]);
});

test("on the lowest phone the note and the bar with Back and Skip are both in sight when the seller has spoken", async () => {
  await page.viewport(320, 568);
  const { audio, motion } = await open();
  await next();
  await glide(motion, 1500);
  await hearAll({ audio, motion });
  await expect.element(page.getByText("After ná, women say ká.").first()).toBeVisible();
  const player = document.querySelector('[data-slot="conversation-player"]');
  await expect.poll(noteBottom).toBeLessThanOrEqual(player?.getBoundingClientRect().top ?? 0);
  expect(window.scrollY).toBeGreaterThan(0);
  for (const name of ["Back", "Skip"]) {
    expect(boxOf(page.getByRole("button", { name }).element()).top).toBeGreaterThanOrEqual(0);
  }
});

test("a talk can begin with every price, and its first line gives none of them away", async () => {
  const rounds = [0, 0.4, 0.99].map((random) => roundFrom(() => random, stall));
  expect(rounds).toEqual([0, 1, 2]);
  const pages: (string | undefined)[] = [];
  for (const firstRound of rounds) {
    await openTalk(start, stall, { firstRound });
    pages.push([...document.querySelectorAll("main")].at(-1)?.innerHTML);
  }
  expect(pages[0]).toContain("I’ll take it to go, please.");
  expect(new Set(pages).size).toBe(1);
});

test("the next talk has another price", async () => {
  const opened = await open();
  await playAll(opened);
  await page.getByRole("button", { name: "Say it all again" }).click();
  await glide(opened.motion, 1500);
  for (let line = 0; line < 3; line += 1) await goOn(opened);
  expect(opened.audio.started.at(-1)).toBe(stall?.prices[1]?.card.lines.female.clip?.url);
});

test.each([
  [320, 568, false, 8],
  [390, 664, false, 1],
  [390, 844, false, 1],
  [1024, 768, true, 1],
  [1440, 900, true, 1],
])(
  "at %i x %i each own line is whole and over the player, and its title does not jump",
  async (width, height, isWide, mostJump) => {
    await page.viewport(width, height);
    const opened = await open(isWide);
    const tops: number[] = [];
    const lefts: number[] = [];
    for (let line = 0; line < 4; line += 1) {
      const { top, left } = boxOf(page.getByRole("heading", { level: 1 }).element());
      tops.push(top);
      lefts.push(left);
      const strokes = [...document.querySelectorAll('main section [data-slot="tone-stroke"]')];
      const player = document.querySelector('[data-slot="conversation-player"]');
      const lowest = Math.max(...strokes.map((stroke) => boxOf(stroke).bottom));
      expect(lowest).toBeLessThanOrEqual(player?.getBoundingClientRect().top ?? 0);
      expect(new Set(strokes.map((stroke) => boxOf(stroke).top)).size).toBe(1);
      if (line === 3) break;
      await goOn(opened);
      await goOn(opened);
    }
    expect(Math.max(...tops) - Math.min(...tops)).toBeLessThanOrEqual(mostJump);
    expect(isWide ? Math.max(...lefts) - Math.min(...lefts) : 0).toBeLessThanOrEqual(1);
  },
);

test("Back on the first line and Skip leave the talk", async () => {
  const { log } = await open();
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Skip" }).click();
  expect(log).toEqual(["left", "skipped"]);
});

test.each([
  [320, 568, false],
  [390, 664, false],
  [390, 844, false],
  [1024, 768, true],
  [1440, 900, true],
])("at %i x %i every page of the talk fits and can be read", async (width, height, isWide) => {
  await page.viewport(width, height);
  const opened = await open(isWide);
  for (let line = 0; line <= 8; line += 1) {
    const main = page.getByRole("main").element();
    expectTextInside(main);
    expectNoOverlap([...main.querySelectorAll(apart)]);
    expectReadable(main, "h1, [data-glide$='-letters'], [data-glide$='-letters'] *");
    expectTargets(main);
    if (line === 8) break;
    await hearAll(opened);
    if (line === 3) {
      expectNoOverlap([...main.querySelectorAll(apart)]);
      expectReadable(main, "h1, [data-glide$='-letters'], [data-glide$='-letters'] *");
      expectTargets(main);
      await pick(20);
    }
    await next();
    await glide(opened.motion, 1500);
  }
  expect(title()).toBe("Your tea is paid for.");
});

function cashAdvice() {
  return page.getByText("Many small stalls take no cards, so carry some cash.").first();
}

function openPrice(isWide = false): Promise<Opened> {
  return openTalk({ part: "stall", key: "price" }, stall, { isWide });
}

function open(isWide = false): Promise<Opened> {
  return openTalk(start, stall, { isWide });
}

async function playAll({ audio, motion }: Opened): Promise<readonly string[]> {
  const titles: string[] = [];
  for (let line = 0; line < 8; line += 1) {
    titles.push(title() ?? "");
    await hearAll({ audio, motion });
    if (line === 3) await pick(20);
    await next();
    await glide(motion, 1500);
  }
  return titles;
}

async function goOn(opened: Opened): Promise<void> {
  await hearAll(opened);
  if (document.querySelector('[data-glide="answers-price"]') !== null) await pick(20);
  await next();
  await glide(opened.motion, 1500);
}

/** Lets the clip end, and Next rest for a moment, as it does after each clip. */
async function hearAll({ audio, motion }: Pick<Opened, "audio" | "motion">): Promise<void> {
  await act(() => audio.finish());
  await glide(motion, 400);
}

async function pick(baht: number): Promise<void> {
  await page.getByRole("button", { name: new RegExp(`^${baht} baht`) }).click();
  await expect.element(page.getByRole("button", { name: /^Next/ })).toBeVisible();
}

async function next(): Promise<void> {
  await page.getByRole("button", { name: /^Next/ }).click();
}

function noteBottom(): number | undefined {
  return document.querySelector("#conversation-note")?.getBoundingClientRect().bottom;
}

function largeLine(): Element {
  const line = document.querySelector('[data-line="stall-price"]');
  if (line === null) throw new Error("the price has no line");
  return line;
}

/** The colour of each large stroke of the price. */
function largeStrokes(): (string | undefined)[] {
  return [...largeLine().querySelectorAll('[data-slot="tone-stroke"]')].map((stroke) =>
    [...stroke.classList].find((name) => name.startsWith("text-")),
  );
}
