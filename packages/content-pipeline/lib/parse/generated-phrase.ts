import { tones } from "@streetthai/ui";
import { particles, voices } from "@streetthai/content";
import { z } from "zod";

const wordSchema = z.object({
  thai: z.string().min(1),
  syllables: z.array(z.object({ soundSpelling: z.string().min(1), tone: z.enum(tones) })).min(1),
});

const learnerLineSchema = z.object({
  thai: z.string().min(1),
  particle: z.enum(particles),
  words: z.array(wordSchema).min(1),
});

const replyVariantSchema = z.object({
  voice: z.enum(voices),
  meaning: z.string().min(1),
  thai: z.string().min(1),
  particle: z.enum(particles).nullable(),
  words: z.array(wordSchema).min(1),
});

/** The one structured output Gemini returns for a brief (ADR-0009). */
export const generatedPhraseSchema = z.object({
  meaning: z.string().min(1),
  tip: z.string().min(1),
  male: learnerLineSchema,
  female: learnerLineSchema,
  replyVariants: z.array(replyVariantSchema).length(2),
});

export type GeneratedPhrase = z.infer<typeof generatedPhraseSchema>;

export type GeneratedLine = z.infer<typeof learnerLineSchema>;

export type ReplyVariantDraft = z.infer<typeof replyVariantSchema>;

export type GeneratedWord = z.infer<typeof wordSchema>;

export type GeneratedPhraseResult =
  | { readonly ok: true; readonly phrase: GeneratedPhrase }
  | { readonly ok: false; readonly problems: readonly string[] };

export function parseGeneratedPhrase(text: string): GeneratedPhraseResult {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, problems: ["The output is not JSON."] };
  }
  const result = generatedPhraseSchema.safeParse(body);
  if (result.success) return { ok: true, phrase: result.data };
  return {
    ok: false,
    problems: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
  };
}
