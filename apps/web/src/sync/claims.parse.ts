import * as z from "zod/mini";

const claimsSchema = z.record(z.string(), z.int().check(z.gte(0)));

/** Who said "no" to "Are these phrases yours?", by the id of the account, and how many phrases were opened there then. */
export type Claims = z.infer<typeof claimsSchema>;

export function parseClaims(kept: string | null): Claims {
  if (kept === null) return {};
  try {
    return claimsSchema.safeParse(JSON.parse(kept)).data ?? {};
  } catch {
    return {};
  }
}
