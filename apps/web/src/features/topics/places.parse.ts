import { z } from "zod";
import { noPlaces, type Places } from "./places.ts";

/** Reads what the device kept, and starts without places when it is not readable. */
export function parsePlaces(kept: string | null): Places {
  if (kept === null) return noPlaces;
  try {
    const { opened, topicId, freeTopicId } = placesSchema.parse(JSON.parse(kept));
    return {
      opened,
      ...(topicId === undefined ? {} : { topicId }),
      ...(freeTopicId === undefined ? {} : { freeTopicId }),
    };
  } catch {
    return noPlaces;
  }
}

const placesSchema = z.object({
  opened: z.record(z.string(), z.string()),
  topicId: z.string().optional(),
  freeTopicId: z.string().optional(),
});
