import * as z from "zod/mini";
import type { LastVisit } from "./stall-visits.ts";

/** Reads what the device kept, or `undefined` when it kept nothing that can be read. */
export function parseLastVisit(kept: string | null): LastVisit | undefined {
  if (kept === null) return undefined;
  try {
    return lastVisitSchema.parse(JSON.parse(kept));
  } catch {
    return undefined;
  }
}

const lastVisitSchema = z.object({
  visits: z.int().check(z.positive()),
  drink: z.string(),
  baht: z.number(),
});
