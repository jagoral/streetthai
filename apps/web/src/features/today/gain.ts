import type { ErrandCard } from "@streetthai/talk";
import type { CheckedLine } from "../daily-talk/line-memory.ts";
import { usesOfLines } from "./line-uses.ts";

/** What somebody takes with them from the talks of a day: one line for their real life, and the others behind it. */
export interface Gain {
  /** "You said this today". Missing for a line of an errand that they said on another day. */
  readonly title: string | undefined;
  readonly line: string;
  /** When it helps them: "If you order something:" */
  readonly use: string | undefined;
  readonly more: readonly string[];
  /** Over the others. */
  readonly moreTitle: string;
}

export interface LinesOfToday {
  readonly checked: readonly CheckedLine[];
  readonly wasSpoken: (line: string) => boolean;
  /** The line for tomorrow that the story has chosen. */
  readonly errand: ErrandCard | undefined;
}

/**
 * Lines that were said aloud go before those that were only tapped, and then the page claims no more than is true. A new
 * line goes before an old one, one with a use before one without, and one that the talks brought later before an earlier one.
 */
export function gainOf({ checked, wasSpoken, errand }: LinesOfToday): Gain | undefined {
  const said = checked.filter(({ id, result }) => wasSpoken(id) && result !== "unsaid");
  const isSaid = said.length > 0;
  const lines = isSaid ? said : checked.filter(({ result }) => result !== "failed");
  const inOrder = lines
    .toReversed()
    .toSorted((one, other) => weightOf(other) - weightOf(one))
    .map(({ id }) => id);
  const line = errand?.line ?? inOrder[0];
  if (line === undefined) return undefined;
  const verb = isSaid ? "You said" : "You know";
  const when = isSaid ? " today" : "";
  return {
    title: inOrder.includes(line) ? `${verb} this${when}` : undefined,
    line,
    use: errand?.words ?? usesOfLines[line],
    more: inOrder.filter((id) => id !== line),
    moreTitle: `${verb} these${when}`,
  };
}

function weightOf({ id, isNew }: CheckedLine): number {
  return (isNew ? 2 : 0) + (usesOfLines[id] === undefined ? 0 : 1);
}
