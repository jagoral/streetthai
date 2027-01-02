import { momentNow } from "@streetthai/talk";
import { flushSync } from "react-dom";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { iSaidIt } from "../src/features/daily-talk/said-button.tsx";
import { loadWordPicture } from "../src/features/words/moving/word-pictures.ts";
import { boxOf } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import { allowMotion, useTalkPage } from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { catalog } from "./talk-phone.ts";
import { walkTo } from "./talk-walker.ts";

useTalkPage();

await Promise.all([loadWordPicture("word-do-go"), loadWordPicture("word-do-like")]);
const found = await catalog.loadTalkLines(["lets-go-eat#1"]);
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
  await talk.sayAndTap();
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
  expect(isOver(talk)).toBe(false);
});

test("without the sound the second of two fast taps doesn't take the line away, and a later one goes on", async () => {
  const talk = await openTurn(true);
  talk.talk.switches.soundOff.set(true);
  await turnOfTheBrowser();
  await talk.sayAndTap();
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

/** A tap has taken a picture away, and the screen that came has "I said it aloud" in its place. */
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

const speakOf = (talk: OpenTalk) => talk.button(iSaidIt);

const isOver = ({ container }: OpenTalk) =>
  container.querySelector("[data-slot=talk-foot]")?.hasAttribute("inert") === true;

function finger(talk: OpenTalk, ...types: readonly string[]): void {
  const button = speakOf(talk);
  for (const type of types) {
    const press = { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, detail: 1 };
    flushSync(() => button?.dispatchEvent(new PointerEvent(type, press)));
  }
}

test.each([0, 100, 250])(
  "the second of two fast taps, %i ms after the first one, doesn't say that the next line was said",
  async (ms) => {
    const talk = await speakAfterPicture();
    const at = screen(talk);
    talk.clock.advance(ms);
    finger(talk, "pointerdown", "pointerup", "click");
    await turnOfTheBrowser();
    expect([isOver(talk), screen(talk)]).toEqual([false, at]);

    talk.clock.advance(4000);
    finger(talk, "pointerdown", "pointerup", "click");
    expect(isOver(talk)).toBe(true);
  },
);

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
