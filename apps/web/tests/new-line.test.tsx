import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { slowerRate } from "../src/components/slower-toggle.tsx";
import {
  NewLine,
  type NewLineEvent,
  type NewLineProps,
} from "../src/features/daily-talk/new-line.tsx";
import { SaidPage, type SaidPageEvent } from "../src/features/daily-talk/said-page.tsx";
import { TalkGround, TalkScreen } from "../src/features/daily-talk/talk-screen.tsx";
import {
  expectStarted,
  finishClip,
  mountTalk,
  pass,
  soundTo,
  talkLine,
  talkWorld,
  useTalkPage,
  type TalkWorld,
} from "./talk-harness.tsx";

useTalkPage();

const gift = talkLine("brought-you-something");
const like = talkLine("like-it-a-lot");
const giftWords = ["have", "something", "come", "as a gift", "polite word"];
const noSound = page.getByText("No sound right now. Read it.");
const word = (name: string) => page.getByRole("button", { name: new RegExp(`^${name}`) });

async function openLine(changes: Partial<NewLineProps> = {}, world: TalkWorld = talkWorld()) {
  await page.viewport(390, 844);
  const events: NewLineEvent[] = [];
  const line = (voice: NewLineProps["voice"], more: Partial<NewLineProps>) => (
    <TalkScreen ground="desk">
      <TalkGround>
        <NewLine
          line={gift.spoken}
          meaning={gift.meaning}
          over="Listen first, then tell Ploy:"
          voice={voice}
          comes="grows"
          isHushed={false}
          onEvent={(event) => events.push(event)}
          {...changes}
          {...more}
        />
      </TalkGround>
    </TalkScreen>
  );
  const show = mountTalk(world, (voice) => line(voice, {}));
  const change = (more: Partial<NewLineProps>) => show((voice) => line(voice, more));
  return { world, events, change };
}

test("a new line grows word by word while the voice says it slowly, and is then said once as people say it", async () => {
  const { world, events } = await openLine();
  await expectStarted(world, 1);
  expect(world.audio.speed).toBe(slowerRate);
  expect(meaningsShown()).toEqual([]);
  const places = placesOfWords();

  const { starts = [] } = gift.spoken.clip?.timing ?? {};
  for (const [index, start] of starts.entries()) {
    soundTo(world, gift.spoken, start + 0.06);
    await expect.poll(meaningsShown, { interval: 4 }).toEqual(giftWords.slice(0, index + 1));
  }
  expect(placesOfWords()).toEqual(places);
  expect(events).toEqual([]);

  await finishClip(world);
  await expectStarted(world, 2);
  expect(world.audio.speed).toBe(1);
  expect(meaningsShown()).toEqual(giftWords);
  await finishClip(world);
  await expect.poll(() => events, { interval: 4 }).toEqual([{ type: "heard", hasFailed: false }]);
  expect(world.audio.started).toHaveLength(2);
});

test("a line that was asked for stands there at once, is said once, and Slower in the foot says it again", async () => {
  const { world, events, change } = await openLine({ comes: "stands" });
  await expectStarted(world, 1);
  expect(world.audio.speed).toBe(1);
  expect(meaningsShown()).toEqual(giftWords);
  await finishClip(world);

  change({ slowerTaps: 1 });
  await expectStarted(world, 2);
  expect(world.audio.speed).toBe(slowerRate);
  await finishClip(world);
  await expect.poll(() => events, { interval: 4 }).toHaveLength(2);
});

test("a tap on a word plays only that word, and the others step back while it sounds", async () => {
  const { world } = await openLine({ comes: "stands" });
  await expectStarted(world, 1);
  const { starts = [], ends = [] } = gift.spoken.clip?.timing ?? {};

  await word("kɔ̌ɔng").click();
  expect(world.audio.clipTime()).toBeUndefined();
  expect(world.audio.parts).toEqual([{ from: starts[1], to: ends[1] }]);
  await expect.poll(soundingWords, { interval: 4 }).toEqual(["something"]);

  pass(world, ((ends[1] ?? 0) - (starts[1] ?? 0)) * 1000 + 20);
  await expect.poll(soundingWords, { interval: 4 }).toEqual([]);
  expect(world.audio.started).toHaveLength(1);
});

test("a tap on a word while the line sounds ends the line, and the word sounds to its end", async () => {
  const { world } = await openLine({ comes: "stands" });
  await expectStarted(world, 1);
  soundTo(world, gift.spoken, 0.3);

  await word("maa").click();
  await expect.poll(soundingWords, { interval: 4 }).toEqual(["come"]);
  expect(world.audio.clipTime()).toBeUndefined();
  expect(world.audio.part).toEqual(world.audio.parts[0]);
});

test("Slower in the middle of the line begins it anew, and the ball with it", async () => {
  const { world, change } = await openLine({ comes: "stands" });
  await expectStarted(world, 1);
  const { ends = [] } = gift.spoken.clip?.timing ?? {};
  await expect.poll(ballPhase, { interval: 4 }).toBe("waiting");
  soundTo(world, gift.spoken, (ends[2] ?? 0) - 0.05);
  await expect.poll(wordUnderBall, { interval: 4 }).toBe("come");

  change({ slowerTaps: 1 });
  await expectStarted(world, 2);
  soundTo(world, gift.spoken, (ends[0] ?? 0) - 0.05);
  await expect.poll(wordUnderBall, { interval: 4 }).toBe("have");
});

test("a line that nobody recorded stands there whole, and the talk goes on", async () => {
  const { clip: _, ...unrecorded } = gift.spoken;
  const { world, events } = await openLine({ line: unrecorded });

  await expect.poll(meaningsShown, { interval: 4 }).toEqual(giftWords);
  await expect.poll(() => events, { interval: 4 }).toEqual([{ type: "heard", hasFailed: true }]);
  expect(world.audio.started).toEqual([]);
});

test("the voice stops when the Learner speaks, and a line that was still growing stands there whole", async () => {
  const { world, events, change } = await openLine();
  await expectStarted(world, 1);
  soundTo(world, gift.spoken, 0.3);

  change({ isHushed: true });
  expect(world.audio.clipTime()).toBeUndefined();
  await expect.poll(meaningsShown, { interval: 4 }).toEqual(giftWords);
  await expect.poll(() => events, { interval: 4 }).toEqual([{ type: "heard", hasFailed: false }]);
  change({ isHushed: false });
  expect(world.audio.started).toHaveLength(1);
});

test.each(["grows", "stands"] as const)(
  "without a sound a line that %s stands there whole at once, and says so",
  async (comes) => {
    const { world, events } = await openLine({ comes });
    await expectStarted(world, 1);
    world.audio.fail(new ClipPlaybackError("no signal"));

    await expect.element(noSound).toBeVisible();
    expect(meaningsShown()).toEqual(giftWords);
    await expect.poll(() => events, { interval: 4 }).toEqual([{ type: "heard", hasFailed: true }]);
    expect(world.audio.started).toHaveLength(1);
  },
);

test("with the sound off the line stands there whole and nothing is played, also not a word", async () => {
  const world = talkWorld();
  world.switches.soundOff.set(true);
  const { events } = await openLine({}, world);

  expect(meaningsShown()).toEqual(giftWords);
  await word("maa").click();
  expect(world.audio.started).toEqual([]);
  expect(world.audio.parts).toEqual([]);
  expect(events).toEqual([{ type: "heard", hasFailed: false }]);
});

test("with less motion the words come all the same, without a ball in the air", async () => {
  const { world } = await openLine({}, talkWorld(true));
  await expectStarted(world, 1);
  const { starts = [] } = gift.spoken.clip?.timing ?? {};
  soundTo(world, gift.spoken, (starts[1] ?? 0) + 0.06);
  await expect.poll(meaningsShown, { interval: 4 }).toEqual(giftWords.slice(0, 2));
});

test("a line that the Learner chose has Change beside it", async () => {
  const { events } = await openLine({ comes: "stands", canChange: true });
  await page.getByRole("button", { name: "Change" }).click();
  expect(events).toContainEqual({ type: "change" });
});

async function openSaid(world: TalkWorld = talkWorld()) {
  await page.viewport(390, 844);
  const events: SaidPageEvent[] = [];
  mountTalk(world, (voice) => (
    <TalkScreen ground="stairs">
      <SaidPage
        line={like.spoken}
        meaning={like.meaning}
        voice={voice}
        onEvent={(event) => events.push(event)}
      />
    </TalkScreen>
  ));
  return { world, events };
}

test("the page with tones says the line once and then waits, and Play says it again", async () => {
  const { world, events } = await openSaid();
  await expectStarted(world, 1);
  expect(meaningsShown()).toEqual([]);
  await finishClip(world);
  await expect.poll(meaningsShown, { interval: 4 }).toEqual(["like", "very much", "polite word"]);
  await expect.poll(() => events, { interval: 4 }).toEqual([{ type: "heard", hasFailed: false }]);
  pass(world, 60_000);
  expect(events).toHaveLength(1);

  await page.getByRole("button", { name: "Play" }).click();
  await expectStarted(world, 2);
  expect(meaningsShown()).toHaveLength(3);
});

const onceMore = page.getByRole("button", { name: "Say it once more" });

test("a tap on a word only sounds, and the line comes once more with the word that was tapped last", async () => {
  const { world, events } = await openSaid();
  await expectStarted(world, 1);
  await finishClip(world);
  await expect.element(page.getByText("Missed a word? Tap it to hear it.")).toBeVisible();
  await expect.element(onceMore).not.toBeInTheDocument();

  await word("mâak").click();
  await word("chɔ̂ɔp").click();
  expect(soundingWords()).toEqual(["like"]);
  pass(world, 2000);
  expect(soundingWords()).toEqual([]);
  expect(events.map(({ type }) => type)).toEqual(["heard"]);

  await onceMore.click();
  expect(events.slice(1)).toEqual([{ type: "again", word: 0 }]);
});

test("Play instead of the rest of a word says the line", async () => {
  const { world, events } = await openSaid();
  await expectStarted(world, 1);
  await finishClip(world);

  await word("mâak").click();
  await page.getByRole("button", { name: "Play" }).click();
  await expectStarted(world, 2);
  pass(world, 1500);
  expect(events.map(({ type }) => type)).toEqual(["heard"]);
  expect(soundingWords()).toEqual([]);
});

test("the page with tones works when no clip loads: all words stand there, and the line can come once more", async () => {
  const { world, events } = await openSaid();
  await expectStarted(world, 1);
  world.audio.fail(new ClipPlaybackError("no signal"));
  await expect.element(noSound).toBeVisible();
  expect(meaningsShown()).toHaveLength(3);

  await word("mâak").click();
  await onceMore.click();
  await page.getByRole("button", { name: "Go on" }).click();
  expect(events).toEqual([
    { type: "heard", hasFailed: true },
    { type: "again", word: 1 },
    { type: "go" },
  ]);
});

test("with the sound off the page with tones has no Play, and a tap asks for the word once more", async () => {
  const world = talkWorld();
  world.switches.soundOff.set(true);
  const { events } = await openSaid(world);

  await expect.element(page.getByRole("button", { name: "Play" })).not.toBeInTheDocument();
  await expect.element(page.getByText("Missed a word? Tap it.")).toBeVisible();
  await word("mâak").click();
  await onceMore.click();
  expect(events).toEqual([
    { type: "heard", hasFailed: false },
    { type: "again", word: 1 },
  ]);
});

function meaningsShown(): readonly (string | null)[] {
  return [...document.querySelectorAll('[data-slot="word-meaning"][data-there="true"]')].map(
    ({ textContent }) => textContent,
  );
}

function soundingWords(): readonly (string | null | undefined)[] {
  return [...document.querySelectorAll('[data-slot="talk-word"][data-sounds]')].map(
    (one) => one.querySelector('[data-slot="word-meaning"]')?.textContent,
  );
}

function ballPhase(): string | undefined {
  return document.querySelector<HTMLElement>('[data-slot="talk-words"]')?.dataset["ride"];
}

function wordUnderBall(): string | null | undefined {
  const ball = document.querySelector('[data-slot="ball"]')?.getBoundingClientRect();
  const middle = ball === undefined ? Number.NaN : (ball.left + ball.right) / 2;
  const under = [...document.querySelectorAll('[data-slot="talk-word"]')].findLast(
    (one) => one.getBoundingClientRect().left <= middle + 8,
  );
  return under?.querySelector('[data-slot="word-meaning"]')?.textContent;
}

function placesOfWords(): readonly number[] {
  return [...document.querySelectorAll('[data-slot="talk-word"]')].map(
    (one) => one.getBoundingClientRect().left,
  );
}
