import { z } from "zod";
import type { Places } from "./places.ts";

/** Reads what the device kept, or `undefined` when it kept nothing that can be read. */
export function parsePlaces(kept: string | null): Places | undefined {
  if (kept === null) return undefined;
  try {
    const { opened, topicId, freeTopicId } = placesSchema.parse(JSON.parse(kept));
    return {
      opened,
      ...(topicId === undefined ? {} : { topicId }),
      ...(freeTopicId === undefined ? {} : { freeTopicId }),
    };
  } catch {
    return undefined;
  }
}

const placesSchema = z.object({
  opened: z.record(z.string(), z.string()),
  topicId: z.string().optional(),
  freeTopicId: z.string().optional(),
});
