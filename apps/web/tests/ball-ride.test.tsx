import { politeWords, type PhraseLine } from "@streetthai/content";
import { designTokens, toneStrokePath, tones } from "@streetthai/ui";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { useClipPlayback } from "../src/audio/use-clip-playback.ts";
import { ToneSyllables } from "../src/components/tone-syllables.tsx";
import { browserMotion } from "../src/ride/ride-motion.ts";
import { useBallRide } from "../src/ride/use-ball-ride.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { changeSize, choosePoliteWord, rgb } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";
import {
  firstSound,
  running,
  flight,
  growth,
  hop,
  phrases,
  mountScreen,
  phraseCard,
  shortCard,
  slower,
  sound,
  playTo,
  timingOf,
  momentAt,
  pointAt,
  expectPhase,
  expectStandingOnEachSyllable,
  expectAtRest,
  slot,
  isShown,
  fills,
  paintedSyllables,
  strokeOpacities,
  strokePoint,
  strokePoints,
  rowTop,
  wordOffsets,
  wordBoxes,
  wordsUnderBall,
  showLastRow,
  centreOf,
  widthOf,
  distance,
  expectNear,
} from "./ball-ride-harness.tsx";
import {
  mountCard,
  play,
  playButton,
  startLeaving,
  startRiding,
  useRideOnPage,
} from "./ride-on-page.ts";

useRideOnPage("ball-ride-test");

test("the ring waits on the first stroke and the ball stays in Play until the clip sounds", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  expect(isShown("ring")).toBe(true);
  expectNear(centreOf(slot("ring")), strokePoint(0, 0));
  expect(isShown("ball")).toBe(false);

  await play().click();
  await expectPhase("waiting");
  motion.advance(500);
  const { length } = timingOf(line);
  for (const position of [0, firstSound, firstSound + 0.01]) {
    audio.setClipTime({ position, length });
    motion.advance(500);
    motion.advance(500);
  }

  await expectPhase("waiting");
  expect(isShown("ring")).toBe(true);
  expect(isShown("ball")).toBe(false);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  await expect.element(play()).toHaveAttribute("data-ball", "home");

  audio.setClipTime({ position: running, length });
  motion.advance();

  await expectPhase("leaving");
  expect(isShown("ring")).toBe(false);
  await expect.element(play()).toHaveAttribute("data-ball", "away");
  expect(widthOf(slot("ball"))).toBe(0);
  for (const step of [1, 2]) {
    const position = running + (step * growth) / 2000;
    playTo({ audio, motion, line, position });
    expectNear(centreOf(slot("ball")), pointAt(line, position));
  }
  await expectPhase("riding");
  expect(widthOf(slot("ball"))).toBeGreaterThan(0);
});

test.each(["light", "dark"] as const)(
  "in %s the ball rides every stroke where the player says the voice is, and goes home at the end",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const { audio, motion, line } = await mountCard(shortCard());
    const { syllables } = line;
    const { length } = timingOf(line);
    await startRiding({ audio, motion, line });

    for (let position = 0.205; position < length; position += 0.04) {
      playTo({ audio, motion, line, position });
      const moment = momentAt(line, position);
      if (position > (timingOf(line).starts[moment.index] ?? 0) + hop) {
        expectNear(centreOf(slot("ball")), pointAt(line, position));
      }
      const filled = fills().flatMap((path) => (path === null ? [] : [path]));
      expect(filled).toHaveLength(moment.index + 1);
      expect(filled.slice(0, -1)).toEqual(
        syllables.slice(0, moment.index).map(({ tone }) => toneStrokePath(tone, 1)),
      );
    }
    expect(strokeOpacities()).toEqual(syllables.map(() => (theme === "dark" ? "0.56" : "0.75")));

    audio.finish();
    await expectPhase("returning");
    expect(strokeOpacities()).toEqual(syllables.map(() => "1"));
    await expect.element(play()).toHaveAttribute("aria-pressed", "false");
    motion.advance();
    motion.advance(flight - 1);
    expect(distance(centreOf(slot("ball")), centreOf(play().element()))).toBeLessThan(2);
    motion.advance(1);

    await expectPhase("home");
    expectAtRest(motion);
  },
);

test.each(["light", "dark"] as const)(
  "in %s every word, stroke and fill keeps its tone's colour at rest, while it plays and after a failure",
  async (theme) => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const { audio, motion, line } = await mountCard(phraseCard("order-holy-basil"));
    expect(new Set(line.syllables.map(({ tone }) => tone)).size).toBe(tones.length);
    const toneColours = line.syllables.map(({ tone }) => {
      const colour = rgb(designTokens[theme].tone[tone]);
      return { word: colour, wordOpacity: "1", stroke: colour, fill: colour };
    });
    expect(paintedSyllables()).toEqual(toneColours);

    await play().click();
    await expectPhase("waiting");
    expect(paintedSyllables()).toEqual(toneColours);

    sound({ audio, motion, line });
    const { starts, ends } = timingOf(line);
    for (const [index, start] of starts.entries()) {
      const position = Math.max(running + 0.01, (start + (ends[index] ?? start)) / 2);
      playTo({ audio, motion, line, position });
      if (index > 0) await expectPhase("riding");
      expect(fills().filter((path) => path !== null)).toHaveLength(index + 1);
      expect(paintedSyllables(), `voice on syllable ${index}`).toEqual(toneColours);
    }

    audio.fail(new ClipPlaybackError(line.clip?.url ?? ""));
    await expect.element(page.getByRole("alert")).toBeVisible();
    await expectPhase("returning");
    expect(paintedSyllables()).toEqual(toneColours);
    motion.advance();
    motion.advance(flight);
    await expectPhase("home");
    expect(paintedSyllables()).toEqual(toneColours);
  },
);

describe("a second tap stops the clip and brings the ball home", () => {
  test("before the clip sounds", async () => {
    const { audio, motion } = await mountCard(shortCard());
    await play().click();
    await play().click();

    await expectPhase("home");
    expect(audio.stops).toBe(1);
    motion.advance();
    expectAtRest(motion);
  });

  test("while it grows on the first stroke: it shrinks away from there", async () => {
    const { audio, motion, line } = await mountCard(shortCard());
    await startLeaving({ audio, motion, line });
    motion.advance(growth / 2);
    const turnedAt = centreOf(slot("ball"));

    await play().click();
    await expectPhase("returning");
    expect(audio.stops).toBe(1);
    motion.advance(16);
    expectNear(centreOf(slot("ball")), turnedAt);
    motion.advance(flight);

    await expectPhase("home");
    expectAtRest(motion);
  });

  test("on the strokes of the first row and of the last", async () => {
    const { audio, motion, line } = await mountCard(shortCard());
    for (const position of [0.3, 1.5]) {
      await startRiding({ audio, motion, line });
      playTo({ audio, motion, line, position });
      await play().click();
      await expectPhase("returning");
      motion.advance();
      motion.advance(flight);
      await expectPhase("home");
      motion.advance();
      expectAtRest(motion);
    }
    expect(audio.stops).toBe(2);
  });
});

test("a new tap wins while the ball is on its way home, and the ball shrinks there and starts again", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  playTo({ audio, motion, line, position: 1.5 });
  await play().click();
  await expectPhase("returning");
  motion.advance();
  motion.advance(60);

  await play().click();
  expect(audio.started).toHaveLength(2);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  const { length } = timingOf(line);
  audio.setClipTime({ position: firstSound, length });
  motion.advance(1);
  const caughtAt = centreOf(slot("ball"));
  audio.setClipTime({ position: running, length });
  motion.advance(1);
  await expectPhase("leaving");
  expect(distance(centreOf(slot("ball")), caughtAt)).toBeLessThan(4);
  const landing = running + growth / 1000;
  playTo({ audio, motion, line, position: landing });
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), pointAt(line, landing));
});

test("the ball that lands while a new clip loads waits in Play", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  await play().click();
  await play().click();
  motion.advance();
  motion.advance(flight);

  await expectPhase("waiting");
  expect(isShown("ring")).toBe(true);
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
});

test("taps faster than a render each count", async () => {
  const { audio, motion } = await mountCard(shortCard());
  const button = playButton();

  for (let tap = 0; tap < 5; tap += 1) button.click();
  expect([audio.started.length, audio.stops]).toEqual([3, 2]);
  await expectPhase("waiting");
  button.click();

  await expectPhase("home");
  expect(audio.stops).toBe(3);
  motion.advance();
  expectAtRest(motion);
});

test("the ball stays on its stroke when the page scrolls or the phrase steps down a size", async () => {
  const card = phraseCard("order-holy-basil");
  await page.viewport(900, 500);
  const { audio, motion, line } = await mountCard(card);
  await startRiding({ audio, motion, line });
  playTo({ audio, motion, line, position: 1.5 });
  const wide = sizeOfWords();

  await changeSize(360, 500);
  await expect.poll(sizeOfWords).not.toBe(wide);
  window.scrollBy(0, 40);
  playTo({ audio, motion, line, position: 1.55 });

  expectNear(centreOf(slot("ball")), pointAt(line, 1.55));
});

test("a row under the dock scrolls into view when the voice reaches it", async () => {
  await zoomText(2);
  const { audio, motion, line } = await mountCard(
    phraseCard("order-holy-basil"),
    new FakeRideMotion(true),
  );
  await play().click();
  sound({ audio, motion, line });
  for (const [index, start] of timingOf(line).starts.entries()) {
    playTo({ audio, motion, line, position: start + 0.02 });
    await expectPhase("riding");
    const ball = centreOf(slot("ball"));
    const dock = slot("screen-footer").getBoundingClientRect();
    expect(ball.y, `syllable ${index}`).toBeGreaterThan(0);
    expect(ball.y, `syllable ${index}`).toBeLessThan(dock.top);
  }
});

test("with reduced motion the ball stands on each syllable in turn and the stroke still fills", async () => {
  const motion = new FakeRideMotion(true);
  const { audio, line } = await mountCard(shortCard(), motion);
  await play().click();
  sound({ audio, motion, line });

  await expectStandingOnEachSyllable({ audio, motion, line });
  await play().click();
  await expectPhase("home");
  motion.advance();
  expectAtRest(motion);
  expect(audio.stops).toBe(1);
});

test("a learner whose device asks for reduced motion gets the standing ball", async () => {
  const { audio, line } = await mountCard(shortCard(), browserMotion);
  const { starts, length } = timingOf(line);
  const target = (starts[1] ?? 0) + 0.02;
  await play().click();
  let position = firstSound;
  await expect
    .poll(
      () => {
        audio.setClipTime({ position, length });
        position = Math.min(target, position + 0.02);
        return slot("talk-words").dataset["ride"];
      },
      { interval: 4 },
    )
    .toBe("riding");
  audio.setClipTime({ position: target, length });
  await expect.poll(() => distance(centreOf(slot("ball")), strokePoint(1, 0.5))).toBeLessThan(1);
});

test("a clip that fails sends the ball home and shows the error line", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  audio.fail(new ClipPlaybackError(audio.started[0] ?? ""));

  await expectPhase("returning");
  await expect.element(page.getByRole("alert")).toBeVisible();
  motion.advance();
  motion.advance(flight);
  await expectPhase("home");
  expectAtRest(motion);

  await play().click();
  await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  audio.fail(new ClipPlaybackError(audio.started[0] ?? ""));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await expectPhase("home");
});

test("without a clip the strokes show and there is no Play, ring or ball", async () => {
  const card = shortCard();
  const { clip: _clip, ...silent } = card.lines.male;
  const silentCard = { ...card, lines: { ...card.lines, male: silent } };
  await mountCard(silentCard, new FakeRideMotion(), {
    content: {
      ...frozenCatalog,
      getPhrase: async (id) => (id === card.id ? silentCard : frozenCatalog.getPhrase(id)),
    },
  });

  expect(document.querySelectorAll('[data-slot="tone-stroke"]').length).toBeGreaterThan(0);
  await expect.element(play()).not.toBeInTheDocument();
  expect(document.querySelector('[data-slot="ring"], [data-slot="ball"]')).toBeNull();
});

test("another polite word mid-ride stops the clip, plays the line with that word and leaves no stray ball", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });

  await page.getByRole("button", { name: "More" }).click();
  await choosePoliteWord("female");
  expect(audio.started.at(-1)).toBe(shortCard().lines.female.clip?.url);
  audio.finish();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expectPhase("home");
  expectAtRest(motion);
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");

  await startRiding({ audio, motion, line });
  expect(audio.started.at(-1)).toBe(shortCard().lines.female.clip?.url);
});

test("another polite word and back mid-ride leaves Play ready, not playing", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });

  await page.getByRole("button", { name: "More" }).click();
  await choosePoliteWord("female");
  await page.getByRole("radio", { name: politeWords.male.thai }).click();
  await expect.poll(() => audio.started.at(-1)).toBe(shortCard().lines.male.clip?.url);
  audio.finish();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await expectPhase("home");
  expectAtRest(motion);

  await startRiding({ audio, motion, line });
  expect(audio.started.at(-1)).toBe(line.clip?.url);
});

test.each([1, 0.75])("at %sx the ball moves on at the speed of the voice", async (speed) => {
  const { audio, motion, line } = await mountCard(shortCard());
  if (speed !== 1) {
    await slower().click();
    audio.finish();
    await expectPhase("home");
  }
  await startRiding({ audio, motion, line });
  const { starts, ends } = timingOf(line);
  const from = (starts[0] ?? 0) + 0.02;
  playTo({ audio, motion, line, position: Math.max(from, running + growth / 1000) });
  const position = audio.clipTime()?.position ?? 0;
  expect(position + 0.04).toBeLessThan(ends[0] ?? 0);

  motion.advance(40);

  expectNear(centreOf(slot("ball")), pointAt(line, position + 0.04 * speed), 0.2);
});

test("Slower tapped mid-ride slows the voice and the ball where they are, and tapped again speeds them up", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  playTo({ audio, motion, line, position: 0.8 });
  const tappedAt = centreOf(slot("ball"));

  for (const [speed, position] of [
    [0.75, 1.1],
    [1, 1.45],
  ] as const) {
    await slower().click();
    await expect.poll(() => audio.speed, { interval: 4 }).toBe(speed);
    if (speed === 0.75) expectNear(centreOf(slot("ball")), tappedAt);
    await expectPhase("riding");
    playTo({ audio, motion, line, position });
    expectNear(centreOf(slot("ball")), pointAt(line, position));
  }
  expect([audio.started.length, audio.stops]).toEqual([1, 0]);
});

test("More opened mid-ride leaves the voice and the ball alone", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });
  await page.getByRole("button", { name: "More" }).click();
  await expect.element(page.getByRole("dialog", { name: "More" })).toBeVisible();
  playTo({ audio, motion, line, position: 1.1 });
  await expectPhase("riding");
  expectNear(centreOf(slot("ball")), pointAt(line, 1.1));
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  playTo({ audio, motion, line, position: 1.45 });
  expectNear(centreOf(slot("ball")), pointAt(line, 1.45));

  await page.getByRole("button", { name: "More" }).click();
  audio.finish();
  await expectPhase("returning");
  motion.advance();
  motion.advance(flight);
  await expectPhase("home");
  expectAtRest(motion);
  expect(audio.stops).toBe(0);
});

test("leaving the screen while the ball grows stops the clip and every frame", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startLeaving({ audio, motion, line });
  motion.advance(100);

  await page.getByRole("link", { name: /^Back to / }).click();

  await expect.poll(() => document.querySelector('[data-slot="one-phrase"]')).toBeNull();
  expect(audio.stops).toBe(1);
  expect(motion.running).toBe(false);
  expect(document.querySelector('[data-slot="ball"]')).toBeNull();
});

test("a phrase without a Play button grows its ball on the first stroke and shrinks it away", async () => {
  const line = shortCard().lines.male;
  const audio = new FakeAudioPlayer();
  const motion = new FakeRideMotion();
  mountScreen(function Row() {
    const playback = useClipPlayback({ audio, url: line.clip?.url });
    const ride = useBallRide({ playback, line, motion });
    return (
      <button type="button" onClick={playback.toggle}>
        <ToneSyllables syllables={line.syllables} size="list" ride={ride} />
      </button>
    );
  });
  const row = page.getByRole("button");
  await row.click();
  await expectPhase("waiting");
  sound({ audio, motion, line });
  motion.advance(70);
  await expectPhase("leaving");
  expectNear(centreOf(slot("ball")), pointAt(line, running + 0.07));
  expect(widthOf(slot("ball"))).toBeLessThan(10);
  motion.advance(70);
  await expectPhase("riding");
  expect(widthOf(slot("ball"))).toBeCloseTo(18, 0);

  await row.click();
  await expectPhase("returning");
  motion.advance();
  motion.advance(140);
  await expectPhase("home");
  expectAtRest(motion);
});

describe("the ball never crosses a word and the words never move", () => {
  const longestFirst = phrases
    .filter(({ id }) => frozenCatalog.currentId(id) === id)
    .toSorted((one, other) => other.lines.male.syllables.length - one.lines.male.syllables.length);

  /** A phrase whose every way of the ball another one has shown already at this zoom is not played again. */
  test.each([1, 1.5, 2])("at zoom %s, on every way from tone to tone", async (zoom) => {
    await zoomText(zoom);
    const shown = new Set<string>();
    const { audio, motion, change } = await mountCard(shortCard());
    for (const card of longestFirst) {
      const line = await change(card);
      const ways = waysOfBall(line);
      if (ways.every((way) => shown.has(way))) continue;
      for (const way of ways) shown.add(way);
      window.scrollTo(0, document.documentElement.scrollHeight);
      playButton().click();
      await expectPhase("waiting");
      const layout = wordOffsets();
      sound({ audio, motion, line });
      await expectPhase("leaving");
      const strokes = line.syllables.map((_, index) => strokePoints(index));
      const tops = line.syllables.map((_, index) => rowTop(index));
      const ball = slot("ball");
      const { starts, length } = timingOf(line);
      const strays: string[] = [];
      for (let position = running; position < length; position += 0.02) {
        playTo({ audio, motion, line, position });
        const { index } = momentAt(line, position);
        const near = strokes.slice(Math.max(0, index - 1), index + 1).flat();
        const newRow = index > 0 && tops[index] !== tops[index - 1];
        const landed = position > (starts[index] ?? 0) + hop;
        const centre = centreOf(ball);
        const gap = Math.min(...near.map((point) => distance(centre, point)));
        if ((newRow || landed) && gap > 4 * zoom) {
          strays.push(`${card.id} on ${index} at ${position.toFixed(2)}`);
        }
      }
      await expectPhase("riding");
      expect(strays).toEqual([]);

      audio.finish();
      await expectPhase("returning");
      showLastRow();
      const words = wordBoxes();
      const covered: string[] = [];
      for (let time = 0; time < flight; time += 20) {
        motion.advance(20);
        if (time <= 60) continue;
        for (const word of wordsUnderBall(words, ball)) {
          covered.push(`${card.id} over word ${word} flying home at ${time}`);
        }
      }
      expect(covered).toEqual([]);
      expect(wordOffsets()).toEqual(layout);
      motion.advance(flight);
      await expectPhase("home");
    }
  });
});

/** The ways of the ball in a line as it is laid out: from tone to tone, on a row or to the next one, and home. */
function waysOfBall({ syllables }: PhraseLine): readonly string[] {
  const rows = [...new Set(syllables.map((_, index) => rowTop(index)))];
  const end = strokePoints(syllables.length - 1).at(-1)?.x ?? 0;
  const part = Math.floor((3 * end) / window.innerWidth);
  return syllables.map(({ tone }, index) => {
    const before = syllables[index - 1];
    if (before === undefined)
      return `home from part ${part} of row ${rows.length}, ${syllables.at(-1)?.tone}`;
    const isNewRow = rowTop(index) !== rowTop(index - 1);
    return `${before.tone} to ${tone}${isNewRow ? " on a new row" : ""}`;
  });
}

function sizeOfWords(): string {
  return getComputedStyle(slot("talk-words")).fontSize;
}
