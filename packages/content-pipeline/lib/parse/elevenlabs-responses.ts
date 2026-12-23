import { z } from "zod";
import type { Alignment } from "../adapters.ts";

export function parseTranscript(body: unknown): string {
  return transcriptSchema.parse(body).text;
}

/** Reads forced alignment: when each character of the text is said, in the order of the text. */
export function parseAlignment(body: unknown): Alignment {
  return alignmentSchema.parse(body).characters;
}

const alignmentSchema = z.object({
  characters: z
    .array(z.object({ text: z.string(), start: z.number(), end: z.number() }))
    .readonly(),
}) satisfies z.ZodType<AlignedText>;

interface AlignedText {
  readonly characters: Alignment;
}

const transcriptSchema = z.object({ text: z.string() });
