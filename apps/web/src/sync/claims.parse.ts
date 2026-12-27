import * as z from "zod/mini";

const count = z.int().check(z.gte(0));

const claimsSchema = z.record(
  z.string(),
  z.object({
    answer: z.enum(["no", "later"]),
    /** The day of the last answer. */
    day: z.string(),
    /** How often the question was closed without an answer. */
    closings: count,
    /** How many phrases were opened there at that time. */
    opened: count,
  }),
);

/** What somebody answered to "Are these phrases yours?", by the prefix of the area that it was about. */
export type Claims = z.infer<typeof claimsSchema>;

export function parseClaims(kept: string | null): Claims {
  if (kept === null) return {};
  try {
    return claimsSchema.safeParse(JSON.parse(kept)).data ?? {};
  } catch {
    return {};
  }
}
