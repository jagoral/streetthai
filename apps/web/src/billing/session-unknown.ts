import * as z from "zod/mini";

const refusalSchema = z.object({ error: z.object({ code: z.literal("session-ended") }) });

/**
 * Whether our server says that it does not know the session of a request. A network that asks for a login, or a proxy on the
 * way, can answer 401 too, but not in the words of our API, and our API has other words for a request that lost its session on
 * the way. The app hides the progress of the owner after this, so it must never guess. The answer can still be read
 * afterwards.
 */
export async function isSessionUnknown(response: Response): Promise<boolean> {
  if (response.status !== 401) return false;
  const body: unknown = await response
    .clone()
    .json()
    .catch(() => undefined);
  return refusalSchema.safeParse(body).success;
}
