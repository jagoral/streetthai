import type {
  ContentCatalog,
  PhraseSummary,
  SceneSummary,
  TopicSummary,
} from "@streetthai/content";
import { nextOnHome } from "../topics/next-phrase.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import { placesAfter, type Places } from "../topics/places.ts";
import type { MetDaysStore } from "./met-days.ts";

export interface EndOfDaySource {
  readonly content: ContentCatalog;
  readonly metDays: MetDaysStore;
  readonly places: Places;
  readonly hasPaidAccess: boolean | undefined;
}

/**
 * The phrase that ends a new day: the last new one of the Scene that Home stands in. Where only one or two of a
 * begun Scene are left, as after a release that added one, they are too little for a day, so the Scene after it
 * ends the day. It is asked once a day, when the old phrases are chosen.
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
