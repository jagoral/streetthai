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

export const phraseAccesses = ["free", "pass"] as const;

export const clipSources = ["preview", "studio"] as const;

const timesEverySyllableRule = {
  path: ["clip", "timing"],
  message: "A clip's timing needs one start and one end per syllable.",
};

const meansEveryWordRule = {
  path: ["wordMeanings"],
  message: "A line needs one Word Meaning per word, and none for its particle.",
};

export type Voice = (typeof voices)[number];

export type Particle = keyof typeof particleScript;

export type ReviewStatus = (typeof reviewStatuses)[number];

/** `free` for everyone, or `pass` for a Learner with paid access (ADR-0012). */
export type PhraseAccess = (typeof phraseAccesses)[number];

export type ClipSource = (typeof clipSources)[number];

export const syllableSchema = z.strictObject({
  soundSpelling: z.string().trim().min(1),
  tone: z.enum(tones),
  joinsNext: z.boolean().default(false),
});

const seconds = z.number().nonnegative();

/**
 * When a clip says each syllable of its line, in seconds from its start, measured from the audio.
 * Between one syllable's end and the next one's start the voice pauses.
 */
export const clipTimingSchema = z
  .strictObject({
    starts: z.array(seconds).readonly(),
    ends: z.array(seconds).readonly(),
    length: seconds,
  })
  .refine(runsForward, "Syllables must follow one another inside the clip.");

export const clipSchema = z.strictObject({
  url: z.string().trim().min(1),
  source: z.enum(clipSources),
  timing: clipTimingSchema.optional(),
});

const english = z
  .string()
  .trim()
  .min(1)
  .refine((text) => !/\p{Script=Thai}/u.test(text), "Thai script is not allowed here.");

const learnerLineSchema = z
  .strictObject({
    thai: z.string().trim().min(1),
    particle: z.enum(particles),
    syllables: z.array(syllableSchema).min(1),
    wordMeanings: z.array(english).optional(),
    clip: clipSchema.optional(),
  })
  .refine(timesEverySyllable, timesEverySyllableRule)
  .refine(meansEveryWord, meansEveryWordRule);

export const phraseLineSchema = learnerLineSchema;

export const dishSentenceSchema = learnerLineSchema;

export const vendorLineSchema = z
  .strictObject({
    thai: z.string().trim().min(1),
    particle: z.enum(particles).optional(),
    syllables: z.array(syllableSchema).min(1),
    clip: clipSchema.optional(),
  })
  .refine(timesEverySyllable, timesEverySyllableRule);

/** A line of a single word or a Build-up step, which may stand without a polite particle. */
export const wordLineSchema = z
  .strictObject({
    thai: z.string().trim().min(1),
    particle: z.enum(particles).optional(),
    syllables: z.array(syllableSchema).min(1),
    wordMeanings: z.array(english).optional(),
    clip: clipSchema.optional(),
  })
  .refine(timesEverySyllable, timesEverySyllableRule)
  .refine(meansEveryWord, meansEveryWordRule);

export const replyVariantSchema = z.strictObject({
  meaning: z.string().trim().min(1),
  lines: z.record(z.enum(voices), vendorLineSchema).superRefine(eachMatchesItsVoice),
});

/** The most Reply Variants a Phrase Card has. */
export const mostReplies = 2;

export const phraseCardSchema = z
  .strictObject({
    id: z.string().trim().min(1),
    status: z.enum(reviewStatuses),
    access: z.enum(phraseAccesses),
    meaning: z.string().trim().min(1),
    tip: z.string().trim().min(1),
    /** How many syllables the first of two rows holds, where the sense breaks, for a long phrase. */
    firstRow: z.number().int().min(1).optional(),
    lines: z.record(z.enum(voices), phraseLineSchema).superRefine(eachMatchesItsVoice),
    /** When to say a reaction, in English. It stands in place of Reply Variants. */
    cue: english.optional(),
    replyVariants: z.array(replyVariantSchema).max(mostReplies).default([]),
  })
  .refine(({ cue, replyVariants }) => cue === undefined || replyVariants.length === 0, {
    path: ["cue"],
    message: "A reaction has a Cue or Reply Variants, not both.",
  });

/** One spoken item that is not a Phrase Card: a single word, or a Build-up step of a few words. */
export const wordCardSchema = z.strictObject({
  id: z.string().trim().min(1),
  status: z.enum(reviewStatuses),
  meaning: english,
  lines: z.record(z.enum(voices), wordLineSchema).superRefine(eachMatchesItsVoice),
});

/** A step says a word card or a Phrase Card, which may belong to another Topic. */
export const buildUpStepSchema = z.union([
  z.strictObject({ word: z.string().trim().min(1) }),
  z.strictObject({ phrase: z.string().trim().min(1) }),
]);

/** A Build-up: its verb first, and a full Phrase Card last. */
export const buildUpSchema = z.strictObject({
  id: z.string().trim().min(1),
  steps: z
    .array(buildUpStepSchema)
    .min(3)
    .max(5)
    .refine((steps) => {
      const [first, last] = [steps[0], steps.at(-1)];
      return first !== undefined && "word" in first && last !== undefined && "phrase" in last;
    }, "A Build-up starts with a word and ends on a Phrase Card."),
});

export const priceItemSchema = z.strictObject({
  id: z.string().trim().min(1),
  status: z.enum(reviewStatuses),
  amount: z.number().int().positive(),
  lines: z
    .partialRecord(z.enum(voices), vendorLineSchema)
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
  words: z.array(wordCardSchema).default([]),
  buildUps: z.array(buildUpSchema).default([]),
});

export type Syllable = z.infer<typeof syllableSchema>;

export type Clip = z.infer<typeof clipSchema>;

export type ClipTiming = z.infer<typeof clipTimingSchema>;

export type PhraseCard = z.infer<typeof phraseCardSchema>;

export type ReplyVariant = z.infer<typeof replyVariantSchema>;

export type PhraseLine = z.infer<typeof phraseLineSchema>;

export type VendorLine = z.infer<typeof vendorLineSchema>;

export type WordLine = z.infer<typeof wordLineSchema>;

export type WordCard = z.infer<typeof wordCardSchema>;

export type BuildUp = z.infer<typeof buildUpSchema>;

export type BuildUpStep = z.infer<typeof buildUpStepSchema>;

export type PriceItem = z.infer<typeof priceItemSchema>;

export type Dish = z.infer<typeof dishSchema>;

export type DishSentence = z.infer<typeof dishSentenceSchema>;

export type SpotCheck = z.infer<typeof spotCheckSchema>;

export type StudioPack = z.infer<typeof studioPackSchema>;

interface SyllableTimes {
  readonly starts: readonly number[];
  readonly ends: readonly number[];
  readonly length: number;
}

interface TimedClip {
  readonly timing?: SyllableTimes | undefined;
}

interface TimedLine {
  readonly syllables: readonly Syllable[];
  readonly clip?: TimedClip | undefined;
}

function timesEverySyllable({ syllables, clip }: TimedLine): boolean {
  if (clip?.timing === undefined) return true;
  const { starts, ends } = clip.timing;
  return starts.length === syllables.length && ends.length === syllables.length;
}

interface ExplainedLine {
  readonly particle?: Particle | undefined;
  readonly syllables: readonly Syllable[];
  readonly wordMeanings?: readonly string[] | undefined;
}

function meansEveryWord({ particle, syllables, wordMeanings }: ExplainedLine): boolean {
  if (wordMeanings === undefined) return true;
  const words = syllables.filter(({ joinsNext }) => !joinsNext).length;
  return wordMeanings.length === words - (particle === undefined ? 0 : 1);
}

function runsForward({ starts, ends, length }: SyllableTimes): boolean {
  return starts.every((start, index) => {
    const end = ends[index] ?? Number.NaN;
    return start < end && end <= (starts[index + 1] ?? length);
  });
}

interface VoiceCheckedLine {
  readonly thai: string;
  readonly particle?: Particle | undefined;
  readonly syllables: readonly Syllable[];
}

function eachMatchesItsVoice(
  lines: Partial<Readonly<Record<Voice, VoiceCheckedLine>>>,
  ctx: z.RefinementCtx,
): void {
  for (const voice of voices) {
    const line = lines[voice];
    if (line !== undefined) matchVoice(voice, line, ctx);
  }
}

function matchVoice(voice: Voice, line: VoiceCheckedLine, ctx: z.RefinementCtx): void {
  if (line.particle === undefined) return;
  const allowed: readonly Particle[] = particlesByVoice[voice];
  if (!allowed.includes(line.particle)) {
    ctx.addIssue({
      code: "custom",
      path: [voice, "particle"],
      message: `A ${voice} line ends with ${allowed.join(" or ")}, not ${line.particle}.`,
    });
    return;
  }
  if (!hasThaiParticle(line.thai, particleScript[line.particle])) {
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

function hasThaiParticle(thai: string, script: string): boolean {
  let index = thai.indexOf(script);
  while (index !== -1) {
    const next = thai.codePointAt(index + script.length);
    if (next === undefined || next < THAI_START || next > THAI_END) return true;
    index = thai.indexOf(script, index + 1);
  }
  return false;
}

const THAI_START = 0x0e00;
const THAI_END = 0x0e7f;
