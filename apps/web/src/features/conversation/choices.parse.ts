import { z } from "zod";
import { noChoices, type Choices } from "./conversation-places.ts";

/** Reads the kept choices. What this version of the app does not know counts as nothing. */
export function parseChoices(kept: string | null): Choices {
  if (kept === null) return noChoices;
  const { name, country, ownCountry, occupation } = choicesSchema.parse(JSON.parse(kept));
  return { name, country, ownCountry, occupation };
}

const choicesSchema = z.object({
  name: z.string().default(""),
  country: z.string().optional(),
  ownCountry: z.string().default(""),
  occupation: z.string().optional(),
});
