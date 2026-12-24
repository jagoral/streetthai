import { designTokens, toneStrokePath, tones } from "@streetthai/ui";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { useClipPlayback } from "../src/audio/use-clip-playback.ts";
import { ToneSyllables } from "../src/components/tone-syllables.tsx";
import { PriceDrillScreen } from "../src/features/price-drill/price-drill-screen.tsx";
import { useBallRide } from "../src/ride/use-ball-ride.ts";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { cardWithClip } from "./phrase-content.ts";
import { pricesWithClips } from "./price-content.ts";
import { rgb } from "./screen-checks.ts";
import { zoomText } from "./zoom-text.ts";
import {
  firstSound,
  running,
  flight,
  growth,
  hop,
  phrases,
  mountCard,
  mountScreen,
  phraseCard,
  shortCard,
  play,
  slower,
  playButton,
  startLeaving,
  startRiding,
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
  centreOf,
  widthOf,
  distance,
  expectNear,
  useRidePage,
} from "./ball-ride-harness.tsx";

useRidePage();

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
  const wide = slot("tone-syllables").dataset["size"];

  await page.viewport(360, 500);
  await expect.poll(() => slot("tone-syllables").dataset["size"]).not.toBe(wide);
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
  const audio = new FakeAudioPlayer();
  const { line } = await mountCard(shortCard(), undefined, audio);
  const { starts, length } = timingOf(line);
  const target = (starts[1] ?? 0) + 0.02;
  await play().click();
  let position = firstSound;
  await expect
    .poll(
      () => {
        audio.setClipTime({ position, length });
        position = Math.min(target, position + 0.02);
        return slot("tone-syllables").dataset["ride"];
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
  await mountCard(cardWithClip("female"));

  expect(document.querySelectorAll('[data-slot="tone-stroke"]').length).toBeGreaterThan(0);
  await expect.element(play()).not.toBeInTheDocument();
  expect(document.querySelector('[data-slot="ring"], [data-slot="ball"]')).toBeNull();
});

test("changing the voice mid-ride stops the clip and leaves no stray ball", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });

  await page.getByRole("button", { name: "More" }).click();
  await page.getByRole("button", { name: "Voice Male" }).click();

  await expect.element(page.getByRole("button", { name: "Voice Female" })).toBeVisible();
  await expectPhase("home");
  expect(audio.stops).toBe(1);
  expectAtRest(motion);
  await userEvent.keyboard("{Escape}");
  await expect.element(play()).toHaveAttribute("aria-pressed", "false");

  await startRiding({ audio, motion, line });
  expect(audio.started.at(-1)).toBe(shortCard().lines.female.clip?.url);
});

test("changing the voice away and back mid-ride leaves Play ready, not playing", async () => {
  const { audio, motion, line } = await mountCard(shortCard());
  await startRiding({ audio, motion, line });

  await page.getByRole("button", { name: "More" }).click();
  for (const [from, to] of [
    ["Male", "Female"],
    ["Female", "Male"],
  ]) {
    await page.getByRole("button", { name: `Voice ${from}` }).click();
    await expect.element(page.getByRole("button", { name: `Voice ${to}` })).toBeVisible();
  }
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();

  await expect.element(play()).toHaveAttribute("aria-pressed", "false");
  await expectPhase("home");
  expectAtRest(motion);
  expect([audio.started.length, audio.stops]).toEqual([1, 1]);

  await startRiding({ audio, motion, line });
  expect(audio.started).toEqual([line.clip?.url, line.clip?.url]);
});

test.each([1, 0.75])("at %sx the ball moves on at the speed of the voice", async (speed) => {
  const { audio, motion, line } = await mountCard(shortCard());
  if (speed !== 1) await slower().click();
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

  await page.getByRole("link", { name: "Back to Phrases" }).click();

  await expect.element(page.getByText("the list")).toBeVisible();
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

test("in price practice Play is the new button and the ball never leaves it", async () => {
  const audio = new FakeAudioPlayer();
  mountScreen(() => <PriceDrillScreen prices={pricesWithClips()} audio={audio} />);
  await page.getByRole("button", { name: "Start" }).click();
  const replay = page.getByRole("button", { name: "Replay" });

  for (const [answered, width] of [
    [false, 92],
    [true, 60],
  ] as const) {
    if (answered) await page.getByRole("button", { name: "1000 baht" }).click();
    if (answered) await replay.click();
    audio.setClipTime({ position: 1, length: 4 });
    await expect.element(replay).toHaveAttribute("aria-pressed", "true");
    await expect.element(replay).toHaveAttribute("data-ball", "home");
    expect(widthOf(replay.element())).toBe(width);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
    expect(document.querySelector('[data-slot="ring"], [data-slot="ball"]')).toBeNull();
    await replay.click();
    await expect.element(replay).toHaveAttribute("aria-pressed", "false");
  }
});

describe("the ball never crosses a word and the words never move", () => {
  const groupSize = 10;
  const groups = [1, 1.5, 2].flatMap((zoom) =>
    phrases.flatMap((_, index) =>
      index % groupSize === 0
        ? [{ zoom, from: index + 1, cards: phrases.slice(index, index + groupSize) }]
        : [],
    ),
  );

  test.each(groups)("at zoom $zoom, in the phrases from number $from", async ({ zoom, cards }) => {
    await zoomText(zoom);
    for (const card of cards) {
      const { audio, motion, line, unmount } = await mountCard(card);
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
      unmount();
    }
  });
});
