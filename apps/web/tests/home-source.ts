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

/** A device that has kept no place yet, unless `device` holds one. */
export function placeStore(device = new Map<string, string>()): PlaceStore {
  return createPlaceStore(() => ({
    getItem: (key) => device.get(key) ?? null,
    setItem: (key, value) => void device.set(key, value),
  }));
}

/** Opens a phrase as its own screen does. */
function openPhrase({ content, places }: Pick<HomeSource, "content" | "places">, id: string) {
  const phrase = content.phrases.find((candidate) => candidate.id === id);
  if (phrase === undefined) throw new Error(`the library has no ${id}`);
  places.open(phrase);
}
