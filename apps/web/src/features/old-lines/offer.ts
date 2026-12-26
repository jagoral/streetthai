import type { LocalDay, Offer } from "./met-days.ts";
import type { OldLine } from "./old-lines.ts";

/** How many old lines come back on one day. */
export const oldLinesADay = 3;

/**
 * The lines that come back today, out of `due`: the one that waits longest, and two of the newest, so that what the
 * Learner met yesterday comes back while it is fresh. A line that they skipped comes again on the next day, before
 * the others, but only once: after that it waits with the rest. The choice stays the same all day.
 */
export function offerFrom(
  due: readonly OldLine[],
  before: Offer | undefined,
  today: LocalDay,
): Offer {
  if (before?.day === today) return before;
  const again = skippedIn(before, due);
  const fewest = due[0]?.met.days;
  const newest = due
    .filter(({ met }) => met.days === fewest)
    .toSorted((one, other) => compare(other.met.last, one.met.last));
  const lines = [...again, ...[...due.slice(0, 1), ...newest, ...due].map(({ id }) => id)];
  return { day: today, lines: [...new Set(lines)].slice(0, oldLinesADay), again };
}

/** What came back last and was not heard since, without what had come for the second time then. */
function skippedIn(before: Offer | undefined, due: readonly OldLine[]): string[] {
  if (before === undefined) return [];
  return before.lines.filter(
    (id) =>
      !before.again.includes(id) &&
      due.some((line) => line.id === id && line.met.last < before.day),
  );
}

function compare(one: string, other: string): number {
  if (one === other) return 0;
  return one < other ? -1 : 1;
}
