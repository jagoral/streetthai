import { currentPhraseId } from "@streetthai/content";
import * as z from "zod/mini";

/** The lines that wait to be learned, as they are kept. */
export interface KeptNext {
  /** Taken one by one with "Learn it next", the first one first. */
  readonly taken: readonly string[];
  /** Brought by "Learn these lines next". They wait behind the taken ones. */
  readonly behind: readonly string[];
}

export const nobodyWaits: KeptNext = { taken: [], behind: [] };

const keptSchema = z.object({
  taken: z.optional(z.array(z.unknown())),
  behind: z.optional(z.array(z.unknown())),
});

/** Reads which lines wait, and leaves out what it cannot read. A phrase that got a new id waits under it. */
export function parseLearnNext(kept: string | null): KeptNext {
  if (kept === null) return nobodyWaits;
  try {
    const { taken = [], behind = [] } = keptSchema.parse(JSON.parse(kept));
    return { taken: idsIn(taken), behind: idsIn(behind) };
  } catch {
    return nobodyWaits;
  }
}

function idsIn(kept: readonly unknown[]): readonly string[] {
  const ids = kept.flatMap((one) => (typeof one === "string" ? [currentPhraseId(one)] : []));
  return [...new Set(ids)];
}
