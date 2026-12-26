import * as z from "zod/mini";

const wishSchema = z.object({
  /** When the phrase was saved, or `null` for a phrase that was removed. */
  savedAt: z.nullable(z.iso.datetime()),
  /** Whether it was removed just before, so that its old place in the list must not come back. */
  isAgain: z.boolean(),
});

/** What the Learner last wanted for one phrase. */
export type Wish = z.infer<typeof wishSchema>;

/** Reads what the device kept, or nothing when it is not readable. */
export function parseWish(kept: string | null): Wish | undefined {
  if (kept === null) return undefined;
  try {
    return wishSchema.parse(JSON.parse(kept));
  } catch {
    return undefined;
  }
}
