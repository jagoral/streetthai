import type { LocalDay, MetDaysStore, Offer } from "./met-days.ts";
import type { OldLine } from "./old-lines.ts";

/** How many old lines come before the new phrases, at most. The others come after the Scene of the day. */
export const oldLinesBefore = 4;

/** What came back today already. It stays the same all day, also for somebody who flies west. */
export function offerToday(metDays: Pick<MetDaysStore, "offer" | "isToday">): Offer | undefined {
  const offer = metDays.offer();
  return offer !== undefined && metDays.isToday(offer.day) ? offer : undefined;
}

/** How many old lines come back on one day, at most. */
export const oldLinesADay = 6;

/**
 * The lines that come back today, out of `due`: those that came back once and have rested for two days, so that
 * most lines come back twice within a week. Then those that never came back, and last the ones that are known
 * well, after four days. Of those that the Learner did not remember, two open the day and a third opens its
 * second part, so that somebody who forgets half of them sees each again the next day. Where fewer are there,
 * fewer come.
 */
export function offerFrom(
  due: readonly OldLine[],
  missed: ReadonlySet<string>,
  today: LocalDay,
): Offer {
  const first = due.filter(({ id }) => missed.has(id)).slice(0, missedADay);
  const rest = due.filter((line) => !first.includes(line));
  const others = [
    ...rest.filter(({ met }) => met.days === 2 && restOf(met.last, today) >= 2),
    ...rest.filter(({ met }) => met.days === 1),
    ...rest.filter(({ met }) => met.days > 2 && restOf(met.last, today) >= 4),
  ];
  const lines = [
    ...first.slice(0, missedBefore),
    ...others.slice(0, oldLinesBefore - missedBefore),
    ...first.slice(missedBefore),
    ...others.slice(oldLinesBefore - missedBefore),
  ];
  return { day: today, lines: lines.slice(0, oldLinesADay).map(({ id }) => id), passed: [] };
}

const missedADay = 3;
const missedBefore = 2;

/** How many days ago a line was last met. Nobody knows it for one that has no day, so it has rested. */
function restOf(last: LocalDay, today: LocalDay): number {
  return last === ""
    ? Number.POSITIVE_INFINITY
    : (Date.parse(today) - Date.parse(last)) / dayLength;
}

const dayLength = 86_400_000;
