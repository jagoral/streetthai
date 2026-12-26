import * as z from "zod/mini";
import type { Missed } from "./missed-store.ts";

/** Reads what the device kept, or `undefined` when it kept nothing that can be read. */
export function parseMissed(kept: string | null): Missed | undefined {
  if (kept === null) return undefined;
  try {
    return z.array(z.tuple([z.string(), z.string()])).parse(JSON.parse(kept));
  } catch {
    return undefined;
  }
}
