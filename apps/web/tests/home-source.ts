import type { ContentCatalog } from "@streetthai/content";
import type { HomeSource } from "../src/features/home/use-next-on-home.ts";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { createPlaceStore, type PlaceStore } from "../src/features/topics/places.ts";
import { FakeClock } from "./billing-harness.ts";

export interface HomeSourceFake extends HomeSource {
  clock: FakeClock;
}

/** What Home reads, for a Learner without a Pass who has opened the phrases `opened`, in this order. */
export function homeSource(
  content: ContentCatalog,
  opened: readonly string[] = [],
): HomeSourceFake {
  const places = placeStore();
  for (const id of opened) openPhrase({ content, places }, id);
  return { content, places, hasPaidAccess: false, isWaiting: false, clock: new FakeClock() };
}

/** The phrases from the start of the course up to `id`, as a Learner has opened them who went in its order. */
export function courseUpTo({ topics }: Pick<ContentCatalog, "topics">, id: string): string[] {
  return idsUpTo(topics, id);
}

/** The last phrase of the Scene that holds `id`. */
export function lastOfScene({ topics }: Pick<ContentCatalog, "topics">, id: string): string {
  const scenes = topics.flatMap((topic) => topic.scenes);
  const scene = scenes.find(({ phrases }) => phrases.some((phrase) => phrase.id === id));
  const last = scene?.phrases.at(-1)?.id;
  if (last === undefined) throw new Error(`no Scene has ${id}`);
  return last;
}

/** The phrases of the Topic of `id` up to `id`, as a Learner has opened them who began with this Topic. */
export function topicUpTo({ topics }: Pick<ContentCatalog, "topics">, id: string): string[] {
  return idsUpTo(
    topics.filter((topic) => idsIn([topic]).includes(id)),
    id,
  );
}

/** The days of phrases that were all met today, on a device of `mountApp`, so that none of them comes back yet. */
export function learnedToday(ids: readonly string[]): [string, string] {
  const last = "2026-01-26";
  return [metDaysKey, JSON.stringify({ last, lines: ids.map((id) => [id, { days: 1, last }]) })];
}

/** A device that has kept no place yet, unless `device` holds one. */
export function placeStore(device = new Map<string, string>()): PlaceStore {
  return createPlaceStore(() => ({
    getItem: (key) => device.get(key) ?? null,
    setItem: (key, value) => void device.set(key, value),
  }));
}

function idsUpTo(topics: ContentCatalog["topics"], id: string): string[] {
  const ids = idsIn(topics);
  if (!ids.includes(id)) throw new Error(`no Topic has ${id}`);
  return ids.slice(0, ids.indexOf(id) + 1);
}

function idsIn(topics: ContentCatalog["topics"]): string[] {
  return topics.flatMap(({ scenes }) =>
    scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)),
  );
}

/** Opens a phrase in its own screen and hears it. */
function openPhrase({ content, places }: Pick<HomeSource, "content" | "places">, id: string) {
  const phrase = content.phrases.find((candidate) => candidate.id === id);
  if (phrase === undefined) throw new Error(`the library has no ${id}`);
  places.meet(phrase);
}
