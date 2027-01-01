import type { SpokenLine } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  pressRun,
  readyRun,
  speechOf,
  type PressAction,
  type PressRun,
  type SayEvent,
} from "../src/features/daily-talk/press-run.ts";

const syllable = { soundSpelling: "a", tone: "mid", joinsNext: false } as const;

/** A line of three syllables whose recording takes 1.70 s, as "I like it a lot." in the woman's voice. */
const long = lineOf(3, 1.7);
const oneSyllable = lineOf(1, 0.9);

const tap = (at: number): readonly Step[] => [
  ["down", at],
  ["up", at + 80],
];

test("a second tap before half of the recording is too short, and from half of it on the line is said", () => {
  expect(eventsOf(long, [...tap(0), ["down", 840]])).toEqual([
    { type: "began" },
    { type: "tooShort" },
  ]);
  expect(eventsOf(long, [...tap(0), ["down", 860]])).toEqual([
    { type: "began" },
    { type: "said", ms: 860 },
  ]);
});

test("the second time too short in a turn is not said, so that nobody is asked twice", () => {
  const again = { wasTooShort: true };
  expect(eventsOf(long, [...tap(0), ["down", 600]], again)).toEqual([
    { type: "began" },
    { type: "unsaid" },
  ]);
});

test("to hold, and to tap, speak and tap, end in the same event", () => {
  const held = eventsOf(long, [
    ["down", 0],
    ["up", 1200],
  ]);
  expect(held).toEqual([{ type: "began" }, { type: "said", ms: 1200 }]);
  expect(eventsOf(long, [...tap(0), ["down", 1200]])).toEqual(held);
  expect(
    eventsOf(long, [
      ["press", 0],
      ["press", 1200],
    ]),
  ).toEqual(held);
});

test("a press that is too short to hold is a tap, which starts the turn and waits", () => {
  expect(
    eventsOf(long, [
      ["down", 0],
      ["up", 400],
    ]),
  ).toEqual([{ type: "began" }]);
});

test("two taps of a trembling hand only start the turn, and a hold after them still ends it", () => {
  expect(eventsOf(long, [...tap(0), ...tap(300)])).toEqual([{ type: "began" }]);
  expect(eventsOf(long, [...tap(0), ["down", 120], ["up", 1900]])).toEqual([
    { type: "began" },
    { type: "said", ms: 1900 },
  ]);
  expect(eventsOf(oneSyllable, [...tap(0), ...tap(300)])).toEqual([{ type: "began" }]);
});

test("a line of one syllable is said from 150 ms on, and never too short", () => {
  expect(
    eventsOf(oneSyllable, [
      ["down", 0],
      ["up", 200],
    ]),
  ).toEqual([{ type: "began" }, { type: "said", ms: 200 }]);
  expect(eventsOf(oneSyllable, [...tap(0), ["down", 510]])).toEqual([
    { type: "began" },
    { type: "said", ms: 510 },
  ]);
});

test("a turn that the phone or 20 seconds end is ready again, and what follows counts for nothing", () => {
  expect(
    eventsOf(long, [
      ["down", 0],
      ["stop", 900],
      ["up", 1000],
    ]),
  ).toEqual([{ type: "began" }, { type: "readyAgain" }]);
  expect(eventsOf(long, [...tap(0), ["frame", 19_990], ["frame", 20_000]])).toEqual([
    { type: "began" },
    { type: "readyAgain" },
  ]);
  expect(eventsOf(long, [["stop", 10]])).toEqual([]);
});

test("a line without a recording counts about a third of a second for each syllable", () => {
  const own: SpokenLine = { syllables: [syllable, syllable, syllable, syllable] };
  expect(speechOf(own)).toEqual({ ms: 1400, isOneSyllable: false });
  expect(speechOf(long)).toEqual({ ms: 1700, isOneSyllable: false });
});

type Step = readonly [action: PressAction, at: number];

function eventsOf(
  line: SpokenLine,
  steps: readonly Step[],
  { wasTooShort = false } = {},
): readonly SayEvent[] {
  let run: PressRun = readyRun;
  return steps.flatMap(([action, now]) => {
    const next = pressRun(run, { action, now, speech: speechOf(line), wasTooShort });
    ({ run } = next);
    return next.event === undefined ? [] : [next.event];
  });
}

function lineOf(syllables: number, length: number): SpokenLine {
  const starts = Array.from({ length: syllables }, (_, index) => (index * length) / syllables);
  return {
    syllables: starts.map(() => syllable),
    clip: {
      url: "/clip.mp3",
      source: "preview",
      timing: { starts, ends: [...starts.slice(1), length], length },
    },
  };
}
