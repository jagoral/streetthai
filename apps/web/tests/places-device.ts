import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { mountApp, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { day0, daysAfter } from "./billing-harness.ts";
import { mapStorage } from "./map-storage.ts";

/** The library as it is, because the places stand on all of it. */
export const wholeLibrary = createContentCatalog("internal", committedLibrary);

/** What the talks have asked somebody on this device. */
export interface Talked {
  /** Passed on two days, so these are learned. The last one was asked last. */
  readonly learned?: readonly string[];
  /** Asked once, and not known. */
  readonly taught?: readonly string[];
}

/** A device on which somebody held talks yesterday and the day before. */
export function deviceAfterTalks({ learned = [], taught = [] }: Talked): Map<string, string> {
  const local = new Map<string, string>();
  for (const day of [-2, -1]) {
    const metDays = createMetDaysStore(() => mapStorage(local), {
      now: () => daysAfter(day, day0),
    });
    const memory = createLineMemory(() => mapStorage(local), metDays);
    for (const id of learned) memory.record(id, "passed");
    if (day === -1) for (const id of taught) memory.record(id, "unsure");
  }
  return local;
}

export interface PlacesSetup extends AppSetup, Talked {}

/** The app with the whole library, on a device where the talks went as `learned` and `taught` say. */
export function mountPlaces(path: string, setup: PlacesSetup = {}): Promise<MountedApp> {
  const { learned, taught, local = new Map<string, string>(), ...rest } = setup;
  const talked = deviceAfterTalks({
    ...(learned !== undefined && { learned }),
    ...(taught !== undefined && { taught }),
  });
  for (const [key, value] of talked) local.set(key, value);
  return mountApp(path, { content: wholeLibrary, ...rest, local });
}
