import { stripVTControlCharacters } from "node:util";
import type { TestTimes } from "./even-sequencer.ts";

/**
 * The seconds that each browser test file took, by its path, from what Vitest prints. In the logs of several runs
 * it is the middle one of its times, because one machine can be half as fast as the next.
 */
export function readTimes(logs: string): TestTimes {
  const lines = stripVTControlCharacters(logs.replaceAll("^[[", "\u001B[")).matchAll(
    /browser \(chromium\)\W+(\S+) \(\d+ tests?[^)]*\)\s+(\d+)ms/g,
  );
  const byName = Map.groupBy(lines, ([, name = ""]) => name);
  return Object.fromEntries(
    [...byName]
      .map(([name, runs]) => [name, middle(runs.map(([, , ms]) => Number(ms)))] as const)
      .map(([name, ms]) => [name, Math.round(ms / 100) / 10] as const)
      .toSorted(([one], [other]) => (one < other ? -1 : 1)),
  );
}

function middle(times: readonly number[]): number {
  return times.toSorted((one, other) => one - other)[Math.floor((times.length - 1) / 2)] ?? 0;
}
