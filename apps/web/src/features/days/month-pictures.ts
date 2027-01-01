import { monthOf } from "./day-words.ts";
import { inOrderOfPage, isDay, type DiaryDay, type DiaryEntry } from "./diary-entry.ts";

/**
 * The days that stand for a closed month or year: first those whose word comes only once in the whole diary, and then
 * the newest, each word once before any comes again.
 */
export function picturesFor(
  some: readonly DiaryEntry[],
  all: readonly DiaryEntry[],
): readonly DiaryDay[] {
  const count = new Map<string, number>();
  for (const { word } of all.filter(isDay)) count.set(word, (count.get(word) ?? 0) + 1);
  const shown = new Set<string>();
  const ranked = some.filter(isDay).map((entry) => {
    const isAgain = shown.has(entry.word);
    shown.add(entry.word);
    return { entry, rank: count.get(entry.word) === 1 ? 0 : isAgain ? 2 : 1 };
  });
  return ranked
    .toSorted((one, other) => one.rank - other.rank)
    .slice(0, picturesInRow)
    .map(({ entry }) => entry);
}

/**
 * What goes when there are more than 2,000 entries: of the oldest months all but their talks, their people and their
 * pictures, and only when that is not enough, the oldest of all.
 */
export function tooMany(all: readonly DiaryEntry[]): readonly DiaryEntry[] {
  const entries = inOrderOfPage(all);
  const gone = new Set<DiaryEntry>();
  const months = [...new Set(entries.map(({ day }) => monthOf(day)))].toReversed();
  for (const month of months) {
    if (entries.length - gone.size <= mostEntries) break;
    const days = entries.filter((entry) => isDay(entry) && monthOf(entry.day) === month);
    const stay = new Set<DiaryEntry>(picturesFor(days, entries));
    for (const entry of days) if (!stay.has(entry)) gone.add(entry);
  }
  for (const entry of entries.toReversed())
    if (entries.length - gone.size > mostEntries) gone.add(entry);
  return [...gone];
}

const picturesInRow = 4;

const mostEntries = 2000;
