import { z } from "zod";

const transcriptSchema = z.object({ text: z.string() });

export function parseTranscript(body: unknown): string {
  return transcriptSchema.parse(body).text;
}
