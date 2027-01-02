import type { KnownLines } from "../daily-talk/line-memory.ts";
import type { TaughtLine } from "./visit-run.ts";

/** Whether somebody has met a line of the first visit in any way that the app has: a phrase, a Topic or an old talk. */
export function knownBefore(
  learned: ReadonlySet<string>,
  memory: Pick<KnownLines, "knownLine">,
): (line: TaughtLine) => boolean {
  return (line) =>
    [line, ...(sameLines[line] ?? [])].some((id) => learned.has(id) || !memory.knownLine(id).isNew);
}

/** Phrases of the library that are the very same line. */
const sameLines: Partial<Record<TaughtLine, readonly string[]>> = { "im-good#2": ["eaten-yet"] };
