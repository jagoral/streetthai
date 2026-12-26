import { z } from "zod";
import type { MetDaysById } from "./met-days.ts";

/** Reads what the device kept, or `undefined` when it kept nothing that can be read. */
export function parseMetDays(kept: string | null): MetDaysById | undefined {
  if (kept === null) return undefined;
  try {
    return new Map(z.array(entrySchema).parse(JSON.parse(kept)));
  } catch {
    return undefined;
  }
}

const entrySchema = z.tuple([
  z.string(),
  z.object({
    days: z.number().int().positive(),
    last: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
]);
