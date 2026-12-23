import { tones } from "@streetthai/ui";
import { particles } from "@streetthai/content";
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

const vendorLineSchema = learnerLineSchema.extend({ particle: z.enum(particles).nullable() });

const replyVariantSchema = z.object({
  meaning: z.string().min(1),
  sentence: z.enum(["statement", "question"]),
  male: vendorLineSchema,
  female: vendorLineSchema,
});

/** The structured output Gemini returns for each kind of item (ADR-0009). */
export const generatedSchemas = {
  phrase: z.object({
    meaning: z.string().min(1),
    tip: z.string().min(1),
    male: learnerLineSchema,
    female: learnerLineSchema,
    replyVariants: z.array(replyVariantSchema).length(2),
  }),
  price: z.object({ male: learnerLineSchema, female: learnerLineSchema }),
  dish: z.object({ male: learnerLineSchema, female: learnerLineSchema }),
} as const;

export type ItemKind = keyof typeof generatedSchemas;

export type Generated<Kind extends ItemKind> = z.infer<(typeof generatedSchemas)[Kind]>;

export type GeneratedLine = z.infer<typeof vendorLineSchema>;

export type ParseResult<Value> =
  | { readonly ok: true; readonly value: Value }
  | { readonly ok: false; readonly problems: readonly string[] };

export function parseGenerated<Value>(schema: z.ZodType<Value>, text: string): ParseResult<Value> {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, problems: ["The output is not JSON."] };
  }
  const result = schema.safeParse(body);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    problems: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
  };
}
