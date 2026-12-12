import { z } from "zod";

/**
 * Reads the `{ code, message }` Better Auth puts in an error response body, keeping whichever
 * of the two is a string.
 */
export function parseAuthRefusal(body: unknown): AuthRefusal {
  return authRefusalSchema.parse(body);
}

export type AuthRefusal = z.infer<typeof authRefusalSchema>;

const authRefusalSchema = z
  .object({
    code: z.string().optional().catch(undefined),
    message: z.string().optional().catch(undefined),
  })
  .catch({});
