import * as z from "zod/mini";

/** What the device keeps of the last answer about the Learner's access. */
export interface KeptAccess {
  /** Who it was about, or `null` for a Learner who was signed out. */
  readonly learnerId: string | null;
  readonly paidUntil: string | null;
  readonly endedAt: string | null;
}

/** Reads what the device kept, or nothing when it is not readable. */
export function parseKeptAccess(kept: string | null): KeptAccess | undefined {
  if (kept === null) return undefined;
  try {
    return keptAccessSchema.parse(JSON.parse(kept));
  } catch {
    return undefined;
  }
}

const keptAccessSchema = z.object({
  learnerId: z.nullable(z.string()),
  paidUntil: z.nullable(z.iso.datetime()),
  endedAt: z.nullable(z.iso.datetime()),
});
