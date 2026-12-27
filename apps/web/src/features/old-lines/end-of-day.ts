import type { ContentCatalog, PhraseSummary } from "@streetthai/content";
import { nextOnHome } from "../topics/next-phrase.ts";
import type { Places } from "../topics/places.ts";
import type { DayEnd, MetDaysStore } from "./met-days.ts";

/** How many old lines come before the new phrases, at most. The others come after the Scene of the day. */
export const oldLinesBefore = 4;

export interface EndOfDaySource {
  readonly content: ContentCatalog;
  readonly metDays: MetDaysStore;
  readonly places: Places;
  readonly hasPaidAccess: boolean | undefined;
}

/** The end of the day: what comes after the last phrase of its Scene. */
export interface EndOfDay extends DayEnd {
  /** Leaves the old phrases that would come after it for today. */
  readonly skip: () => void;
}

/** Whether old phrases are left for the end of the day, and where it is. Only the browser knows. */
export function endOfDay({
  content,
  metDays,
  places,
  hasPaidAccess,
}: EndOfDaySource): EndOfDay | undefined {
  const offer = metDays.offer();
  if (offer?.until === undefined || offer.day !== metDays.today()) return undefined;
  const phrases = phrasesOf(content, offer.lines.slice(oldLinesBefore), hasPaidAccess);
  const left = firstLeft(metDays, phrases, 0);
  if (left === undefined) return undefined;
  const isOne = firstLeft(metDays, phrases, left + 1) === undefined;
  const skip = () =>
    pass(
      metDays,
      phrases.map(({ id }) => id),
    );
  const next = whatFollows(content, offer.until, places, hasPaidAccess === true);
  return { until: offer.until, isOne, next, skip };
}

/** The Scene after the one that ends with `until` or, where the Topic ends too, the next new Topic. */
function whatFollows(
  { topics }: ContentCatalog,
  until: string,
  places: Places,
  hasPaidAccess: boolean,
): DayEnd["next"] {
  const topic = topics.find(({ scenes }) =>
    scenes.some(({ phrases }) => phrases.some(({ id }) => id === until)),
  );
  const at = topic?.scenes.findIndex(({ phrases }) => phrases.at(-1)?.id === until) ?? -1;
  const scene = at === -1 ? undefined : topic?.scenes[at + 1];
  const first = scene?.phrases[0];
  if (scene !== undefined && first !== undefined) return { id: first.id, name: scene.title };
  const others = topics.filter((one) => one !== topic);
  const next = nextOnHome(others, places, hasPaidAccess);
  if (next === undefined || next.isRepeat) return undefined;
  return { id: next.phrase.id, name: next.topic.title };
}

/** Leaves phrases behind for today. */
export function pass(metDays: MetDaysStore, ids: readonly string[]): void {
  const offer = metDays.offer();
  if (offer === undefined) return;
  metDays.keepOffer({ ...offer, passed: [...new Set([...offer.passed, ...ids])] });
}

/** The phrases of `ids` that the Learner may open. */
export function phrasesOf(
  content: ContentCatalog,
  ids: readonly string[],
  hasPaidAccess: boolean | undefined,
): readonly PhraseSummary[] {
  return ids.flatMap(
    (id) => content.phrases.find((one) => one.id === id && isOpenWith(hasPaidAccess, one)) ?? [],
  );
}

export function isOpenWith(hasPaidAccess: boolean | undefined, { access }: PhraseSummary): boolean {
  return hasPaidAccess === true || access === "free";
}

/** The place of the first phrase from `from` on that was neither heard nor left behind today. */
export function firstLeft(
  metDays: MetDaysStore,
  phrases: readonly PhraseSummary[],
  from: number,
): number | undefined {
  const passed = metDays.offer()?.passed ?? [];
  const met = metDays.read();
  const today = metDays.today();
  const at = phrases.findIndex(
    ({ id }, index) => index >= from && !passed.includes(id) && (met.get(id)?.last ?? "") < today,
  );
  return at === -1 ? undefined : at;
}
