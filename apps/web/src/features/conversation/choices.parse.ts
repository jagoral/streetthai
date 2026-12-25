import { z } from "zod";
import { noChoices, type Choices } from "./conversation-steps.ts";

/** Reads the kept choices. What this version of the app does not know counts as nothing. */
export function parseChoices(kept: string | null): Choices {
  if (kept === null) return noChoices;
  const { name, country, occupation } = choicesSchema.parse(JSON.parse(kept));
  return { name, country, occupation };
}

const choicesSchema = z.object({
  name: z.string().default(""),
  country: z.string().optional(),
  occupation: z.string().optional(),
});
