import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { day0, daysAfter, learner } from "./billing-harness.ts";
import { mapStorage } from "./map-storage.ts";
import { libraryIsThere } from "./library-there.ts";

/** The app loads these parts of the places late. A test doesn't wait for that. */
await Promise.all([
  libraryIsThere(),
  import("../src/features/phrases-place/load-place.ts"),
  import("../src/features/one-phrase/load-phrase.ts"),
  import("../src/features/one-topic/load-topic.ts"),
  import("../src/features/shelf/shelf-scene.tsx"),
]);

export const wholeLibrary = createContentCatalog("internal", committedLibrary);

/** What the talks have asked somebody on this device. */
export interface Talked {
  /** Passed on two days, so these are learned. The last one was asked last. */
  readonly learned?: readonly string[];
  /** Asked once, and not known. */
  readonly taught?: readonly string[];
  /** Learned on the pages of the Topics, and in no talk. */
  readonly inTopics?: readonly string[];
}

export function deviceAfterTalks({
  learned = [],
  taught = [],
  inTopics = [],
}: Talked): Map<string, string> {
  const local = new Map<string, string>();
  for (const day of [-2, -1]) {
    const metDays = createMetDaysStore(() => mapStorage(local), {
      now: () => daysAfter(day, day0),
    });
    const memory = createLineMemory(() => mapStorage(local), metDays);
    for (const id of learned) memory.record(id, "passed");
    if (day === -1) for (const id of taught) memory.record(id, "unsure");
  }
  if (inTopics.length > 0) local.set(placesKey, JSON.stringify({ opened: inTopics, recent: [] }));
  return local;
}

/** Somebody who has the Thailand Pass for a month more. */
export const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};

export interface PlacesSetup extends AppSetup, Talked {}

/** The app with the whole library, on a device where the talks went as `learned` and `taught` say. */
export function mountPlaces(path: string, setup: PlacesSetup = {}): Promise<MountedApp> {
  const { learned, taught, inTopics, local = new Map<string, string>(), ...rest } = setup;
  const talked = deviceAfterTalks({
    ...(learned !== undefined && { learned }),
    ...(taught !== undefined && { taught }),
    ...(inTopics !== undefined && { inTopics }),
  });
  for (const [key, value] of talked) local.set(key, value);
  return mountApp(path, { content: wholeLibrary, ...rest, local });
}
