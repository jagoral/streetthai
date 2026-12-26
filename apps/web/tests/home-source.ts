import type { ContentCatalog } from "@streetthai/content";
import type { HomeSource } from "../src/features/home/use-next-on-home.ts";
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

/** The phrases of the Topic of `id` up to `id`, as a Learner has opened them who began with this Topic. */
export function topicUpTo({ topics }: Pick<ContentCatalog, "topics">, id: string): string[] {
  return idsUpTo(
    topics.filter((topic) => idsIn([topic]).includes(id)),
    id,
  );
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
