import { expect, test } from "vitest";
import { politeWordKey, startedKey } from "../src/db/learner-voice-store.ts";
import { wordlessScript } from "../src/features/landing/landing-marks.tsx";

const visitors: readonly (readonly [who: string, kept: readonly string[], goesTo: string[]])[] = [
  ["somebody new", [], ["/"]],
  ["somebody new who chose a word", [politeWordKey], []],
  ["somebody who has started", [startedKey], []],
];

test.each(visitors)("before the first paint, %s", (_who, kept, goesTo) => {
  expect(ranWith((key) => (kept.includes(key) ? "1" : null))).toEqual(goesTo);
});

test("a browser that blocks its storage stays on the page", () => {
  expect(
    ranWith(() => {
      throw new Error("blocked");
    }),
  ).toEqual([]);
});

/** The addresses that the script opens, with this storage. */
function ranWith(getItem: (key: string) => string | null): readonly string[] {
  const opened: string[] = [];
  const run = new Function("location", "localStorage", wordlessScript);
  run({ replace: (address: string) => opened.push(address) }, { getItem });
  return opened;
}
