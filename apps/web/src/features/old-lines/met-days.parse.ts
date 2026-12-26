import * as z from "zod/mini";
import type { MetRecord } from "./met-days.ts";

/** Reads what the device kept, or `undefined` when it kept nothing that can be read. */
export function parseMetDays(kept: string | null): MetRecord | undefined {
  if (kept === null) return undefined;
  try {
    const { last, before, lines } = recordSchema.parse(JSON.parse(kept));
    return { last, before, lines: new Map(lines) };
  } catch {
    return undefined;
  }
}

const daySchema = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/));

const recordSchema = z.object({
  last: daySchema,
  before: z.optional(daySchema),
  lines: z.array(
    z.tuple([z.string(), z.object({ days: z.int().check(z.positive()), last: daySchema })]),
  ),
});
