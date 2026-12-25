import { z } from "zod";
import type { ClipAttempt } from "../adapters.ts";

/** What a rerun needs from the saved report of an item that did not finish. */
export type EarlierReport = z.infer<typeof earlierReportSchema>;

export function parseItemReport(text: string): EarlierReport {
  return earlierReportSchema.parse(JSON.parse(text));
}

const problems = z.array(z.string()).readonly();

const takeSchema = z.object({
  seed: z.number(),
  thai: z.string(),
  transcript: z.string().nullable(),
  lufs: z.number().nullable(),
  durationMs: z.number().nullable(),
  credits: z.number().nullable(),
  problems,
  isFirstHalf: z.boolean().exactOptional(),
  isFromSentence: z.boolean().exactOptional(),
}) satisfies z.ZodType<ClipAttempt>;

const earlierReportSchema = z.object({
  id: z.string(),
  failure: z.string().nullable(),
  takes: z.record(z.string(), z.array(takeSchema).readonly()).readonly(),
});
