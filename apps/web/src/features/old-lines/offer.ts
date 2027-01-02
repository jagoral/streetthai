import type { LocalDay, MetDaysStore, Offer } from "../met-days/met-days.ts";
import type { OldLine } from "./old-lines.ts";

/** How many old lines come before the new phrases, at most. The others come after the Scene of the day. */
export const oldLinesBefore = 4;

/** What came back today already. It stays the same all day, also for somebody who flies west. */
export function offerToday(metDays: Pick<MetDaysStore, "offer" | "isToday">): Offer | undefined {
  const offer = metDays.offer();
  return offer !== undefined && metDays.isToday(offer.day) ? offer : undefined;
}

/** Whether the phrase that ends the new part of today was met. What Learn takes up now comes after today. */
export function isLearnedToday(metDays: Pick<MetDaysStore, "offer" | "isToday" | "read">): boolean {
  const until = offerToday(metDays)?.until;
  return until !== undefined && metDays.isToday(metDays.read().get(until)?.last ?? "");
}

/** Where the Learner is in the program of today: at its first old phrases, at the new ones, or after them. */
export type DayPart = "repeat" | "learn" | "after";

/** What a Topic that is chosen now comes after. */
export function dayPart(metDays: Pick<MetDaysStore, "offer" | "isToday" | "read">): DayPart {
  if (isLearnedToday(metDays)) return "after";
  const offer = offerToday(metDays);
  const met = metDays.read();
  const isLeft = (id: string) =>
    offer?.passed.includes(id) === false && !metDays.isToday(met.get(id)?.last ?? "");
  return offer?.lines.slice(0, oldLinesBefore).some(isLeft) === true ? "repeat" : "learn";
}

/**
 * How many old lines come back on one day, at most. The exchange with the account takes no more than 20 in one offer
 * (`packages/progress/lib/parse/entries.ts`).
 */
export const oldLinesADay = 18;

/** How many of them the Learner did not remember the last time, at most. */
export const missedADay = oldLinesADay / 2;

/**
 * The lines that come back today, out of `due`. Up to half of the places go to those that the Learner did not
 * remember, the one met the longest ago first, so that somebody who forgets half of them sees each again within
 * days. Two of them open the day and the others open its second part. One place goes to a line that came back before
 * and has rested. The other places go to those that never came back: first one that has waited three days, then the
 * lines of a conversation. More rested lines fill the places that are left, the one that has rested the longest
 * first. There the lines of a conversation have no advantage, because they would come back all the time and keep
 * the others away.
 */
export function offerFrom(
  due: readonly OldLine[],
  missed: ReadonlySet<string>,
  today: LocalDay,
): Offer {
  const longestAgo = (one: OldLine, other: OldLine) =>
    restOf(other.met.last, today) - restOf(one.met.last, today);
  const first = due
    .filter(({ id }) => missed.has(id))
    .toSorted(longestAgo)
    .slice(0, missedADay);
  const rest = due.filter((line) => !first.includes(line));
  const [again, ...later] = rest
    .filter(({ met }) => met.days > 1 && restOf(met.last, today) >= restAfter(met.days))
    .toSorted(longestAgo);
  const never = rest.filter(({ met }) => met.days === 1);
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

/**
 * How many days a line rests that was met on `days` days: two after its first return, then twice as long each
 * time. So somebody who has few lines, as without the Pass, does not get the same ones every few days for good.
 */
function restAfter(days: number): number {
  return Math.min(longestRest, 2 ** (days - 1));
}

function conversationFirst(lines: readonly OldLine[]): readonly OldLine[] {
  return lines.toSorted((one, other) => Number(other.isConversation) - Number(one.isConversation));
}

const longestRest = 16;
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
