import { expect, test } from "vitest";
import { distanceInto } from "../src/features/words/glide-scroll.ts";
import {
  noPlayAll,
  passedOver,
  pauseAfter,
  playAllAfter,
  timeToSay,
  type PlayAll,
  type PlayAllEvent,
  type PlayAllWord,
} from "../src/features/words/play-all.ts";

const next: PlayAllEvent = { type: "next", slides: true };
const spoken: readonly PlayAllWord[] = ["one", "two", "three"].map((id) => ({ id, length: 1 }));
const withGap: readonly PlayAllWord[] = [
  { id: "one", length: undefined },
  { id: "two", length: 1 },
  { id: "three", length: undefined },
  { id: "four", length: 1 },
];

test("each word sounds, then it is the Learner's turn, then the fill goes on to the next word", () => {
  const steps = ["start", "heard", next, "arrived", "heard", next, "arrived", "heard"] as const;
  const seen = steps.map((_step, index) => placeAfter(steps.slice(0, index + 1)));
  expect(seen).toEqual([
    "0 sounding",
    "0 turn",
    "1 arriving",
    "1 sounding",
    "1 turn",
    "2 arriving",
    "2 sounding",
    "2 turn",
  ]);
});

test("on the stage every word comes into sight before it sounds, and the same word once more sounds at once", () => {
  const start: PlayAllEvent = { type: "start", isNamed: false, isOnStage: true };
  const other: PlayAllEvent = { type: "choose", index: 2, isNamed: false };
  const same: PlayAllEvent = { type: "choose", index: 0, isNamed: false };
  const heard = ["arrived", "heard"] as const;
  const first = playAllAfter(noPlayAll, start, spoken);
  expect(first.at).toEqual({ index: 0, step: "arriving", slides: false });
  const turn = after(heard, spoken, first);
  expect(playAllAfter(turn, same, spoken).at).toEqual({
    index: 0,
    step: "sounding",
    slides: false,
  });
  expect(playAllAfter(turn, other, spoken).at).toEqual({
    index: 2,
    step: "arriving",
    slides: false,
  });
  expect(after([next], spoken, turn).isOnStage).toBe(true);
});

test("after the last word and its turn it is off and has ended, and the next start begins at the first word", () => {
  const end = after(["start", "heard", next, "arrived", "heard", next, "arrived", "heard", next]);
  expect(end.at).toBeUndefined();
  expect(end.hasEnded).toBe(true);
  expect(passedOver(end, spoken)).toBeUndefined();
  const again = playAllAfter(end, { type: "start", isNamed: false }, spoken);
  expect(again.at?.index).toBe(0);
  expect(again.hasEnded).toBe(false);
});

test("words without a clip are passed over and counted at the end", () => {
  const steps = ["start", "heard", next, "arrived", "heard"] as const;
  expect(placeAfter(steps, withGap)).toBe("3 turn");
  const end = after([...steps, next], withGap);
  expect(passedOver(end, withGap)).toBe("2 words did not play.");
});

test("a clip that fails gives no turn, and the line at the end counts it", () => {
  const failed = after(["start", "failed"]);
  expect(failed.at).toEqual({ index: 1, step: "arriving", slides: false });
  const end = after(["arrived", "heard", next, "arrived", "heard", next], spoken, failed);
  expect(passedOver(end, spoken)).toBe("1 word did not play.");
});

test("a tap on a row goes on from there, and a word that failed gets another chance", () => {
  const failed = after(["start", "failed", "arrived", "heard"]);
  const chosen = playAllAfter(failed, { type: "choose", index: 0, isNamed: false }, spoken);
  expect(chosen.at).toEqual({ index: 0, step: "sounding", slides: false });
  expect(chosen.failed).toEqual([]);
  expect(chosen.turn).toBeGreaterThan(failed.turn);
});

test("a word that failed and comes round again counts once at most", () => {
  const failed = after(["start", "heard", next, "arrived", "failed"]);
  const back = playAllAfter(failed, { type: "choose", index: 0, isNamed: false }, spoken);
  const again = after(["heard", next, "arrived"], spoken, back);
  expect(again.failed).toEqual([]);
  expect(after(["failed"], spoken, again).failed).toEqual(["two"]);
});

test("late events change nothing", () => {
  const off = after(["start", "stop"]);
  for (const type of ["heard", "arrived", "failed", "stop"] as const) {
    expect(playAllAfter(off, { type }, spoken)).toBe(off);
  }
  const sounds = after(["start"]);
  expect(playAllAfter(sounds, next, spoken)).toBe(sounds);
  expect(playAllAfter(sounds, { type: "arrived" }, spoken)).toBe(sounds);
});

test("a set without a clip does not start", () => {
  const silent = spoken.map(({ id }) => ({ id, length: undefined }));
  expect(after(["start"], silent)).toBe(noPlayAll);
});

test("a held key aims in silence, and the word it chooses then sounds", () => {
  const aimed = after(["start", { type: "aim", index: 1 }, { type: "aim", index: 2 }]);
  expect(aimed).toMatchObject({ at: { index: 2, step: "aiming" }, turn: 1 });
  expect(after(["heard", "arrived", next], spoken, aimed)).toEqual(aimed);
  expect(after([{ type: "choose", index: 2, isNamed: false }], spoken, aimed)).toMatchObject({
    at: { index: 2, step: "sounding" },
    turn: 2,
  });
});

test("a word that is named first waits before its clip, at the start and after a key", () => {
  const named = after([{ type: "start", isNamed: true }]);
  expect(named).toMatchObject({ at: { index: 0, step: "opening" }, turn: 0 });
  const said = after(["arrived"], spoken, named);
  expect(said).toMatchObject({ at: { index: 0, step: "arriving" }, turn: 0 });
  expect(after(["arrived"], spoken, said)).toMatchObject({ at: { step: "sounding" }, turn: 1 });
  const chosen = after(["start", "heard", { type: "choose", index: 2, isNamed: true }]);
  expect(chosen).toMatchObject({ at: { index: 2, step: "arriving", slides: false }, turn: 1 });
});

test("a longer English word gets more time", () => {
  expect(timeToSay("quarter past seven")).toBe(2140);
  expect(timeToSay("one")).toBe(940);
});

test("the pause is as long as the word and one second more, and at least two seconds", () => {
  expect([0.4, 1, 1.5, 3].map(pauseAfter)).toEqual([2000, 2000, 2500, 4000]);
});

test("the list moves only for a row outside the middle, and never past the top of a high row", () => {
  const band = { top: 100, bottom: 500 };
  expect(distanceInto({ top: 200, bottom: 290 }, band)).toBe(0);
  expect(distanceInto({ top: 450, bottom: 542 }, band)).toBe(42);
  expect(distanceInto({ top: 40, bottom: 132 }, band)).toBe(-60);
  expect(distanceInto({ top: 300, bottom: 900 }, band)).toBe(200);
});

type Step = Exclude<PlayAllEvent["type"], "choose" | "aim" | "next"> | PlayAllEvent;

function after(steps: readonly Step[], words = spoken, from: PlayAll = noPlayAll): PlayAll {
  return steps.reduce(
    (state, step) => playAllAfter(state, typeof step === "string" ? plain(step) : step, words),
    from,
  );
}

function plain(type: Extract<Step, string>): PlayAllEvent {
  return type === "start" ? { type, isNamed: false } : { type };
}

function placeAfter(steps: readonly Step[], words = spoken): string {
  const { at } = after(steps, words);
  return at === undefined ? "off" : `${at.index} ${at.step}`;
}
