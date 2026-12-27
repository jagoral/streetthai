import {
  createContentCatalog,
  stallOthers,
  stallPhrases,
  type StallPrice,
  type Voice,
  type WordLine,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { slowerRate } from "../src/components/slower-toggle.tsx";
import { StallTalk } from "../src/features/stall/stall-talk.tsx";
import { createStallVisits, type LastVisit } from "../src/features/stall/stall-visits.ts";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { act, glide, key } from "./build-up-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { mapStorage } from "./map-storage.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  expectTextInside,
  settle,
} from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";

const stall = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
if (stall === undefined) throw new Error("the library has no talk at the stall");
const talk = stall;
const { lines, prices } = talk;
const everything = new Set<string>([
  ...Object.values(stallPhrases),
  ...Object.values(stallOthers).flat(),
]);
const before: LastVisit = { visits: 1, drink: "an iced tea", baht: 20 };

useRidePage([390, 844]);

test("the first talk shows the three prices, then leads over four lines to the end", async () => {
  const opened = await open();
  await expect
    .element(page.getByRole("heading", { name: "The seller will say one of these prices." }))
    .toHaveFocus();
  expect(opened.audio.started).toEqual([]);
  await press("Play 50 baht");
  expect(opened.audio.started).toEqual([prices[1]?.card.lines.female.clip?.url]);
  await press("Go to the stall");
  expect(heading()).toMatch(/^You have just ordered an? /);
  expect(text()).toContain("take, go back, home");

  await expectGoal("You want to take it with you.");
  await choose(lines.toGo.lines.male);
  expect(heading()).toBe("I'll take it to go, please.");
  expect(opened.audio.started.at(-1)).toBe(lines.toGo.lines.male.clip?.url);
  await hear(opened);
  await glide(opened.motion, 6000);
  expect(heading()).toBe("I'll take it to go, please.");
  await press("I said it");
  expect(heading()).toBe("Wait a moment, please.");
  expect(opened.audio.started.at(-1)).toBe(lines.wait.lines.female.clip?.url);
  expect(text()).toContain("The seller makes your drink.");
  expect(choices()).toEqual([]);
  await hear(opened);

  await expectGoal("Your drink is ready. Find out the price.");
  expect(text()).not.toContain("this, how much");
  await choose(lines.askPrice.lines.male);
  await hear(opened);
  await glide(opened.motion, 6000);
  expect(heading()).toBe("Listen.");
  expect(text()).not.toMatch(/yîi|hâa|Twenty|Fifty/);
  const right = priceThatSounds(opened);
  await hear(opened);
  await press(`${right.baht} baht`);
  expect(heading()).toBe(right.card.meaning);
  expect(text()).toContain("Right.");
  await hear(opened);

  await expectGoal("You would like to pay by card. Ask first.");
  await choose(lines.askToPay.lines.male);
  await press("Go on");
  await startSound(opened);
  await hear(opened);
  await press("By card");
  expect(heading()).toBe("I only take cash.");
  expect(text()).toContain("Not quite. You chose “By card”.");
  expect(text()).toContain("Many small stalls take no cards, so carry some cash.");
  await hear(opened);

  await expectGoal("You pay in cash. Thank the seller.");
  await choose(lines.thanks.lines.male);
  await press("Go on");
  await hear(opened);
  expect(opened.visits.last()).toBeUndefined();
  await glide(opened.motion, 1200);
  expect(heading()).toBe("Your drink is paid for.");
  expect(text()).toMatch(
    new RegExp(
      `, ${right.baht} baht, in cash\\. You found 4 of 4 phrases at the first try and understood 1 of 2 answers\\.`,
      "u",
    ),
  );
  expect(opened.visits.last()).toMatchObject({ visits: 1, baht: right.baht });

  await press("Play. How much is this?");
  expect(opened.audio.started.at(-1)).toBe(lines.askPrice.lines.male.clip?.url);
  await press("Again");
  expect(heading()).toMatch(/^You have just ordered an? /);
  await expect.element(page.getByText("Say it aloud first, from memory.")).toBeVisible();
  expect(opened.left).toBe(0);
});

test("from the second talk on the phrases come after the line was said from memory", async () => {
  await open({ last: before });
  await expect.element(page.getByText("Say it aloud first, from memory.")).toBeVisible();
  expect(text()).not.toContain("glàp");
  await press("Now find it");
  expect(text()).toContain("glàp");
});

test.each([
  ["cash", undefined, "I only take cash.", "You pay in cash. Thank the seller.", "in cash"],
  ["a card", before, "Yes, you can.", "You pay by card. Thank the seller.", "by card"],
] as const)(
  "a seller who takes %s says so, and the end says the same, also after a wrong pick",
  async (_what, last, answer, goal, paid) => {
    const opened = await open(last && { last });
    const headings: (string | undefined)[] = [];
    const goals: string[] = [];
    for (let step = 0; step < 40 && heading() !== "Your drink is paid for."; step += 1) {
      if (hasButton("Now find it")) await press("Now find it");
      goals.push(document.querySelector('main [role="group"]')?.ariaLabel ?? "");
      await stumbleOn(opened, "male");
      headings.push(heading());
    }
    expect(headings).toContain(answer);
    expect(goals).toContain(goal);
    expect(text()).toMatch(
      new RegExp(
        `baht, ${paid}\\. You found 0 of 4 phrases at the first try and understood 0 of 2 answers`,
        "u",
      ),
    );
  },
);

test("a wrong phrase sounds, says what it means and leaves the others open", async () => {
  const opened = await open();
  await press("Go to the stall");
  const [wrong] = choices().filter((one) => !one.textContent?.includes("glàp"));
  if (wrong === undefined) throw new Error("no wrong phrase");
  await act(() => wrong.click());
  expect(opened.audio.started).toHaveLength(1);
  const status = document.querySelector('main [role="status"]')?.textContent;
  expect(status).toMatch(/^Not now\. That one says “.+”$/u);
  expect(wrong.ariaDisabled).toBe("true");
  await act(() => wrong.click());
  expect(opened.audio.started).toHaveLength(1);
  expect(choices().filter(({ ariaDisabled }) => ariaDisabled !== "true")).toHaveLength(2);
  await choose(lines.toGo.lines.male);
  expect(heading()).toBe("I'll take it to go, please.");
});

test("a woman hears her own lines in her voice, and a man answers", async () => {
  const opened = await open({ voice: "female" });
  await press("Go to the stall");
  await choose(lines.toGo.lines.female);
  expect(text()).toContain("kâ");
  expect(opened.audio.started.at(-1)).toBe(lines.toGo.lines.female.clip?.url);
  await press("I said it");
  expect(opened.audio.started.at(-1)).toBe(lines.wait.lines.male.clip?.url);
});

test("the pause for the line ends by itself after the length of the line, and only once it sounded", async () => {
  const opened = await openAt("askPrice");
  await glide(opened.motion, 3000);
  expect(heading()).toBe("How much is this?");
  await hear(opened);
  await expect.element(page.getByText("Your turn to say it.")).toBeVisible();
  const length = lines.askPrice.lines.male.clip?.timing?.length ?? 0;
  await glide(opened.motion, length * 1000 + 300);
  expect(heading()).toBe("How much is this?");
  await glide(opened.motion, 400);
  expect(heading()).toBe("Listen.");
});

test("a line that somebody stopped waits for a tap", async () => {
  const opened = await openAt("askPrice");
  await press("Hear it again");
  await glide(opened.motion, 6000);
  expect(heading()).toBe("How much is this?");
  await press("Go on");
  expect(heading()).toBe("Listen.");
});

test("the choices wait for the whole answer, and the two help phrases make the seller say it again", async () => {
  const opened = await openAt("askPrice");
  await press("Go on");
  await startSound(opened);
  const price = priceThatSounds(opened);
  const { url } = price.card.lines.female.clip ?? {};
  await press(`${price.baht} baht`);
  expect(heading()).toBe("Listen.");
  await hear(opened);
  await press(/Sorry, what was that/);
  expect(opened.audio.started.at(-1)).toBe(lines.again.lines.male.clip?.url);
  expect(text()).toContain("You: Sorry, what was that?");
  await press(`${price.baht} baht`);
  expect(heading()).toBe("Listen.");
  await hear(opened);
  expect([opened.audio.started.at(-1), opened.audio.speed]).toEqual([url, 1]);
  await hear(opened);
  await press(/Please speak a bit slower/);
  expect(opened.audio.started.at(-1)).toBe(lines.slowly.lines.male.clip?.url);
  await hear(opened);
  expect(opened.audio.started.at(-1)).toBe(lines.moreSlowly.lines.female.clip?.url);
  expect(text()).toContain("Seller: I'll speak slower.");
  await hear(opened);
  expect([opened.audio.started.at(-1), opened.audio.speed]).toEqual([url, slowerRate]);
  await hear(opened);
  await press(`${price.baht} baht`);
  expect(heading()).toBe(price.card.meaning);
});

test("without a sound the talk goes on, and an answer that nobody heard is no mistake", async () => {
  const opened = await openAt("askPrice");
  await fail(opened);
  await expect.element(page.getByRole("alert")).toBeVisible();
  await glide(opened.motion, 6000);
  await press("Go on");
  await startSound(opened);
  await fail(opened);
  await expect.element(page.getByRole("alert")).toBeVisible();
  await press("Try again");
  await fail(opened);
  await press("Go on without it");
  expect(prices.map(({ card }) => card.meaning)).toContain(heading());
  expect(text()).not.toMatch(/Right\.|Not quite/);
  await fail(opened);
  await expectGoal("You would like to pay by card. Ask first.");
});

test("on a desktop the whole talk works with the keys", async () => {
  await page.viewport(1280, 800);
  const opened = await open({ isWide: true });
  await key("Enter");
  await key(placeOf(lines.toGo.lines.male));
  await key("Enter");
  await hear(opened);
  await key(placeOf(lines.askPrice.lines.male));
  await key("Enter");
  await startSound(opened);
  const { baht, card } = priceThatSounds(opened);
  await key("1");
  expect(heading()).toBe("Listen.");
  await hear(opened);
  const sounded = opened.audio.started.length;
  await glide(opened.motion, 600);
  await key(" ");
  expect(opened.audio.started).toHaveLength(sounded + 1);
  await startSound(opened);
  await hear(opened);
  await key(`${prices.findIndex((price) => price.baht === baht) + 1}`);
  expect(heading()).toBe(card.meaning);
  await key("Escape");
  expect(opened.left).toBe(1);
});

test("with less motion the ball stays away, and the pause still ends", async () => {
  const opened = await openAt("askPrice", { motion: new FakeRideMotion(true) });
  await hear(opened);
  await glide(opened.motion, 4000);
  expect(heading()).toBe("Listen.");
});

test.for([
  { width: 320, height: 568, zoom: 1, voice: "male" },
  { width: 320, height: 568, zoom: 1, voice: "female" },
  { width: 390, height: 844, zoom: 1, voice: "female" },
  { width: 1024, height: 600, zoom: 1, voice: "male" },
  { width: 1280, height: 800, zoom: 1, voice: "female" },
  { width: 320, height: 640, zoom: 2, voice: "female" },
  { width: 1280, height: 800, zoom: 2, voice: "male" },
] as const)(
  "at $width x $height with text at $zoom every page of the talk of a $voice fits",
  async ({ width, height, zoom, voice }) => {
    await page.viewport(width, height);
    if (zoom > 1) await zoomText(zoom);
    const opened = await open({ voice, isWide: width >= 1024 });
    const seen: (string | undefined)[] = [];
    for (let step = 0; step < 40; step += 1) {
      const main = page.getByRole("main").element();
      await settle(main);
      expectTextInside(main);
      expectNoHorizontalOverflow(main);
      expectReadable(main, "h1, [data-slot='answer-words'] *");
      expectTargets(main);
      const { scrollHeight } = document.documentElement;
      expect([heading(), zoom === 1 ? scrollHeight : height]).toEqual([heading(), height]);
      seen.push(heading());
      if (heading() === "Your drink is paid for.") break;
      await stumbleOn(opened, voice);
    }
    expect(seen.at(-1)).toBe("Your drink is paid for.");
    expect(boxOf(button("Done")).width).toBeGreaterThan(80);
    expect(text()).toContain("Next time you say each phrase from memory first.");
  },
);

interface Setup {
  readonly voice?: Voice;
  readonly last?: LastVisit;
  readonly isWide?: boolean;
  readonly motion?: FakeRideMotion;
}

interface Opened {
  readonly audio: FakeAudioPlayer;
  readonly motion: FakeRideMotion;
  readonly visits: ReturnType<typeof createStallVisits>;
  left: number;
}

async function open({
  voice = "male",
  last,
  isWide = false,
  motion = new FakeRideMotion(),
}: Setup = {}): Promise<Opened> {
  const audio = new FakeAudioPlayer();
  const storage = mapStorage();
  const visits = createStallVisits(() => storage);
  if (last !== undefined) visits.finished(last);
  const opened: Opened = { audio, motion, visits, left: 0 };
  mountPaths({
    initialPath: "/",
    routes: [
      {
        path: "/",
        component: () => (
          <StallTalk
            talk={talk}
            met={everything}
            visits={visits}
            voice={voice}
            random={random}
            audio={audio}
            motion={motion}
            isWide={isWide}
            onLeave={() => (opened.left += 1)}
          />
        ),
      },
    ],
  });
  await expect.element(page.getByRole("main")).toBeVisible();
  return opened;
}

/** Opens the first talk on the page where the Learner says one of the lines, whose clip begins. */
async function openAt(line: "askPrice", setup: Setup = {}): Promise<Opened> {
  const opened = await open(setup);
  await press("Go to the stall");
  await choose(lines.toGo.lines.male);
  await press("I said it");
  await hear(opened);
  await choose(lines[line].lines.male);
  return opened;
}

/** Goes on as a Learner who first takes every wrong phrase and misses every answer, because then the page is fullest. */
async function stumbleOn(opened: Opened, voice: Voice): Promise<void> {
  const next = ["Go to the stall", "I said it", "Go on"].find(hasButton);
  if (next !== undefined) return press(next);
  if (heading() === "Listen.") {
    await startSound(opened);
    await hear(opened);
    if (hasButton("By card")) {
      const isCash = opened.audio.started.some((url) =>
        Object.values(lines.onlyCash.lines).some(({ clip }) => clip?.url === url),
      );
      return press(isCash ? "By card" : "In cash");
    }
    return press(`${priceThatSounds(opened).baht === 20 ? 50 : 20} baht`);
  }
  if (choices().length === 0) return hear(opened);
  const goal = document.querySelector('main [role="group"]')?.ariaLabel ?? "";
  const line = goals.find(([start]) => goal.startsWith(start))?.[1];
  if (line === undefined) throw new Error(`no line for ${goal}`);
  const right = lines[line].lines[voice];
  const wrong = choices().find(
    (one) => one.ariaDisabled !== "true" && spelled(one) !== spelling(right),
  );
  return wrong === undefined ? choose(right) : act(() => wrong.click());
}

const goals = [
  ["You want to take it", "toGo"],
  ["Your drink is ready", "askPrice"],
  ["You would like to pay", "askToPay"],
  ["You pay", "thanks"],
] as const;

/** Lets the clip end. */
async function hear({ audio, motion }: Opened): Promise<void> {
  await act(() => audio.finish());
  await glide(motion, 50);
}

/** The seller begins a moment after the page opens. */
async function startSound({ motion }: Opened): Promise<void> {
  await glide(motion, 800);
}

async function fail({ audio }: Opened): Promise<void> {
  await act(() => audio.fail(new ClipPlaybackError("no signal")));
}

function priceThatSounds({ audio }: Opened): StallPrice {
  const played = audio.started.toReversed();
  const price = played
    .map((url) =>
      prices.find(({ card }) => Object.values(card.lines).some(({ clip }) => clip?.url === url)),
    )
    .find((one) => one !== undefined);
  if (price === undefined) throw new Error("no price sounds");
  return price;
}

async function press(name: string | RegExp): Promise<void> {
  await act(() => button(name).click());
}

function button(name: string | RegExp): HTMLElement {
  const found = buttons().find((one) => isCalled(one, name));
  if (found === undefined) throw new Error(`no button ${name}, only ${buttons().map(nameOf)}`);
  return found;
}

function hasButton(name: string): boolean {
  return buttons().some((one) => isCalled(one, name));
}

function buttons(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>("main button")];
}

function isCalled(one: HTMLElement, name: string | RegExp): boolean {
  return typeof name === "string" ? nameOf(one) === name : name.test(nameOf(one));
}

/** The name without the key beside it. */
function nameOf(one: HTMLElement): string {
  const hint = one.querySelector("kbd")?.textContent ?? "";
  const words = one.ariaLabel ?? one.textContent ?? "";
  return hint !== "" && words.endsWith(hint) ? words.slice(0, -hint.length) : words;
}

/** The phrases to choose from. */
function choices(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('main [role="group"] button')].filter((one) =>
    one.checkVisibility({ visibilityProperty: true }),
  );
}

async function choose(line: WordLine): Promise<void> {
  const found = choices().find((one) => spelled(one) === spelling(line));
  if (found === undefined) throw new Error(`no choice ${spelling(line)}`);
  await act(() => found.click());
}

/** The key that picks the line. */
function placeOf(line: WordLine): string {
  return `${choices().findIndex((one) => spelled(one) === spelling(line)) + 1}`;
}

function spelled(one: Element): string | null | undefined {
  return one.querySelector(".font-sound")?.textContent;
}

function spelling({ syllables }: WordLine): string {
  return syllables
    .map(({ soundSpelling, joinsNext }) => `${soundSpelling}${joinsNext ? "-" : ""}`)
    .join("");
}

function heading(): string | undefined {
  return document.querySelector("main h1")?.textContent ?? undefined;
}

function text(): string {
  return document.querySelector("main")?.textContent ?? "";
}

async function expectGoal(goal: string): Promise<void> {
  await expect.element(page.getByRole("group", { name: goal })).toBeVisible();
}

/** Always the same numbers, which mix the choices. */
function random(): number {
  return 0.35;
}
