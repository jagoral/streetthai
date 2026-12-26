import type { LocalDay, Offer } from "./met-days.ts";
import type { OldLine } from "./old-lines.ts";

/** How many old lines come back on one day, at most. */
export const oldLinesADay = 6;

/**
 * The lines that come back today, out of `due`. First at most two that the Learner did not remember, then those
 * that came back once and have rested for two days, so that most lines come back twice within a week. Then those
 * that never came back, and last the ones that are known well, after four days. Where fewer are there, fewer
 * come. The choice stays the same all day.
 */
export function offerFrom(
  due: readonly OldLine[],
  missed: ReadonlySet<string>,
  before: Offer | undefined,
  today: LocalDay,
): Offer {
  if (before?.day === today) return before;
  const first = due.filter(({ id }) => missed.has(id)).slice(0, missedFirst);
  const others = due.filter((line) => !first.includes(line));
  const lines = [
    ...first,
    ...others.filter(({ met }) => met.days === 2 && restOf(met.last, today) >= 2),
    ...others.filter(({ met }) => met.days === 1),
    ...others.filter(({ met }) => met.days > 2 && restOf(met.last, today) >= 4),
  ];
  return { day: today, lines: lines.slice(0, oldLinesADay).map(({ id }) => id), passed: [] };
}

const missedFirst = 2;

/** How many days ago a line was last met. Nobody knows it for one that has no day, so it has rested. */
function restOf(last: LocalDay, today: LocalDay): number {
  return last === ""
    ? Number.POSITIVE_INFINITY
    : (Date.parse(today) - Date.parse(last)) / dayLength;
}

const dayLength = 86_400_000;
