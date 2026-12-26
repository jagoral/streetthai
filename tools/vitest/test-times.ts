import { stripVTControlCharacters } from "node:util";
import type { TestTimes } from "./even-sequencer.ts";

/** The seconds that each browser test file took, by its path, from what Vitest prints. */
export function readTimes(log: string): TestTimes {
  const lines = stripVTControlCharacters(log).matchAll(
    /browser \(chromium\)\W+(\S+) \(\d+ tests?[^)]*\)\s+(\d+)ms/g,
  );
  return Object.fromEntries(
    [...lines]
      .map(([, name = "", ms]) => [name, Math.round(Number(ms) / 100) / 10] as const)
      .toSorted(([one], [other]) => (one < other ? -1 : 1)),
  );
}
