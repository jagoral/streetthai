import { z } from "zod";

export function parseTranscript(body: unknown): string {
  return transcriptSchema.parse(body).text;
}

const transcriptSchema = z.object({ text: z.string() });
