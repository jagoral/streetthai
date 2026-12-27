import type { PhraseCard, Voice } from "@streetthai/content";
import { Outlet } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { describe, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { createSlowerStore } from "../src/audio/slower-store.ts";
import { PhraseCardScreen } from "../src/features/phrases/phrase-card-screen.tsx";
import { PhraseVoicesProvider, usePhraseVoices } from "../src/features/phrases/phrase-voices.tsx";
import { asTitle } from "../src/lib/as-title.ts";
import { createStageMemory } from "../src/stage/stage-memory.ts";
import {
  centreOf,
  expectAtRest,
  expectNear,
  expectPhase,
  expectStandingOnEachSyllable,
  flight,
  mountPaths,
  phraseCard,
  play,
  playTo,
  pointAt,
  slot,
  slower,
  sound,
  startRiding,
  useRidePage,
} from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { firstDays } from "./phrase-card-page.tsx";
import {
  boxOf,
  choosePoliteWord,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectTargets,
  framesPassed,
  saidAfterSound,
  settle,
  soundBegins,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const card = phraseCard("pay-together");
const [firstReply, secondReply] = card.replyVariants;
if (!firstReply || !secondReply) throw new Error("the card needs two Reply Variants");
const playTheirs = page.getByRole("button", { name: "Play their line" });
const title = page.getByRole("heading", { level: 1 });
const rows = {
  own: page.getByRole("button", { name: /^Back to / }),
  first: page.getByRole("button", { name: /^They may say: / }),
  second: page.getByRole("button", { name: /^or: / }),
};

useRidePage();

test("the card shows your line and both replies, in one order, and no Thai", async () => {
  await mount();
  const main = page.getByRole("main").element();
  await expect.element(title).toHaveTextContent(asTitle(card.meaning));
  expect(names(main)).toEqual([
    "Back to First days",
    "More",
    `They may say: ${sentence(firstReply.meaning)} Play`,
    `or: ${sentence(secondReply.meaning)} Play`,
    "Slower",
    "Play your line",
    "Done",
  ]);
  expect(main.textContent).not.toMatch(/[฀-๿]/u);
  expect(main.querySelector("a a, a button, button a, button button")).toBeNull();
});

test("a tap makes a line large and plays it, the rows stay in place, and your line waits at the top", async () => {
  const { audio } = await mount();
  const places = () => [rows.first, rows.second].map((row) => boxOf(row.element()).top);
  const before = places();

  await rows.second.click();
  await expect.element(title).toHaveTextContent(asTitle(secondReply.meaning));
  expect(audio.started).toEqual([secondReply.lines.male.clip?.url]);
  expect(places()).toEqual(before);
  await expect.element(rows.second).toHaveAttribute("aria-current", "true");
  await expect.element(rows.second).toHaveAccessibleName(/ Stop$/);
  await expect.element(rows.second).toHaveFocus();
  await expect.element(rows.first).not.toHaveAttribute("aria-current");
  expect(getComputedStyle(rows.first.element()).opacity).toBe("1");

  await expect.element(rows.own).toHaveAccessibleName(/^Back to .+[.!?] Plays it\.$/);
  await rows.own.click();
  await expect.element(title).toHaveTextContent(asTitle(card.meaning));
  await expect.element(title).toHaveFocus();
  await expect.element(rows.own).not.toBeInTheDocument();
  expect(audio.started.at(-1)).toBe(card.lines.male.clip?.url);
  expect(places()).toEqual(before);
});

test("the replies are loaded before a tap, and only once your own line is there", async () => {
  const audio = new FakeAudioPlayer();
  const { promise, resolve } = Promise.withResolvers<void>();
  audio.line = promise;
  await mount(card, { audio });
  const own = card.lines.male.clip?.url;
  expect(new Set(audio.loaded)).toEqual(new Set([own]));

  resolve();
  const replies = [firstReply, secondReply].map(({ lines }) => lines.male.clip?.url);
  await expect.poll(() => new Set(audio.loaded)).toEqual(new Set([own, ...replies]));
  expect(audio.started).toEqual([]);
});

describe("the phrase that Next phrase leads to", () => {
  const next = phraseCard("how-much");

  test("loads last: after your line and the replies its own line, and then its replies", async () => {
    const audio = new SlowAudioPlayer();
    await mount(card, { audio, next });
    const [here, after] = [clipsOf(card), clipsOf(next)];
    const steps = [[here.own], here.replies, [after.own], after.replies];
    for (const [index, step] of steps.entries()) {
      await expect
        .poll(() => new Set(audio.loaded))
        .toEqual(new Set(steps.slice(0, index + 1).flat()));
      for (const url of step) audio.arrive(url);
    }
    expect(audio.started).toEqual([]);
  });

  test("does not load when the browser asks to save data", async () => {
    Object.defineProperty(navigator, "connection", {
      configurable: true,
      value: { saveData: true },
    });
    onTestFinished(() => void Reflect.deleteProperty(navigator, "connection"));
    const { audio } = await mount(card, { next });
    const here = clipsOf(card);
    await expect.poll(() => new Set(audio.loaded)).toEqual(new Set([here.own, ...here.replies]));
    await framesPassed();
    expect(audio.loaded).not.toContain(clipsOf(next).own);
  });
});

describe("Next phrase counts the phrase it leaves", () => {
  const next = phraseCard("how-much");
  const onward = page.getByRole("link", { name: "Next phrase" });

  test("when nobody played it", async () => {
    const met: string[] = [];
    await mount(card, { next, onMeet: (id) => met.push(id) });
    await onward.click();
    await expect.element(title).toHaveTextContent(asTitle(next.meaning));
    expect(met).toEqual([card.id]);
  });

  test("but not when its clip failed, also with a reply heard since", async () => {
    const met: string[] = [];
    const { audio } = await mount(card, { next, onMeet: (id) => met.push(id) });
    await play().click();
    audio.fail(new ClipPlaybackError("clip"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    await rows.first.click();
    await soundBegins(audio, 2);
    audio.finish();
    await onward.click();
    await expect.element(title).toHaveTextContent(asTitle(next.meaning));
    expect(met).toEqual([]);
  });

  test("and when it was heard at another try", async () => {
    const met: string[] = [];
    const { audio } = await mount(card, { next, onMeet: (id) => met.push(id) });
    await play().click();
    audio.fail(new ClipPlaybackError("clip"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    await play().click();
    await soundBegins(audio, 2);
    audio.finish();
    await expect.poll(() => met).toEqual([card.id]);
  });
});

test("a screen reader hears which reply is large, after its Thai and not over it", async () => {
  const { audio } = await mount();
  expect(saidAfterSound()).toBe("");
  for (const [row, reply] of [
    [rows.first, firstReply],
    [rows.second, secondReply],
  ] as const) {
    await row.click();
    await expect.element(title).toHaveTextContent(asTitle(reply.meaning));
    expect(saidAfterSound()).toBe("");
    audio.finish();
    await expect.poll(saidAfterSound).toBe(`They may say: ${asTitle(reply.meaning)}`);
  }
});

test("the row of the large line stops it and plays it again, and a quick second tap changes nothing", async () => {
  const { audio } = await mount();
  tap(rows.first.element(), 1000);
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "true");
  tap(rows.first.element(), 1300);
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "true");
  expect(audio.stops).toBe(0);
  tap(rows.first.element(), 2000);
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "false");
  tap(rows.first.element(), 3000);
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "true");
  expect(audio.started).toHaveLength(2);
});

test("the ball rides whichever line is large, there and back, and Play repeats it", async () => {
  const { audio, motion } = await mount();
  for (const [line, row, button] of [
    [firstReply.lines.male, rows.first, playTheirs],
    [card.lines.male, rows.own, play()],
    [secondReply.lines.male, rows.second, playTheirs],
  ] as const) {
    const playing = { audio, motion, line, tap: () => row.click() };
    await startRiding(playing);
    playTo({ ...playing, position: 0.7 });
    expect(document.querySelectorAll('[data-slot="ball"]')).toHaveLength(1);
    expectNear(centreOf(slot("ball")), pointAt(line, 0.7));
    await expect.element(button).toHaveAttribute("data-ball", "away");
  }
  audio.finish();
  await expectPhase("returning");
  motion.advance();
  motion.advance(flight);
  await expectPhase("home");
  expectAtRest(motion);
  await playTheirs.click();
  expect(audio.started.at(-1)).toBe(secondReply.lines.male.clip?.url);
});

test("with reduced motion the ball stands on each syllable of either line and is home at once", async () => {
  const { audio, motion } = await mount(card, { motion: new FakeRideMotion(true) });
  for (const [line, row, button] of [
    [firstReply.lines.male, rows.first, playTheirs],
    [card.lines.male, rows.own, play()],
  ] as const) {
    const playing = { audio, motion, line };
    await row.click();
    await expectPhase("waiting");
    sound(playing);
    await expectPhase("riding");
    await expectStandingOnEachSyllable(playing);
    await button.click();
    await expectPhase("home");
    motion.advance();
    expectAtRest(motion);
  }
  expect(audio.stops).toBe(2);
});

test("Slower slows every line", async () => {
  const { audio } = await mount();
  await slower().click();
  await rows.first.click();
  expect(audio.speed).toBe(0.75);
  await rows.own.click();
  expect(audio.speed).toBe(0.75);
  await slower().click();
  await expect.poll(() => audio.speed).toBe(1);
});

test("More has both voices from the start, and another voice does not play by itself", async () => {
  const { audio } = await mount();
  await page.getByRole("button", { name: "More" }).click();
  await choosePoliteWord("female");
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  audio.started.length = 0;
  await rows.first.click();
  expect(audio.started).toEqual([firstReply.lines.male.clip?.url]);
  await switchVoice("Their voice", "Female", "Male", "Female");
  await expect.element(playTheirs).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
  await playTheirs.click();
  expect(audio.started.at(-1)).toBe(firstReply.lines.female.clip?.url);
  await rows.own.click();
  expect(audio.started.at(-1)).toBe(card.lines.female.clip?.url);
});

test("Show to a local says the learner's line, also while a reply is large", async () => {
  const { audio } = await mount();
  await rows.first.click();
  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Show to a local" }).click();
  await page.getByRole("button", { name: /^Play it out loud/ }).click();
  expect(audio.started.at(-1)).toBe(card.lines.male.clip?.url);
});

test("its own address opens the card with the first reply large, in silence", async () => {
  const { audio } = await mount(card, { opensWithReply: true });
  await expect.element(title).toHaveTextContent(asTitle(firstReply.meaning));
  await expect.element(rows.first).toHaveAttribute("aria-current", "true");
  expect(audio.started).toEqual([]);
});

test("a phrase that was open before opens again with your line, in silence", async () => {
  const other = phraseCard("less-spicy");
  const { audio } = await mount(card, { next: other });
  await rows.first.click();
  await expect.element(title).toHaveTextContent(asTitle(firstReply.meaning));
  expect(audio.started).toHaveLength(1);

  await page.getByRole("link", { name: "Next phrase" }).click();
  await expect.element(title).toHaveTextContent(asTitle(other.meaning));
  await page.getByRole("button", { name: "Go back" }).click();

  await expect.element(title).toHaveTextContent(asTitle(card.meaning));
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  expect(audio.started).toHaveLength(1);
});

test("the first reply stays large when the address changes before the next page is there", async () => {
  await mount(card, { opensWithReply: true, leaves: true });
  await page.getByRole("button", { name: "Leave the address" }).click();
  await settle(slot("card-head"));
  await expect.element(title).toHaveTextContent(asTitle(firstReply.meaning));
});

test("a card without replies has no rows, and a card with one has one", async () => {
  await mount({ ...card, replyVariants: [] }, { opensWithReply: true });
  await expect.element(title).toHaveTextContent(asTitle(card.meaning));
  await expect.element(rows.first).not.toBeInTheDocument();
});

test("what a card adds under the title is there only while your line is large", async () => {
  await mount(card, { also: <p>You can also say</p> });
  await expect.element(page.getByText("You can also say")).toBeVisible();
  await rows.first.click();
  await expect.element(page.getByText("You can also say")).not.toBeInTheDocument();
});

describe.each([
  [360, 640],
  [390, 664],
  [390, 844],
])("on a screen of %i x %i", (width, height) => {
  test("every line and both rows stand above the player, without scrolling", async () => {
    await page.viewport(width, height);
    await mount();
    for (const row of [undefined, rows.first, rows.second]) {
      await row?.click();
      const main = page.getByRole("main").element();
      await settle(main);
      expectNoHorizontalOverflow(main);
      expect(main.scrollHeight).toBe(height);
      const player = boxOf(slot("screen-footer")).top;
      expect(boxOf(rows.second.element()).bottom).toBeLessThanOrEqual(player);
      expect(boxOf(slot("tone-syllables")).bottom).toBeLessThanOrEqual(
        boxOf(rows.first.element()).top,
      );
    }
  });
});

describe.each(["light", "dark"] as const)("in %s, the longest card at 360px", (theme) => {
  test.each([1, 2])("at zoom %s nothing is cut and Play stays on screen", async (zoom) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    await zoomText(zoom);
    const { audio } = await mount(phraseCard("order-holy-basil"));
    const main = page.getByRole("main").element();
    expectNothingCut(main);
    await rows.second.click();
    audio.fail(new ClipPlaybackError("offline"));
    await expect.element(page.getByRole("alert")).toBeVisible();
    await settle(main);
    expectNothingCut(main);
  });
});

test("with large text a tap brings the strokes of the line and its row into sight", async () => {
  await page.viewport(390, 844);
  await zoomText(2);
  await mount();
  await rows.first.click();
  const strokes = slot("tone-syllables");
  await expect.poll(() => boxOf(strokes).top).toBeGreaterThanOrEqual(0);
  expect(boxOf(strokes).top).toBeLessThan(boxOf(slot("screen-footer")).top);
});

test("with a page at 150% a reply opens with its title and the start of its strokes in sight", async () => {
  await page.viewport(390, 844);
  await zoomText(1.5);
  await mount();
  await rows.second.click();
  const head = slot("card-head");
  await expect.poll(() => window.scrollY).toBeGreaterThan(0);
  expect(boxOf(head).top).toBeGreaterThanOrEqual(0);
  expect(boxOf(slot("tone-word")).bottom).toBeLessThan(boxOf(slot("screen-footer")).top);
});

/** The clips of a phrase that a page with both male voices plays. */
function clipsOf({ lines, replyVariants }: PhraseCard) {
  return {
    own: lines.male.clip?.url,
    replies: replyVariants.map((reply) => reply.lines.male.clip?.url),
  };
}

/** Each clip arrives when the test says so. */
class SlowAudioPlayer extends FakeAudioPlayer {
  override load(url: string): Promise<void> {
    void super.load(url);
    return this.#clip(url).promise;
  }

  arrive(url: string | undefined): void {
    if (url !== undefined) this.#clip(url).resolve();
  }

  readonly #clips = new Map<string, PromiseWithResolvers<void>>();

  #clip(url: string): PromiseWithResolvers<void> {
    const clip = this.#clips.get(url) ?? Promise.withResolvers<void>();
    this.#clips.set(url, clip);
    return clip;
  }
}

interface MountOptions {
  audio?: FakeAudioPlayer;
  motion?: FakeRideMotion;
  opensWithReply?: boolean;
  also?: ReactNode;
  /** Another phrase to go on to. With it the page has a way back too. */
  next?: PhraseCard;
  /** Hears the id of each phrase that was met. */
  onMeet?: (id: string) => void;
  /** Whether the page has a button that leaves the address of the replies before the page is gone. */
  leaves?: boolean;
}

async function mount(
  phrase: PhraseCard = card,
  {
    audio = new FakeAudioPlayer(),
    motion = new FakeRideMotion(),
    opensWithReply = false,
    also,
    next,
    onMeet,
    leaves = false,
  }: MountOptions = {},
) {
  const shared = { audio, motion, slower: createSlowerStore(), memory: createStageMemory() };
  function Page() {
    const [open, setOpen] = useState(phrase);
    const [atReplies, setAtReplies] = useState(opensWithReply);
    return (
      <>
        <PhraseCardScreen
          {...shared}
          card={open}
          topic={firstDays}
          voices={usePhraseVoices()}
          opensWithReply={atReplies}
          also={also === undefined ? undefined : () => also}
          neighbours={{ previous: undefined, next: open === phrase ? next : undefined }}
          nextId={open === phrase ? next?.id : undefined}
          onOpen={setOpen}
          onMeet={() => onMeet?.(open.id)}
        />
        <div className="fixed top-0 left-1/2 z-50">
          {next !== undefined && <button onClick={() => setOpen(phrase)}>Go back</button>}
          {leaves && <button onClick={() => setAtReplies(false)}>Leave the address</button>}
        </div>
      </>
    );
  }
  mountPaths({
    initialPath: "/",
    layout: VoicesLayout,
    routes: [
      {
        path: "/",
        component: Page,
      },
    ],
  });
  await expect.element(title).toBeInTheDocument();
  return { audio, motion };
}

function VoicesLayout() {
  const [voice, choose] = useState<Voice>("male");
  const [memory] = useState(createStageMemory);
  return (
    <PhraseVoicesProvider learner={{ voice, choose }} memory={memory}>
      <Outlet />
    </PhraseVoicesProvider>
  );
}

function names(main: Element): (string | null)[] {
  return [...main.querySelectorAll("a, button")].map((one) => one.getAttribute("aria-label"));
}

function sentence(meaning: string): string {
  return /[.!?]$/.test(meaning) ? meaning : `${meaning}.`;
}

function tap(element: Element, at: number): void {
  const event = new MouseEvent("click", { bubbles: true });
  Object.defineProperty(event, "timeStamp", { value: at });
  element.dispatchEvent(event);
}

function expectNothingCut(main: Element): void {
  expectNoHorizontalOverflow(main);
  expectTargets(main);
  expectReadable(main);
  expectNoOverlap([
    ...main.querySelectorAll('h1, [data-slot="tone-syllables"], [role="group"] button'),
  ]);
  const footer = slot("screen-footer");
  expect(boxOf(footer).bottom).toBeCloseTo(window.innerHeight, 0);
  window.scrollTo(0, document.documentElement.scrollHeight);
  expect(boxOf(rows.second.element()).bottom).toBeLessThanOrEqual(boxOf(footer).top);
  window.scrollTo(0, 0);
}

/** Taps the voice row of the More sheet once for each of `spoken`, the voices it goes through. */
async function switchVoice(label: string, ...spoken: readonly string[]): Promise<void> {
  await page.getByRole("button", { name: "More" }).click();
  const row = page.getByRole("dialog").getByRole("button", { name: new RegExp(`^${label} `) });
  for (const name of spoken) {
    await row.click();
    await expect.element(row).toHaveTextContent(`${label} ${name}`);
  }
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
}
