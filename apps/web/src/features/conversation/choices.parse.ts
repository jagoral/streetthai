import * as z from "zod/mini";
import { noChoices, type Choices } from "./conversation-places.ts";

/** Reads the kept choices. What this version of the app does not know counts as nothing. */
export function parseChoices(kept: string | null): Choices {
  if (kept === null) return noChoices;
  const { name, country, ownCountry, occupation } = choicesSchema.parse(JSON.parse(kept));
  return { name, country, ownCountry, occupation };
}

const choicesSchema = z.object({
  name: z.prefault(z.string(), ""),
  country: z.optional(z.string()),
  ownCountry: z.prefault(z.string(), ""),
  occupation: z.optional(z.string()),
});
