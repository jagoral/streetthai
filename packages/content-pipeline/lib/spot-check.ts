import type { SpotCheck, StudioPack } from "@streetthai/content";
import type { Library } from "./library.ts";
import type { SpotCheckRecord } from "./parse/library-records.ts";
import { packHash } from "./text-hash.ts";

/** The spot-check of a pack, or null when nobody did one or its text or audio changed since. */
export function spotCheckOf(pack: StudioPack, spotChecks: Library["spotChecks"]): SpotCheck | null {
  const done = spotChecks[pack.id];
  if (done === undefined || done.packHash !== packHash(pack)) return null;
  const { passed, reviewer, date } = done;
  return { passed, reviewer, date };
}

/** Records what a native speaker heard in exactly this pack. */
export function recordSpotCheck(pack: StudioPack, result: SpotCheck): SpotCheckRecord {
  return { packHash: packHash(pack), ...result };
}
