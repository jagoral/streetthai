import * as z from "zod/mini";

const wishSchema = z.object({
  /** When the Learner tapped. It tells two taps on one phrase apart. */
  tappedAt: z.iso.datetime(),
  /** When the phrase was saved, or `null` for a phrase that was removed. */
  savedAt: z.nullable(z.iso.datetime()),
  /** Whether a removal went before the save, so that the old place in the list must not come back. */
  isAfterRemoval: z.boolean(),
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
