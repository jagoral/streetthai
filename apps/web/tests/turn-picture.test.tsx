import type { SpokenLine } from "@streetthai/content";
import { momentNow } from "@streetthai/talk";
import { flushSync } from "react-dom";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { speechOf } from "../src/features/daily-talk/press-run.ts";
import { loadWordPicture } from "../src/features/words/moving/word-pictures.ts";
import { boxOf } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, useTalkPage } from "./talk-harness.tsx";
import { linesOfFirstWeeks, OpenTalk } from "./talk-page-harness.tsx";
import { catalog } from "./talk-phone.ts";
import { walkTo } from "./talk-walker.ts";

useTalkPage();

await Promise.all([loadWordPicture("word-do-go"), loadWordPicture("word-do-like")]);
const found = await catalog.loadTalkLines(["lets-go-eat#1"]);
const allLines = await catalog.loadTalkLines([...linesOfFirstWeeks]);
const timing = found.find("lets-go-eat#1", "female")?.spoken.clip?.timing;
const { starts = [], length = 0 } = timing ?? {};

/** Golf asks on Evening 6, and the Learner says "Let's go!", which has no page of its own. */
async function openTurn(hasMotion: boolean, width = 390, height = 844): Promise<OpenTalk> {
  await page.viewport(width, height);
  if (hasMotion) {
    await allowMotion();
    await holdAnimations();
  }
  const talk = new OpenTalk({ evening: 6, hasMotion });
  await talk.start(1);
  await talk.settle();
  talk.audio.clips = "by hand";
  return talk;
}

async function sayIt(talk: OpenTalk): Promise<void> {
  const before = talk.audio.started.length;
  talk.button(/^Speak/)?.click();
  await talk.until(() => talk.button("Done") !== undefined);
  talk.pass(2000);
  talk.button("Done")?.click();
  await expect.poll(() => talk.audio.started.length, { interval: 4 }).toBe(before + 1);
}

async function endVoice(talk: OpenTalk): Promise<void> {
  const at = screen(talk);
  talk.audio.finish();
  await turnOfTheBrowser();
  expect(screen(talk)).toBe(at);
}

/** How long the screen still stands there, in ms. */
async function staysFor(talk: OpenTalk): Promise<number> {
  const at = screen(talk);
  let ms = 0;
  while (screen(talk) === at && ms < 3000) {
    talk.pass(50);
    ms += 50;
    await turnOfTheBrowser();
  }
  return ms;
}

function turnOfTheBrowser(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 5));
}

test("the picture comes only when the line is said, and moves with its word inside the voice", async () => {
  const talk = await openTurn(true);
  expect(picture(talk)).toBeUndefined();
  await sayIt(talk);
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("0");
  talk.audio.setClipTime({ position: (starts[0] ?? 0) + 0.05, length });
  talk.pass(50);
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("1");
  expect(talk.audio.clipTime()).toBeDefined();
});

test("the screen waits for what still moves, at most 0.8 seconds longer than without a picture", async () => {
  const talk = await openTurn(true);
  await sayIt(talk);
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("0");
  await endVoice(talk);
  const ms = await staysFor(talk);
  expect(ms).toBeGreaterThan(1100);
  expect(ms).toBeLessThanOrEqual(1250);
});

test("a tap while the voice speaks does nothing, and one after it goes on at once", async () => {
  const talk = await openTurn(true);
  await sayIt(talk);
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("0");
  const at = screen(talk);
  const spot = { position: { x: 195, y: 740 } };
  await page.elementLocator(talk.container).click(spot);
  await turnOfTheBrowser();
  expect(screen(talk)).toBe(at);

  await endVoice(talk);
  await page.elementLocator(talk.container).click(spot);
  await expect.poll(() => screen(talk), { interval: 4 }).not.toBe(at);
  const next = screen(talk);
  await page.elementLocator(talk.container).click(spot);
  await turnOfTheBrowser();
  expect(screen(talk)).toBe(next);
  expect(talk.button("Done")).toBeUndefined();
});

test("without the sound the second of two fast taps doesn't take the line away, and a later one goes on", async () => {
  const talk = await openTurn(true);
  talk.talk.switches.soundOff.set(true);
  await turnOfTheBrowser();
  talk.button(/^Speak/)?.click();
  await talk.until(() => talk.button("Done") !== undefined);
  talk.pass(2000);
  talk.button("Done")?.click();
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("1");
  const at = screen(talk);
  talk.container.click();
  await turnOfTheBrowser();
  expect(screen(talk)).toBe(at);
  talk.pass(350);
  await turnOfTheBrowser();
  talk.container.click();
  await expect.poll(() => screen(talk), { interval: 4 }).not.toBe(at);
});

/** A tap has taken a picture away, and the screen that came has "Speak" in its place. */
async function speakAfterPicture(): Promise<OpenTalk> {
  await page.viewport(390, 844);
  const talk = new OpenTalk({ evening: 3 });
  await talk.start(1);
  await walkTo(talk, () => {
    const now = momentNow(talk.talk.store.read());
    return now?.kind === "speak" && now.line === "like-it-a-lot";
  });
  talk.audio.clips = "by hand";
  await sayIt(talk);
  await expect.poll(() => picture(talk)).toBe("1");
  await endVoice(talk);
  const at = screen(talk);
  await page.elementLocator(talk.container).click({ position: { x: 195, y: 740 } });
  expect(screen(talk)).not.toBe(at);
  expect(speakOf(talk)).toBeDefined();
  return talk;
}

const speakOf = (talk: OpenTalk) => talk.button(/^(Speak|Done)/);

function finger(talk: OpenTalk, ...types: readonly string[]): void {
  const button = speakOf(talk);
  for (const type of types) {
    const press = { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, detail: 1 };
    flushSync(() => button?.dispatchEvent(new PointerEvent(type, press)));
  }
}

/** The line that the Learner says now, and how long they have to hold "Speak" for it, in ms. */
function speakLine(talk: OpenTalk) {
  const now = momentNow(talk.talk.store.read());
  if (now?.kind !== "speak") throw new Error("nobody speaks here");
  const line = allLines.find(now.line, "female")?.spoken;
  if (line === undefined) throw new Error("the line is missing");
  return line;
}

const leastHold = (line: SpokenLine) => Math.ceil(speechOf(line).ms / 2);

const isSpeaking = (talk: OpenTalk) => talk.button("Done") !== undefined;

test.each([0, 100, 250, 350])(
  "Speak that is held %i ms after a tap on the picture counts as speaking, and letting go ends the turn",
  async (ms) => {
    const talk = await speakAfterPicture();
    const at = screen(talk);
    talk.clock.advance(ms);
    finger(talk, "pointerdown");
    if (ms < 300) talk.pass(300);
    expect(isSpeaking(talk)).toBe(true);
    talk.pass(4000);
    finger(talk, "pointerup", "click");
    expect(isSpeaking(talk)).toBe(false);
    await talk.settle();
    expect(screen(talk)).not.toBe(at);
  },
);

test.each([0, 100, 250])(
  "the second of two fast taps, %i ms after the first one, doesn't begin to speak",
  async (ms) => {
    const talk = await speakAfterPicture();
    const at = screen(talk);
    talk.clock.advance(ms);
    finger(talk, "pointerdown");
    talk.clock.advance(100);
    finger(talk, "pointerup", "click");
    talk.clock.advance(1000);
    await turnOfTheBrowser();
    expect(isSpeaking(talk)).toBe(false);
    expect(screen(talk)).toBe(at);

    finger(talk, "pointerdown", "pointerup", "click");
    expect(isSpeaking(talk)).toBe(true);
  },
);

test("an early hold counts from the moment in which the finger came down", async () => {
  const talk = await speakAfterPicture();
  const line = speakLine(talk);
  finger(talk, "pointerdown");
  talk.pass(300);
  talk.pass(Math.max(50, leastHold(line) - 250));
  finger(talk, "pointerup", "click");
  expect(isSpeaking(talk)).toBe(false);
  expect(talk.container.querySelector("[data-slot=talk-foot]")?.hasAttribute("inert")).toBe(true);
});

test("a hold that the phone ends before it counts never begins, and another finger doesn't end it", async () => {
  const talk = await speakAfterPicture();
  finger(talk, "pointerdown");
  window.dispatchEvent(new Event("blur"));
  talk.clock.advance(1000);
  await turnOfTheBrowser();
  expect(isSpeaking(talk)).toBe(false);

  const other = await speakAfterPicture();
  finger(other, "pointerdown");
  const second = { bubbles: true, isPrimary: false, pointerId: 2 };
  other.container.dispatchEvent(new PointerEvent("pointerdown", second));
  other.container.dispatchEvent(new PointerEvent("pointerup", second));
  other.pass(300);
  expect(isSpeaking(other)).toBe(true);
});

test("the first tap on Speak counts as soon as somebody can have seen it", async () => {
  const talk = await speakAfterPicture();
  talk.clock.advance(300);
  finger(talk, "pointerdown", "pointerup", "click");
  expect(isSpeaking(talk)).toBe(true);
});

test("Enter goes on, too", async () => {
  const talk = await openTurn(true);
  await sayIt(talk);
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("0");
  await endVoice(talk);
  const at = screen(talk);
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => screen(talk), { interval: 4 }).not.toBe(at);
});

test("with less motion the picture stands still and nothing waits for it", async () => {
  const talk = await openTurn(false);
  await sayIt(talk);
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("1");
  await endVoice(talk);
  const ms = await staysFor(talk);
  expect(ms).toBeGreaterThan(300);
  expect(ms).toBeLessThanOrEqual(450);
});

test.each([
  ["a small phone", "100%"],
  ["a small phone with text at 200%", "200%"],
])("on %s the picture takes the place of the buttons, and nothing else moves", async (_, text) => {
  document.documentElement.style.fontSize = text;
  const talk = await openTurn(false, 360, 640);
  const before = [place(talk, "talk-foot"), place(talk, "place")];
  await sayIt(talk);
  await expect.poll(() => picture(talk), { interval: 4 }).toBe("1");
  expect([place(talk, "talk-foot"), place(talk, "place")]).toEqual(before);
  const drawn = boxOf(talk.container.querySelector("[data-slot=line-picture]") ?? document.body);
  const foot = boxOf(talk.container.querySelector("[data-slot=talk-foot]") ?? document.body);
  expect(drawn.top).toBeGreaterThanOrEqual(foot.top);
  expect(drawn.bottom).toBeLessThanOrEqual(640);
  document.documentElement.style.fontSize = "";
});

function picture({ container }: OpenTalk): string | null | undefined {
  return container.querySelector("[data-slot=moving-picture]")?.getAttribute("data-step");
}

function screen({ container }: OpenTalk): string | null | undefined {
  return container
    .querySelector("[data-slot=running-talk]")
    ?.getAttribute("data-screen")
    ?.split("-")[0];
}

function place({ container }: OpenTalk, slot: string) {
  const { top, bottom } = boxOf(container.querySelector(`[data-slot=${slot}]`) ?? document.body);
  return { top, bottom };
}
