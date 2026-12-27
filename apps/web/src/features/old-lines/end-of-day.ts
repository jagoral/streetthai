import type { ContentCatalog, PhraseSummary } from "@streetthai/content";
import type { Places } from "../topics/places.ts";
import type { MetDaysStore } from "./met-days.ts";

export interface EndOfDaySource {
  readonly content: ContentCatalog;
  readonly metDays: MetDaysStore;
  readonly places: Places;
  readonly hasPaidAccess: boolean | undefined;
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
