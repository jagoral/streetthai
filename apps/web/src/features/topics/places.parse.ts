import { z } from "zod";
import type { Places } from "./places.ts";

/**
 * Reads what the device kept, or `undefined` when it kept nothing that can be read. Without a readable
 * `unheard`, `built` or `started` the opened phrases still count.
 */
export function parsePlaces(kept: string | null): Places | undefined {
  if (kept === null) return undefined;
  try {
    return placesSchema.parse(JSON.parse(kept));
  } catch {
    return undefined;
  }
}

const placesSchema = z.object({
  opened: z.array(z.string()),
  recent: z.array(z.string()),
  unheard: z.array(z.string()).optional().catch(undefined),
  built: z.array(z.string()).optional().catch(undefined),
  started: z.array(z.string()).optional().catch(undefined),
});
