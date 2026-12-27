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
 * The lines that come back today, out of `due`. One place goes to a line that came back before and has rested:
 * two days after the first time, four after a later one. The other places go to those that never came back, so
 * that nearly every line comes back within the week. A line that has waited three days for its first return goes
 * before the others. Then, in both, the lines of a conversation come first. More rested lines fill the places that are left. Of those that the Learner did not remember, two open the day and a
 * third opens its second part, so that somebody who forgets half of them sees each again the next day.
 */
export function offerFrom(
  due: readonly OldLine[],
  missed: ReadonlySet<string>,
  today: LocalDay,
): Offer {
  const first = due.filter(({ id }) => missed.has(id)).slice(0, missedADay);
  const rest = due.filter((line) => !first.includes(line));
  const rested = rest
    .filter(
      (line) =>
        !isFirstReturn(line) && restOf(line.met.last, today) >= (line.met.days === 2 ? 2 : 4),
    )
    .toSorted((one, other) => restOf(other.met.last, today) - restOf(one.met.last, today));
  const [again, ...later] = conversationFirst(rested);
  const never = rest.filter(isFirstReturn);
  const hasWaited = ({ met }: OldLine) => met.last !== "" && restOf(met.last, today) >= longestWait;
  const others = [
    ...(again === undefined ? [] : [again]),
    ...never.filter(hasWaited),
    ...conversationFirst(never.filter((line) => !hasWaited(line))),
    ...later,
  ];
  const lines = [
    ...first.slice(0, missedBefore),
    ...others.slice(0, oldLinesBefore - missedBefore),
    ...first.slice(missedBefore),
    ...others.slice(oldLinesBefore - missedBefore),
  ];
  return { day: today, lines: lines.slice(0, oldLinesADay).map(({ id }) => id), passed: [] };
}

/** Whether a line has never come back. */
function isFirstReturn({ met }: OldLine): boolean {
  return met.days === 1;
}

function conversationFirst(lines: readonly OldLine[]): readonly OldLine[] {
  return lines.toSorted((one, other) => Number(other.isConversation) - Number(one.isConversation));
}

const missedADay = 3;
const missedBefore = 2;
/** After how many days without a first return a line no longer lets those of a conversation go first. */
const longestWait = 3;

/** How many days ago a line was last met. Nobody knows it for one that has no day, so it has rested. */
function restOf(last: LocalDay, today: LocalDay): number {
  return last === ""
    ? Number.POSITIVE_INFINITY
    : (Date.parse(today) - Date.parse(last)) / dayLength;
}

const dayLength = 86_400_000;
