import type { SpokenLine } from "@streetthai/content";
import { expect, test } from "vitest";
import { saidAfter, timeToSay } from "../src/features/daily-talk/said-after.ts";

const syllable = { soundSpelling: "a", tone: "mid", joinsNext: false } as const;

const line: SpokenLine = {
  syllables: [syllable, syllable, syllable],
  clip: {
    url: "/clip.mp3",
    source: "preview",
    timing: { starts: [0, 0.5, 1], ends: [0.5, 1, 1.7], length: 1.7 },
  },
};

test("a tap sooner than the recording is long means that nobody can have said the line", () => {
  expect([0, 1699].map((ms) => saidAfter(ms, line))).toEqual([
    { type: "unsaid" },
    { type: "unsaid" },
  ]);
  expect(saidAfter(1700, line)).toEqual({ type: "said", ms: 1700 });
});

test("a line without a recording takes about a third of a second for each syllable", () => {
  expect(timeToSay({ syllables: [syllable, syllable, syllable, syllable] })).toBe(1400);
});
