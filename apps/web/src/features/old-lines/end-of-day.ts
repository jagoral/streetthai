import type {
  ContentCatalog,
  PhraseSummary,
  SceneSummary,
  TopicSummary,
} from "@streetthai/content";
import { nextOnHome } from "../topics/next-phrase.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import { placesAfter, type Places } from "../topics/places.ts";
import type { MetDaysStore, Offer } from "../met-days/met-days.ts";
import { offerFrom, offerToday } from "./offer.ts";
import { oldLines } from "./old-lines.ts";

export interface EndOfDaySource {
  readonly content: ContentCatalog;
  readonly metDays: MetDaysStore;
  readonly places: Places;
  readonly hasPaidAccess: boolean | undefined;
}

/**
 * What today brings: the old phrases, chosen once a day, and the phrase that ends it, also on a first day without old
 * ones. The end moves only when the Learner goes on in another Scene before it, as after "Learn this next".
 */
export function chooseDay({ content, metDays, places, hasPaidAccess }: EndOfDaySource): Offer {
  const isOpen = hasPaidAccess === true;
  const kept = offerToday(metDays);
  let lines = kept;
  if (lines === undefined || lines.lines.length === 0) {
    const { due } = oldLines({ content, metDays, places, hasPaidAccess: isOpen });
    const old = due.filter(({ kind }) => kind === "phrase");
    lines = offerFrom(old, metDays.missed(), metDays.today());
  }
  const hasNew = nextOnHome(content.topics, places, isOpen)?.isRepeat === false;
  const until =
    hasNew || lines.lines.length > 0
      ? endFrom({ content, metDays, places, hasPaidAccess }, kept?.until)
      : undefined;
  const offer = { ...lines, day: kept?.day ?? lines.day, passed: kept?.passed ?? [], until };
  const hasMore = kept === undefined || kept.lines.length < offer.lines.length;
  if (hasMore && (offer.lines.length > 0 || until !== undefined)) metDays.keepOffer(offer);
  if (until !== undefined && metDays.offer()?.until !== until) metDays.moveEnd(until);
  return offer;
}

/**
 * The end of today that was chosen before, unless the Learner has left the way to it. One that they knew before today
 * was chosen while nothing was new, so it gives way to a new one.
 */
function endFrom(
  { content: { topics }, metDays, places, hasPaidAccess }: EndOfDaySource,
  kept: string | undefined,
): string | undefined {
  const isOpen = hasPaidAccess === true;
  const next = nextOnHome(topics, places, isOpen);
  const met = kept === undefined ? undefined : metDays.read().get(kept);
  const isLearnedToday = met?.days === 1 && metDays.isToday(met.last);
  if (isLearnedToday || next?.scene.phrases.some(({ id }) => id === kept) === true) return kept;
  return untilOf(topics, places, isOpen);
}

/**
 * The phrase that ends a new day: the last new one of the Scene that Home stands in. Where only one or two of a
 * begun Scene are left, as after a release that added one, they are too little for a day, so the Scene after it
 * ends the day.
 */
export function untilOf(
  topics: readonly TopicSummary[],
  places: Places,
  hasPaidAccess: boolean,
): string | undefined {
  const next = nextOnHome(topics, places, hasPaidAccess);
  if (next === undefined) return undefined;
  const { scene } = next;
  const left = newIn(scene, places);
  if (left.length <= fewLeft && left.length < scene.phrases.length) {
    const after = nextOnHome(topics, left.reduce(placesAfter, places), hasPaidAccess);
    if (after?.isRepeat === false) return newIn(after.scene, places).at(-1)?.id;
  }
  return (left.at(-1) ?? scene.phrases.at(-1))?.id;
}

function newIn({ phrases }: SceneSummary, places: Places): readonly PhraseSummary[] {
  const done = doneIds(places);
  return phrases.filter(({ id }) => !done.has(id));
}

const fewLeft = 2;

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

export function isOpenWith(
  hasPaidAccess: boolean | undefined,
  { access }: Pick<PhraseSummary, "access">,
): boolean {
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
