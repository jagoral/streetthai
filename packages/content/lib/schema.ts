import { tones } from "@streetthai/ui";
import { z } from "zod";
import { particleScript } from "./data/particles.ts";

export const voices = ["male", "female"] as const;

export const particlesByVoice = {
  male: ["kráp"],
  female: ["kâ", "ká"],
} as const satisfies Readonly<Record<Voice, readonly Particle[]>>;

export const particles = [...particlesByVoice.male, ...particlesByVoice.female] as const;

export const reviewStatuses = ["placeholder", "generated", "audited"] as const;

export const clipSources = ["preview", "studio"] as const;

export type Voice = (typeof voices)[number];

export type Particle = keyof typeof particleScript;

export type ReviewStatus = (typeof reviewStatuses)[number];

export type ClipSource = (typeof clipSources)[number];

export const syllableSchema = z.strictObject({
  soundSpelling: z.string().trim().min(1),
  tone: z.enum(tones),
  joinsNext: z.boolean().default(false),
});

export const clipSchema = z.strictObject({
  url: z.string().trim().min(1),
  source: z.enum(clipSources),
});

export const dishSentenceSchema = z.strictObject({
  thai: z.string().trim().min(1),
  particle: z.enum(particles),
  syllables: z.array(syllableSchema).min(1),
});

export const phraseLineSchema = dishSentenceSchema.extend({
  clip: clipSchema.optional(),
});

export const phraseCardSchema = z.strictObject({
  id: z.string().trim().min(1),
  status: z.enum(reviewStatuses),
  meaning: z.string().trim().min(1),
  tip: z.string().trim().min(1),
  lines: z.record(z.enum(voices), phraseLineSchema).superRefine(eachMatchesItsVoice),
});

export const priceItemSchema = z.strictObject({
  id: z.string().trim().min(1),
  status: z.enum(reviewStatuses),
  amount: z.number().int().positive(),
  lines: z
    .partialRecord(z.enum(voices), phraseLineSchema)
    .refine((lines) => Object.keys(lines).length > 0, "A price needs a line in at least one voice.")
    .superRefine(eachMatchesItsVoice),
});

export const dishSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  status: z.enum(reviewStatuses),
  name: z.string().trim().min(1),
  sentences: z.record(z.enum(voices), dishSentenceSchema).superRefine(eachMatchesItsVoice),
});

export const spotCheckSchema = z.strictObject({
  passed: z.boolean(),
  reviewer: z.string().trim().min(1),
  date: z.iso.date(),
});

export const studioPackSchema = z.strictObject({
  id: z.string().trim().min(1),
  automatedChecksPassed: z.boolean(),
  spotCheck: spotCheckSchema.nullable(),
  phrases: z.array(phraseCardSchema),
  prices: z.array(priceItemSchema),
  dishes: z.array(dishSchema),
});

export type Syllable = z.infer<typeof syllableSchema>;

export type Clip = z.infer<typeof clipSchema>;

export type PhraseCard = z.infer<typeof phraseCardSchema>;

export type PhraseLine = z.infer<typeof phraseLineSchema>;

export type PriceItem = z.infer<typeof priceItemSchema>;

export type Dish = z.infer<typeof dishSchema>;

export type DishSentence = z.infer<typeof dishSentenceSchema>;

export type SpotCheck = z.infer<typeof spotCheckSchema>;

export type StudioPack = z.infer<typeof studioPackSchema>;

function eachMatchesItsVoice(
  lines: Partial<Readonly<Record<Voice, DishSentence>>>,
  ctx: z.RefinementCtx,
): void {
  for (const voice of voices) {
    const line = lines[voice];
    if (line !== undefined) matchVoice(voice, line, ctx);
  }
}

function matchVoice(voice: Voice, line: DishSentence, ctx: z.RefinementCtx): void {
  const allowed: readonly Particle[] = particlesByVoice[voice];
  if (!allowed.includes(line.particle)) {
    ctx.addIssue({
      code: "custom",
      path: [voice, "particle"],
      message: `A ${voice} line ends with ${allowed.join(" or ")}, not ${line.particle}.`,
    });
    return;
  }
  if (!line.thai.includes(particleScript[line.particle])) {
    ctx.addIssue({
      code: "custom",
      path: [voice, "thai"],
      message: `The Thai does not carry the ${line.particle} particle.`,
    });
  }
  if (!line.syllables.some((syllable) => syllable.soundSpelling === line.particle)) {
    ctx.addIssue({
      code: "custom",
      path: [voice, "syllables"],
      message: `The Sound Spelling does not carry the ${line.particle} particle.`,
    });
  }
}
