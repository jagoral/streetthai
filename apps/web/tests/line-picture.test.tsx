import { pictureOf } from "@streetthai/content/word-pictures";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import {
  NewLine,
  type NewLineEvent,
  type NewLineProps,
} from "../src/features/daily-talk/new-line.tsx";
import { SaidPage } from "../src/features/daily-talk/said-page.tsx";
import { TalkGround, TalkScreen } from "../src/features/daily-talk/talk-screen.tsx";
import { boxOf } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import {
  allowMotion,
  expectStarted,
  finishClip,
  momentOf,
  mountTalk,
  pass,
  soundTo,
  talkLine,
  talkWorld,
  useTalkPage,
  type TalkWorld,
} from "./talk-harness.tsx";
import { OpenTalk } from "./talk-page-harness.tsx";
import { walkTo } from "./talk-walker.ts";

useTalkPage();

const gift = talkLine("brought-you-something");
const pictured = pictureOf(gift.spoken) ?? {
  picture: "as-a-gift",
  from: 0,
  to: 1,
  isDenied: false,
};
const { starts = [], ends = [] } = gift.spoken.clip?.timing ?? {};
const wordStarts = starts[pictured.from] ?? 0;
const wordLasts = ((ends[pictured.to - 1] ?? 0) - wordStarts) * 1000;
const word = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });

async function openNew(world: TalkWorld = talkWorld(), width = 390, height = 844) {
  await page.viewport(width, height);
  const events: NewLineEvent[] = [];
  const line = (voice: NewLineProps["voice"], more: Partial<NewLineProps> = {}) => (
    <TalkScreen ground="desk">
      <TalkGround>
        <NewLine
          line={gift.spoken}
          meaning={gift.meaning}
          over="Listen first, then tell Ploy:"
          voice={voice}
          comes="grows"
          first={pictured}
          isHushed={false}
          onEvent={(event) => events.push(event)}
          {...more}
        />
      </TalkGround>
    </TalkScreen>
  );
  const show = mountTalk(world, (voice) => line(voice));
  const change = (more: Partial<NewLineProps>) => show((voice) => line(voice, more));
  return { world, events, change };
}

test("a new line begins with one word, and then grows around it", async () => {
  const { world } = await openNew();
  await expect.poll(title, { interval: 4 }).toBe("First one word, then the whole line:");
  expect(wordsThere()).toEqual(["as a gift"]);
  expect(world.audio.parts).toEqual([]);

  pass(world, 320);
  expect(world.audio.parts).toEqual([{ from: wordStarts, to: ends[pictured.to - 1] }]);
  expect(world.audio.started).toEqual([]);
  pass(world, wordLasts + 1100);
  expect(world.audio.started).toEqual([]);
  pass(world, 100);
  await expectStarted(world, 1);
  await expect.poll(title, { interval: 4 }).toBe(gift.meaning);
  expect(wordsThere()).toEqual(["as a gift"]);
  soundTo(world, gift.spoken, (starts[0] ?? 0) + 0.06);
  await expect.poll(wordsThere, { interval: 4 }).toEqual(["have", "as a gift"]);
});

test("whoever speaks before that has the whole line at once, and no voice speaks with them", async () => {
  const { world, events, change } = await openNew();
  pass(world, 340);
  change({ isHushed: true });
  await expect.poll(() => wordsThere().length, { interval: 4 }).toBe(5);
  await expect.poll(title, { interval: 4 }).toBe(gift.meaning);
  expect(world.audio.part).toBeUndefined();
  await expect.poll(() => events, { interval: 4 }).toEqual([{ type: "heard", hasFailed: false }]);
  expect(world.audio.started).toEqual([]);
});

test("“Slower” brings the line, and a tap on the word says it once more before the line comes", async () => {
  const { world, change } = await openNew();
  pass(world, 340);
  await word("fàak").click();
  expect(world.audio.parts).toHaveLength(2);
  expect(world.audio.started).toEqual([]);
  change({ slowerTaps: 1 });
  await expectStarted(world, 1);
  await expect.poll(title, { interval: 4 }).toBe(gift.meaning);
});

test("with the sound off the line stands there whole from the start", async () => {
  const world = talkWorld();
  world.switches.soundOff.set(true);
  await openNew(world);
  await expect.poll(title, { interval: 4 }).toBe(gift.meaning);
  expect(wordsThere()).toHaveLength(5);
});

test("on a small phone the first word and its picture stand side by side in sight", async () => {
  await openNew(talkWorld(), 360, 640);
  await expect.poll(picture, { interval: 4 }).not.toBeNull();
  const wordBox = boxOf(document.querySelector("[data-early] button") ?? document.body);
  const drawn = boxOf(document.querySelector("[data-slot=line-picture]") ?? document.body);
  const middle = boxOf(document.querySelector("[data-slot=talk-middle]") ?? document.body);
  expect(wordBox.right).toBeLessThanOrEqual(drawn.left);
  expect(drawn.right).toBeLessThanOrEqual(360 - 16);
  expect(Math.max(wordBox.bottom, drawn.bottom)).toBeLessThanOrEqual(middle.bottom);
});

async function openSaid(world: TalkWorld = talkWorld(), moved = new Set<string>()) {
  await page.viewport(390, 844);
  mountTalk(world, (voice) => (
    <TalkScreen ground="desk">
      <SaidPage
        line={gift.spoken}
        meaning={gift.meaning}
        voice={voice}
        pictured={pictured}
        moved={moved}
        onEvent={() => {}}
      />
    </TalkScreen>
  ));
  await expect.poll(picture, { interval: 4 }).not.toBeNull();
  return world;
}

test("nothing says that the word acts before its picture is there", async () => {
  const opened = openSaid();
  await momentOf(() => document.querySelector("[data-slot=line-picture]") !== null);
  expect(picture()).toBeNull();
  expect(document.body.innerText).toContain("Missed a word? Tap it to hear it.");
  await opened;
  expect(document.body.innerText).toContain("Missed a word? Tap it and see it.");
});

test("the picture of a line moves with its word, and again with a tap on that word only", async () => {
  await allowMotion();
  await holdAnimations();
  const world = await openSaid();
  await expectStarted(world, 1);
  await expect.element(page.getByText("Missed a word? Tap it and see it.")).toBeVisible();
  soundTo(world, gift.spoken, wordStarts - 0.1);
  expect(picture()).toEqual({ step: "0", next: "1" });
  soundTo(world, gift.spoken, wordStarts + 0.06);
  await expect.poll(picture, { interval: 4 }).toEqual({ step: "1", next: undefined });
  await finishClip(world);
  await word("mii").click();
  expect(picture()).toEqual({ step: "1", next: undefined });
  await word("fàak").click();
  await expect.poll(picture, { interval: 4 }).toEqual({ step: "2", next: undefined });
  await word("fàak").click();
  await expect.poll(picture, { interval: 4 }).toEqual({ step: "1", next: undefined });

  await page.getByRole("button", { name: "Play" }).click();
  await expect.poll(picture, { interval: 4 }).toEqual({ step: "0", next: "1" });
});

test("a picture that has moved by itself in this visit stands still until somebody taps its word", async () => {
  await allowMotion();
  const moved = new Set<string>();
  const world = await openSaid(talkWorld(), moved.add(pictured.picture));
  expect(picture()).toEqual({ step: "1", next: undefined });
  await expectStarted(world, 1);
  await finishClip(world);
  expect(picture()).toEqual({ step: "1", next: undefined });
  await word("fàak").click();
  await expect.poll(picture, { interval: 4 }).toEqual({ step: "2", next: undefined });
});

test("with less motion the picture shows what the word says from the start", async () => {
  const world = await openSaid(talkWorld(true));
  expect(picture()).toEqual({ step: "1", next: undefined });
  await expectStarted(world, 1);
  await finishClip(world);
  expect(picture()).toEqual({ step: "1", next: undefined });
});

test("at Ploy's desk a cloud comes after she has said that it will rain, and no animal stands there", async () => {
  await page.viewport(390, 844);
  const talk = new OpenTalk({ evening: 21 });
  await talk.start(1);
  await walkTo(talk, (words) => words.includes("I think it'll rain later."));
  await expect.poll(() => thingOn(talk), { interval: 4 }).toBe("rain-falls");
  expect(talk.container.querySelector("[data-slot=mango-table]")).toBeNull();
  const sky = boxOf(talk.container.querySelector("[data-slot=place]") ?? document.body);
  const cloud = boxOf(talk.container.querySelector("[data-slot=place-thing]") ?? document.body);
  expect(cloud.bottom).toBeCloseTo((sky.top + sky.bottom) / 2, 0);
  expect(cloud.top).toBeGreaterThan(sky.top);
});

test("where the words leave only a strip of the picture, its buttons have it for themselves", async () => {
  await page.viewport(390, 844);
  const talk = new OpenTalk({ evening: 20 });
  await talk.start(1);
  await walkTo(talk, (words) => words.includes("Would you like some ice, too?"));
  await expect.poll(() => thingOn(talk), { interval: 4 }).toBe("glass-gets-ice");
  const glass = talk.container.querySelector("[data-slot=place-thing]") ?? document.body;
  expect(getComputedStyle(glass).display).toBe("none");
});

function thingOn({ container }: OpenTalk): string | null | undefined {
  return container.querySelector("[data-slot=place-thing]")?.getAttribute("data-act");
}

function wordsThere(): readonly (string | null)[] {
  return [...document.querySelectorAll('[data-slot="word-meaning"][data-there="true"]')].map(
    ({ textContent }) => textContent,
  );
}

function title(): string | undefined {
  return document.querySelector("h1")?.innerText;
}

function picture() {
  const found = document.querySelector<HTMLElement>('[data-slot="moving-picture"]');
  return found && { step: found.dataset["step"], next: found.dataset["next"] };
}
