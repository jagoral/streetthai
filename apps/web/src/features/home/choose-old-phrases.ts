import { currentPhraseId, type PhraseSummary } from "@streetthai/content";
import type { MetDaysStore } from "../topics/met-days.ts";
import { metIds } from "../topics/opened-phrases.ts";
import type { Places } from "../topics/places.ts";

export interface OldPhrasesQuestion {
  readonly phrases: readonly PhraseSummary[];
  readonly places: Places;
  readonly metDays: Pick<MetDaysStore, "read" | "today" | "yesterday">;
  readonly hasPaidAccess: boolean;
  /** The phrase that Home stands at. */
  readonly next: string | undefined;
  /** How many the screen has room for. */
  readonly room: number;
}

export interface OldPhrases {
  readonly phrases: readonly PhraseSummary[];
  /** Whether the Learner met all of them yesterday for the last time. */
  readonly areFromYesterday: boolean;
}

/** How many old phrases Home brings back on one day. */
export const oldPhrasesADay = 3;

/**
 * The phrases that Home brings back today: met on an earlier day and not yet today, first those met on the
 * fewest days, then those met the longest ago. An old phrase that was met again today is one of the three. A
 * phrase without a day was met before the device kept them.
 */
export function chooseOldPhrases({
  phrases,
  places,
  metDays,
  hasPaidAccess,
  next,
  room,
}: OldPhrasesQuestion): OldPhrases {
  const [today, yesterday] = [metDays.today(), metDays.yesterday()];
  const known = new Map([...metDays.read()].map(([id, met]) => [currentPhraseId(id), met]));
  const byId = new Map(phrases.map((phrase) => [phrase.id, phrase]));
  const met = [...metIds(places)].flatMap((id) => {
    const phrase = byId.get(id);
    if (phrase === undefined) return [];
    return [{ phrase, ...(known.get(id) ?? { days: 1, last: "" }) }];
  });
  const again = met.filter(({ days, last }) => last === today && days > 1).length;
  const chosen = met
    .filter(({ last }) => last < today)
    .filter(({ phrase }) => phrase.id !== next && (hasPaidAccess || phrase.access === "free"))
    .toSorted((a, b) => a.days - b.days || (a.last < b.last ? -1 : Number(a.last > b.last)))
    .slice(0, Math.max(0, Math.min(room, oldPhrasesADay - again)));
  return {
    phrases: chosen.map(({ phrase }) => phrase),
    areFromYesterday: chosen.length > 0 && chosen.every(({ last }) => last === yesterday),
  };
}
