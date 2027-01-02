import * as z from "zod/mini";
import { taughtLines, visitSteps, type FirstVisit } from "./visit-run.ts";

/** The visit that the phone kept, or `undefined` for none, and for one that this version cannot read. */
export function parseFirstVisit(kept: string | null): FirstVisit | undefined {
  if (kept === null) return undefined;
  try {
    return visitSchema.safeParse(JSON.parse(kept)).data;
  } catch {
    return undefined;
  }
}

const linesSchema = z.array(z.enum(taughtLines));

const visitSchema = z.object({
  from: z.enum(["start", "old-app"]),
  soup: z.nullable(z.enum(["spicy", "mild"])),
  person: z.literal("ploy"),
  step: z.enum(visitSteps),
  wrong: z.nullable(z.string()),
  hasMissed: z.boolean(),
  hasMissedWord: z.boolean(),
  fresh: linesSchema,
  linesReady: linesSchema,
  said: linesSchema,
  hearsAgain: z.boolean(),
  day: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
});
