import { currentPhraseId } from "@streetthai/content";
import {
  daysBefore,
  joinChecks,
  joinMetLines,
  type LineChecks,
  type MetLine,
} from "@streetthai/progress";
import type { MetDays } from "../old-lines/met-days.ts";
import { currentLineId } from "./line-ids.ts";
import { parseLineChecks } from "./line-memory.parse.ts";

/** The checks of the lines by the ids that the lines have today. */
export type KeptLines = ReadonlyMap<string, LineChecks>;

export const lineChecksKey = "streetthai.line-checks.v1";

/** Reads what stands under `lineChecksKey`. What was checked under a retired id counts for the one that took its place. */
export function keptLines(text: string | null): KeptLines {
  const lines = [...parseLineChecks(text)];
  return joinLines(
    new Map(),
    lines.map(([id, checks]) => [currentLineId(id), checks]),
  );
}

export function joinLines(
  one: KeptLines,
  other: Iterable<readonly [id: string, checks: LineChecks]>,
): KeptLines {
  const joined = new Map(one);
  for (const [id, checks] of other) {
    const known = joined.get(id);
    joined.set(id, known === undefined ? checks : joinChecks(known, checks));
  }
  return joined;
}

/** What the phone counted for each phrase, by the ids of today. A last day from a wrong clock becomes `today`. */
export function metLinesIn(
  lines: ReadonlyMap<string, MetDays>,
  today: string,
): ReadonlyMap<string, MetLine> {
  const met = new Map<string, MetLine>();
  for (const [kept, { days, last }] of lines) {
    const id = currentPhraseId(kept);
    const counted = { days: [], before: new Map([[kept, daysBefore(days, last, today)]]) };
    const known = met.get(id);
    met.set(id, known === undefined ? counted : joinMetLines(known, counted));
  }
  return met;
}
