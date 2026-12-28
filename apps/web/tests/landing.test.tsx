import { parseStudioPack } from "@streetthai/content";
import frozenTalk from "../../../src/content/fixtures/first-conversation.json";
import { afterEach, beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { hyphensIn } from "./hyphens.ts";
import {
  explainedContent,
  landingContent,
  mountLanding,
  useLandingStyles,
} from "./landing-harness.tsx";
import {
  boxOf,
  expectReadable,
  expectTargets,
  framesPassed,
  pressButton,
  type Box,
} from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

useLandingStyles();

beforeEach(async () => {
  await page.viewport(414, 896);
});

afterEach(async () => {
  document.documentElement.classList.remove("dark");
  await resetZoom();
});

const kráp = page.getByRole("button", { name: "kráp", exact: true });
const kâ = page.getByRole("button", { name: "kâ", exact: true });
const play = page.getByRole("button", { name: "Play: Not spicy, please." });
const start = page.getByRole("button", { name: "Start" });
const { male, female } = landingContent.phrase.lines;

const windows = [
  { size: [390, 844], before: 51, kráp: 51, kâ: 60 },
  { size: [360, 740], before: 44, kráp: 46.5, kâ: 55 },
  { size: [700, 900], before: 64.3, kráp: 64.3, kâ: 72 },
  { size: [1024, 720], before: 68, kráp: 106, kâ: 106 },
  { size: [1280, 720], before: 88, kráp: 106, kâ: 106 },
  { size: [1280, 800], before: 88, kráp: 126, kâ: 126 },
  { size: [1440, 720], before: 108, kráp: 106, kâ: 106 },
  { size: [1440, 900], before: 108, kráp: 126, kâ: 126 },
] as const;

for (const { size, ...words } of windows) {
  test(`in a window of ${size.join(" by ")} the words have their size and nothing scrolls`, async () => {
    await page.viewport(size[0], size[1]);
    const { time } = mountLanding();
    await expect.element(kráp).toBeVisible();
    expect(wordSize()).toBeCloseTo(words.before, -0.3);
    expectWholePage();
    await pressButton(kráp);
    await time.pass(1000);
    expect(wordSize()).toBeCloseTo(words.kráp, -0.3);
    expectWholePage();
    await pressButton(kâ);
    await time.pass(1000);
    expect(wordSize()).toBeCloseTo(words.kâ, -0.3);
    expectWholePage();
  });
}

test.each([360, 390, 1280])(
  "at %i px the hyphens of the large words stand between their syllables",
  async (width) => {
    await page.viewport(width, 844);
    const hello = frozenTalk
      .flatMap((pack) => parseStudioPack(pack).phrases)
      .find(({ id }) => id === "hello");
    const phrase = { ...landingContent.phrase, ...hello };
    mountLanding({ voice: "male", content: { ...landingContent, phrase } });
    await expect.element(start).toBeVisible();
    const word = document.querySelector('[data-glide="word-0"]');
    expect(hyphensIn(word)).toEqual(["in the middle", "in the middle"]);
  },
);

test("before the choice the page says what it is, how many phrases are free, and has no Start", async () => {
  await page.viewport(390, 844);
  mountLanding();
  await expect
    .element(page.getByRole("heading", { level: 1 }))
    .toHaveTextContent("Speak everyday Thai");
  await expect.element(page.getByText(/The first 15 are free\.$/)).toBeVisible();
  await expect.element(page.getByRole("group", { name: "Choose your polite word" })).toBeVisible();
  await expect.element(page.getByText("mâi pèt, then your polite word.")).toBeInTheDocument();
  await expect.element(start).not.toBeInTheDocument();
  await expect.element(play).not.toBeInTheDocument();
});

test("a press on a card starts the clip without sound, and it sounds when the words stand still", async () => {
  await page.viewport(390, 844);
  const { audio, chosen, time } = mountLanding();
  await kâ.click();
  expect(chosen).toEqual(["female"]);
  expect(audio.silent).toBe(female.clip?.url);
  await time.pass(519);
  expect(audio.started).toEqual([]);
  expect(ring()).toBeNull();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await time.pass(1);
  expect(audio.started).toEqual([female.clip?.url]);
  expect(ring()).not.toBeNull();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
});

test("Start takes no press until 740 ms, and the focus goes to Play", async () => {
  await page.viewport(390, 844);
  const { started, time } = mountLanding();
  await kráp.click();
  await time.pass(300);
  await expect.element(play).toHaveFocus();
  await time.pass(439);
  expect(startBlock().inert).toBe(true);
  await time.pass(1);
  expect(startBlock().inert).toBe(false);
  await start.click();
  expect(started).toHaveLength(1);
});

test("Play before the clip starts shows Stop, that Stop cancels it, and a third press asks again", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding();
  await kráp.click();
  await time.pass(300);
  await play.click();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toEqual([]);
  await play.click();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  expect(audio.silent).toBeUndefined();
  await play.click();
  expect(audio.silent).toBe(male.clip?.url);
  await time.pass(220);
  expect(audio.started).toEqual([male.clip?.url]);
});

test("a clip that was cancelled stays silent, and the words finish their way", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding();
  await pressButton(kráp);
  await time.pass(300);
  await pressButton(play);
  await pressButton(play);
  await time.pass(1000);
  expect(audio.started).toEqual([]);
  expect(ring()).not.toBeNull();
  await pressButton(play);
  expect(audio.started).toEqual([male.clip?.url]);
});

test("the second half of a double tap does not press the switch", async () => {
  await page.viewport(390, 844);
  const at = centreOf(await switchPlace("female"));
  const { chosen, time } = mountLanding();
  await expect.element(kráp).toBeVisible();
  pressAt(kráp.element(), at);
  for (const wait of [350, 150]) {
    await time.pass(wait);
    pressAt(kâ.element(), at);
    expect(chosen).toEqual(["male"]);
  }
  await time.pass(70);
  pressAt(kâ.element(), at);
  expect(chosen).toEqual(["male", "female"]);
});

test("a press on the switch away from the first one counts at once", async () => {
  await page.viewport(390, 844);
  const { chosen, time } = mountLanding();
  await kráp.click();
  await time.pass(300);
  await kâ.click();
  expect(chosen).toEqual(["male", "female"]);
});

test("a change stops the clip and hides the ring at once, and plays the other word at 400 ms", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding();
  await pressButton(kráp);
  await time.pass(1000);
  await pressButton(kâ);
  expect(audio.silent).toBe(female.clip?.url);
  await expect.poll(ring).toBeNull();
  await time.pass(399);
  expect(audio.started).toEqual([male.clip?.url]);
  await time.pass(1);
  expect(audio.started).toEqual([male.clip?.url, female.clip?.url]);
  expect(ring()).not.toBeNull();
});

test("a change does not move the time of Start, and only the last word plays", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding();
  await pressButton(kráp);
  await time.pass(450);
  await pressButton(kâ);
  await time.pass(290);
  expect(startBlock().inert).toBe(false);
  await time.pass(110);
  expect(audio.started).toEqual([female.clip?.url]);
});

test("a choice that waits for the device moves nothing, and then counts from its answer", async () => {
  await page.viewport(390, 844);
  const { answer, audio, chosen, time } = mountLanding({ waits: true });
  await pressButton(kâ);
  expect(chosen).toEqual(["female"]);
  expect(audio.silent).toBe(female.clip?.url);
  await time.pass(700);
  await expect.element(page.getByText("Choose your polite word")).toBeVisible();
  answer("female");
  await expect.element(play).toBeInTheDocument();
  await time.pass(519);
  expect(audio.started).toEqual([]);
  await time.pass(1);
  expect(audio.started).toEqual([female.clip?.url]);
});

test("a word that comes from another tab moves in without a sound", async () => {
  await page.viewport(390, 844);
  const { answer, audio, time } = mountLanding();
  await expect.element(kráp).toBeVisible();
  answer("female");
  await expect.element(play).toBeInTheDocument();
  await time.pass(1000);
  expect(audio.started).toEqual([]);
  expect(ring()).not.toBeNull();
});

test("what was pressed before the app ran acts as soon as it runs", async () => {
  await page.viewport(390, 844);
  const { chosen } = mountLanding({ early: "female" });
  await expect.poll(() => chosen).toEqual(["female"]);
  const { started } = mountLanding({ voice: "male", early: "start" });
  await expect.poll(() => started).toHaveLength(1);
});

test("a page that opens with a chosen word stands still and silent, and Start works at once", async () => {
  await page.viewport(390, 844);
  const { audio, started } = mountLanding({ voice: "female" });
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Not spicy, please" }))
    .toBeVisible();
  expect(ring()).not.toBeNull();
  expect(audio.prepared).toEqual([]);
  await pressButton(start);
  expect(started).toHaveLength(1);
});

test("when the browser refuses the sound, Play stands ready", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding();
  await pressButton(kráp);
  await time.pass(1000);
  audio.fail(new DOMException("no", "NotAllowedError"));
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
});

test("when the clip does not load, the page says so and Start works", async () => {
  await page.viewport(390, 844);
  const { audio, started, time } = mountLanding();
  await pressButton(kráp);
  await time.pass(1000);
  audio.fail(new ClipPlaybackError("clip"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  expect(page.getByRole("status").element().textContent).toBe("");
  await pressButton(start);
  expect(started).toHaveLength(1);
});

test("the line is read aloud after the clip, not over it", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding();
  await pressButton(kráp);
  await time.pass(1000);
  const status = page.getByRole("status");
  expect(status.element().textContent).toBe("");
  audio.finish();
  await expect.element(status).toHaveTextContent("Not spicy, please. mâi pèt kráp.");
  await pressButton(kâ);
  await time.pass(399);
  expect(status.element().textContent).toBe("");
  await time.pass(1);
  expect(audio.started).toEqual([male.clip?.url, female.clip?.url]);
  expect(status.element().textContent).toBe("");
  audio.finish();
  await expect.element(status).toHaveTextContent("Not spicy, please. mâi pèt kâ.");
});

test("a page that opens with a chosen word gives its line to a screen reader without announcing it", async () => {
  mountLanding({ voice: "female" });
  await expect.element(page.getByText("Not spicy, please. mâi pèt kâ.")).toBeInTheDocument();
  expect(page.getByRole("status").element().textContent).toBe("");
});

test("1 and 2 choose, Space plays, and Enter does not start", async () => {
  await page.viewport(1280, 800);
  const { audio, chosen, started, time } = mountLanding();
  await expect.element(kráp).toBeVisible();
  await userEvent.keyboard("2");
  expect(chosen).toEqual(["female"]);
  await time.pass(1000);
  expect(audio.started).toHaveLength(1);
  await userEvent.keyboard(" ");
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await userEvent.keyboard("1");
  expect(chosen).toEqual(["female", "male"]);
  await userEvent.keyboard("1");
  expect(chosen).toEqual(["female", "male"]);
  await time.pass(400);
  expect(audio.started).toEqual([female.clip?.url, male.clip?.url]);
  audio.finish();
  document.body.focus();
  await userEvent.keyboard("{Enter}");
  expect(started).toEqual([]);
});

test("Space on the chosen word of the switch plays the line", async () => {
  await page.viewport(1280, 800);
  const { audio } = mountLanding({ voice: "male" });
  await expect.element(kráp).toBeVisible();
  const chosenWord = kráp.element();
  if (!(chosenWord instanceof HTMLElement)) throw new Error("the word is not a control");
  chosenWord.focus();
  await userEvent.keyboard(" ");
  await expect.poll(() => audio.started).toEqual([male.clip?.url]);
});

test("with reduced motion everything stands at once, and Start is seen at 440 ms", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding({ isReduced: true });
  await pressButton(kráp);
  await time.pass(0);
  expect(audio.started).toEqual([male.clip?.url]);
  expect(ring()).not.toBeNull();
  expect(getComputedStyle(startBlock()).visibility).toBe("hidden");
  await time.pass(440);
  expect(getComputedStyle(startBlock()).visibility).toBe("visible");
  expect(startBlock().inert).toBe(true);
  await time.pass(300);
  expect(startBlock().inert).toBe(false);
});

test("in-the-tap: the clip sounds at once, and the ball waits until the words stand still", async () => {
  await page.viewport(390, 844);
  const { audio, time } = mountLanding({ soundStarts: "in-the-tap" });
  await pressButton(kráp);
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toEqual([male.clip?.url]);
  audio.setClipTime({ position: 0.2, length: 2 });
  await time.pass(519);
  expect(ball()).toBe(false);
  await time.pass(1);
  await framesPassed();
  audio.setClipTime({ position: 0.6, length: 2 });
  await expect.poll(ball).toBe(true);
});

for (const theme of ["light", "dark"] as const) {
  for (const size of [
    [360, 740],
    [1280, 800],
  ] as const) {
    test(`${theme}, ${size[0]} wide: every text can be read and every control can be hit`, async () => {
      document.documentElement.classList.toggle("dark", theme === "dark");
      await page.viewport(size[0], size[1]);
      const { time } = mountLanding();
      await expect.element(kráp).toBeVisible();
      expectReadable(landing(), "h1, [data-glide]");
      expectVisibleTargets();
      await pressButton(kráp);
      await time.pass(1000);
      expectReadable(landing(), "h1, [data-glide]");
      expectVisibleTargets();
    });
  }
}

test("at 200% text nothing is cut off at the sides", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding();
  await expect.element(kráp).toBeVisible();
  await zoomText(2);
  expectInsideWindow();
  await pressButton(kráp);
  await time.pass(1000);
  expectInsideWindow();
});

test("the chosen word leaves its card sideways, goes up from 100 ms, and stands still at 520 ms", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding();
  await expect.element(kráp).toBeVisible();
  const from = seenAt("polite-male");
  const line = seenAt("word-0");
  await pressButton(kráp);
  await time.pass(0);
  expect(seenAt("polite-male").x).toBeCloseTo(from.x, 0);
  expect(seenAt("polite-male").y).toBeCloseTo(from.y, 0);
  expect(seenAt("word-0").y).toBeCloseTo(line.y, 0);
  await time.pass(95);
  expect(seenAt("polite-male").x).toBeGreaterThan(from.x + 40);
  expect(seenAt("polite-male").y).toBeCloseTo(from.y, 0);
  await time.pass(225);
  const late = seenAt("polite-male");
  await time.pass(200);
  const still = seenAt("polite-male");
  expect(late.y).toBeGreaterThan(still.y);
  expect(late.y).toBeLessThan(from.y - 100);
  await time.pass(1000);
  expect(seenAt("polite-male")).toEqual(still);
  expect(still.y).toBeCloseTo(seenAt("word-0").y, 0);
});

test("the chosen word is there once while its card fades, and the copies go away", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding();
  await pressButton(kráp);
  await time.pass(45);
  const seen = [...landing().querySelectorAll<HTMLElement>('[data-glide="polite-male"]')];
  expect(seen.filter((word) => getComputedStyle(word).visibility === "visible")).toHaveLength(1);
  const layer = landing().querySelector<HTMLElement>("[inert][aria-hidden]");
  expect(layer?.childElementCount).toBeGreaterThan(0);
  await time.pass(50);
  expect(layer?.childElementCount).toBe(0);
});

test("a change in the middle of a glide goes on from the places things have", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding();
  await pressButton(kráp);
  await time.pass(1000);
  await pressButton(kâ);
  await time.pass(150);
  const before = seenAt("word-1");
  await pressButton(kráp);
  await time.pass(0);
  const after = seenAt("word-1");
  expect(jumpBetween(before, after)).toBeLessThan(1);
  await time.pass(20);
  expect(seenAt("word-1").width).toBeGreaterThanOrEqual(after.width - 0.5);
});

test("a word that is replaced while it moves fades where it is", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding();
  await pressButton(kráp);
  await time.pass(190);
  const before = seenAt("polite-male");
  const other = page.getByRole("group", { name: "Your polite word" }).getByRole("button");
  pressAt(other.nth(1).element(), { x: 0, y: 0 });
  await time.pass(0);
  const after = seenAt("polite-male");
  expect(jumpBetween(before, after)).toBeLessThan(1);
});

test("a second choice while the first page still fades does not bring that page back", async () => {
  await page.viewport(1280, 800);
  const { time } = mountLanding();
  await expect.element(kráp).toBeVisible();
  await userEvent.keyboard("1");
  await time.pass(70);
  await userEvent.keyboard("2");
  await time.pass(0);
  const headlines = [...landing().querySelectorAll<HTMLElement>("h1")].filter(
    ({ textContent }) => textContent === "Speak everyday Thai",
  );
  expect(headlines).toHaveLength(1);
  for (const headline of headlines) {
    const copy = headline.closest("[data-leaves]");
    expect(copy && Number(getComputedStyle(copy).opacity)).toBeLessThan(0.5);
  }
});

test("a word that is replaced while it appears does not flash", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding({ voice: "male" });
  await pressButton(kâ);
  await time.pass(170);
  const before = strengthOf("polite-female");
  expect(before).toBeLessThan(0.5);
  await pressButton(kráp);
  await time.pass(0);
  expect(strengthOf("polite-female")).toBeCloseTo(before, 2);
});

test("a change before 400 ms does not move the fade of polite word", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding();
  await pressButton(kráp);
  await time.pass(300);
  expect(strengthOf("meaning-polite")).toBe(0);
  await page.getByRole("group", { name: "Your polite word" }).getByRole("button").nth(1).click();
  await time.pass(50);
  expect(strengthOf("meaning-polite")).toBe(0);
  await time.pass(200);
  expect(strengthOf("meaning-polite")).toBe(1);
});

test("a page that was scrolled returns to the top, and nothing jumps", async () => {
  await page.viewport(390, 600);
  const { time } = mountLanding();
  await expect.element(kráp).toBeVisible();
  window.scrollTo(0, document.documentElement.scrollHeight);
  await framesPassed();
  expect(window.scrollY).toBeGreaterThan(50);
  const [word, logo] = [seenAt("word-0"), seenAt("logo")];
  pressAt(kráp.element(), centreOf(boxOf(kráp.element())));
  await time.pass(0);
  expect(window.scrollY).toBe(0);
  expect(seenAt("word-0").y).toBeCloseTo(word.y, 0);
  expect(seenAt("logo").y).toBeCloseTo(logo.y, 0);
  await time.pass(520);
  expect(seenAt("logo").y).toBeGreaterThanOrEqual(0);
});

test("the content's own meanings stand under the words, in both states", async () => {
  await page.viewport(390, 844);
  const { time } = mountLanding({ content: explainedContent });
  await expect.element(page.getByText("spicy", { exact: true })).toBeVisible();
  expect(seenAt("meaning-1").x).toBeCloseTo(seenAt("word-1").x, 0);
  await pressButton(kâ);
  await time.pass(1000);
  expect(seenAt("meaning-polite").x).toBeCloseTo(seenAt("polite-female").x, 0);
  expect(seenAt("meaning-1").y).toBeCloseTo(seenAt("meaning-polite").y, 0);
  expectWholePage();
});

function seenAt(name: string): Box {
  return boxOf(partInSight(name));
}

/** In px. Letters of another size are not wider by exactly the same share, so it is seldom 0. */
function jumpBetween(before: Box, after: Box): number {
  return Math.max(
    Math.abs(after.x - before.x),
    Math.abs(after.y - before.y),
    Math.abs(after.width - before.width),
  );
}

function strengthOf(name: string): number {
  return Number(getComputedStyle(partInSight(name)).opacity);
}

function partInSight(name: string): HTMLElement {
  const parts = [...landing().querySelectorAll<HTMLElement>(`[data-glide="${name}"]`)];
  const part = parts.find((each) => getComputedStyle(each).visibility === "visible");
  if (part === undefined) throw new Error(`${name} is not in sight`);
  return part;
}

function landing(): HTMLElement {
  const found = document.querySelector<HTMLElement>('[data-slot="landing"]');
  if (found === null) throw new Error("the landing page is not there");
  return found;
}

function expectInsideWindow(): void {
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  for (const part of landing().querySelectorAll<HTMLElement>(
    "h1, h2, p:not(.sr-only), a, button",
  )) {
    if (part.offsetWidth === 0) continue;
    const { left, right } = boxOf(part);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(window.innerWidth);
    expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth + 1);
    const { fontSize, lineHeight } = getComputedStyle(part);
    expect(Number.parseFloat(lineHeight)).toBeGreaterThan(Number.parseFloat(fontSize));
  }
}

/** Leaves out the links that only the other layout shows. */
function expectVisibleTargets(): void {
  const parts = [...landing().querySelectorAll<HTMLElement>("nav, div, header")];
  const smallest = parts.filter((part) => part.offsetWidth > 0 && !hasHidden(part));
  for (const part of smallest) expectTargets(part);
}

function hasHidden(part: HTMLElement): boolean {
  return [...part.querySelectorAll<HTMLElement>("a, button")].some(
    ({ offsetWidth }) => offsetWidth === 0,
  );
}

function wordSize(): number {
  const line = document.querySelector('[data-slot="landing-line"]');
  if (line === null) throw new Error("the line is not there");
  return Number.parseFloat(getComputedStyle(line).fontSize);
}

function expectWholePage(): void {
  const { scrollHeight, scrollWidth } = document.documentElement;
  expect(scrollHeight).toBeLessThanOrEqual(window.innerHeight);
  expect(scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}

function ring(): Element | null {
  return document.querySelector('[data-slot="ring"]');
}

function ball(): boolean {
  const found = document.querySelector('[data-slot="ball"]');
  return found !== null && getComputedStyle(found).display !== "none";
}

function startBlock(): HTMLElement {
  const block = document
    .querySelector('[data-early="start"]')
    ?.closest<HTMLElement>("[data-enters]");
  if (block === null || block === undefined) throw new Error("Start is not there");
  return block;
}

/** Where the switch will show a word, on a page of its own. */
async function switchPlace(voice: "male" | "female"): Promise<Box> {
  const { time, unmount } = mountLanding({ voice: "male" });
  await time.pass(0);
  const words = document.querySelectorAll('[aria-label="Your polite word"] button');
  const word = words[voice === "male" ? 0 : 1];
  if (word === undefined) throw new Error("the switch is not there");
  const box = boxOf(word);
  unmount();
  return box;
}

interface Place {
  readonly x: number;
  readonly y: number;
}

function centreOf({ left, top, width, height }: Box): Place {
  return { x: left + width / 2, y: top + height / 2 };
}

function pressAt(element: Element, { x, y }: Place): void {
  const at = { bubbles: true, cancelable: true, clientX: x, clientY: y, detail: 1 };
  element.dispatchEvent(new PointerEvent("pointerdown", at));
  element.dispatchEvent(new PointerEvent("pointerup", at));
  element.dispatchEvent(new MouseEvent("click", at));
}
