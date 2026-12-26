import { expect, test } from "vitest";
import {
  soundsButtons,
  openSounds,
  repeatTimeOf,
  soundsRun,
  type SoundsEvent,
  type SoundsRun,
} from "../src/features/sounds/sounds-run.ts";

const said: SoundsEvent = { type: "said", failed: false, words: 2 };

test("Play says the words one after another, and then the screen counts as heard", () => {
  let run = after(openSounds(0), { type: "asked" });
  expect(run.saying).toEqual({ kind: "list", word: 0, part: "sounds" });
  expect(soundsButtons(run)).toEqual({ main: "stop", isReady: false });
  run = after(run, said);
  expect(run.saying).toEqual({ kind: "list", word: 1, part: "pause" });
  run = after(run, { type: "neared", words: 2 });
  expect(run.saying?.part).toBe("near");
  run = after(run, { type: "started" });
  expect(run.saying?.part).toBe("sounds");
  run = after(run, said);
  expect([run.saying, run.heard.has(0)]).toEqual([undefined, true]);
  expect(soundsButtons(run)).toEqual({ main: "play", isReady: true });
});

test("a word that cannot play goes on to the next, and says so to the end", () => {
  let run = after(openSounds(0), { type: "asked" }, { ...said, failed: true });
  expect([run.saying?.word, run.hasFailed]).toEqual([1, true]);
  run = after(run, { type: "started" }, said);
  expect([run.hasFailed, run.heard.has(0)]).toEqual([true, true]);
  expect(after(run, { type: "asked" }).hasFailed).toBe(false);
});

test("a word to repeat stays the word of the list until the next one comes near", () => {
  let run = after(openSounds(3), { type: "asked" }, { ...said, repeatTime: 1800 });
  expect(run.saying).toEqual({ kind: "list", word: 0, part: "repeat", repeatTime: 1800 });
  expect(soundsButtons(run), "Stop says that the list goes on").toEqual({
    main: "stop",
    isReady: false,
  });
  expect(after(run, { type: "stopped" }).heard.has(3)).toBe(true);
  run = after(run, { type: "neared", words: 2 });
  expect(run.saying).toEqual({ kind: "list", word: 1, part: "near" });
  run = after(run, { type: "started" }, { ...said, repeatTime: 1800 });
  expect(run.saying, "the last word is repeated too").toMatchObject({ word: 1, part: "repeat" });
  expect(soundsButtons(run), "and nobody has to wait for Next").toEqual({
    main: "stop",
    isReady: true,
  });
  expect(after(run, { type: "neared", words: 2 }).saying).toBeUndefined();
});

test("nobody has to repeat a word that did not sound", () => {
  const run = after(openSounds(3), { type: "asked" }, { ...said, failed: true, repeatTime: 1800 });
  expect(run.saying).toEqual({ kind: "list", word: 1, part: "pause" });
});

test("the time to repeat a word is as long as the word took, and 0.8 s more", () => {
  expect(repeatTimeOf(1.2, 1)).toBeCloseTo(2000);
  expect(repeatTimeOf(1.2, 0.75)).toBeCloseTo(2400);
});

test("a list in which no word could play does not count as heard", () => {
  const failed: SoundsEvent = { ...said, failed: true };
  const run = after(openSounds(0), { type: "asked" }, failed, { type: "started" }, failed);
  expect([run.saying, run.hasFailed, run.heard.has(0)]).toEqual([undefined, true, false]);
  expect(soundsButtons(run)).toEqual({ main: "play", isReady: false });
});

test("a tap on one word stops the list and does not count as hearing it", () => {
  const run = after(openSounds(1), { type: "asked" }, { type: "tapped", word: 1 });
  expect(run.saying).toEqual({ kind: "one", word: 1, part: "sounds" });
  const over = after(run, said);
  expect([over.saying, over.heard.has(1)]).toEqual([undefined, false]);
  expect(soundsButtons(over)).toEqual({ main: "play", isReady: false });
  expect(after(run, { type: "stopped" }).heard.has(1)).toBe(false);
});

test("on a heard screen a single word leaves Next as it is", () => {
  const heard = after(openSounds(0), { type: "asked" }, { type: "stopped" });
  expect(soundsButtons(after(heard, { type: "tapped", word: 0 }))).toEqual({
    main: "stop",
    isReady: true,
  });
});

test("Next brings a screen that plays once it stands still, and the white arrow one that waits", () => {
  const next = after(openSounds(0), { type: "went", to: 1, way: "next", plays: true });
  expect([next.waits, next.isStill]).toEqual([true, false]);
  expect(soundsButtons(next), "Next stays Next on the way").toEqual({
    main: "play",
    isReady: true,
  });
  expect(after(next, { type: "still" })).toMatchObject({ waits: true, isStill: true });
  const skipped = after(openSounds(0), { type: "went", to: 1, way: "next", plays: false });
  expect(soundsButtons(skipped)).toEqual({ main: "play", isReady: false });
  expect(after(openSounds(0), { type: "went", to: 1, way: "at-once", plays: false }).isStill).toBe(
    true,
  );
});

test("a finger that takes the words ends what is said, and stop counts as heard", () => {
  const run = after(openSounds(0), { type: "asked" }, { type: "moved" });
  expect([run.saying, run.isStill, run.heard.has(0)]).toEqual([undefined, false, true]);
});

function after(run: SoundsRun, ...events: readonly SoundsEvent[]): SoundsRun {
  return events.reduce(soundsRun, run);
}
