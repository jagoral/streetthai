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

/** Whether a Topic is `free` for everyone or needs paid access, `pass` (ADR-0012). */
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

/** A line of the other person. Not every reply has its Word Meanings yet. */
export const vendorLineSchema = wordLineSchema;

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

/** What comes on the plate, in English: the main things of the dish and never everything in it. */
export const dishDescriptionSchema = english
  .max(160, "A dish is described in at most 160 characters.")
  .regex(/^\p{Lu}/u, "It starts with a capital letter.");

/** One English sentence about an order that its picture alone would get wrong. Only the Learner reads it. */
export const dishNoteSchema = english
  .max(120, "A dish has a note of at most 120 characters.")
  .regex(/^\p{Lu}.*\.$/u, "It is a sentence.");

/** The parts of the menu, in the order Learners see them. The dishes of Food stand in this order too. */
export const dishKinds = [
  "rice",
  "noodles",
  "curries-soups",
  "grilled-salads",
  "vegetables-sides",
  "sweets",
  "drinks",
] as const;

export const dishSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  status: z.enum(reviewStatuses),
  name: z.string().trim().min(1),
  kind: z.enum(dishKinds),
  description: dishDescriptionSchema,
  note: dishNoteSchema.optional(),
  sentences: z.record(z.enum(voices), dishSentenceSchema).superRefine(eachMatchesItsVoice),
});

export const spotCheckSchema = z.strictObject({
  passed: z.boolean(),
  reviewer: z.string().trim().min(1),
  date: z.iso.date(),
});

/** A run of Phrase Cards by id, in the order Learners see them. */
export const sceneSchema = z.strictObject({
  id: z.string().trim().min(1),
  title: english,
  phrases: z.array(z.string().trim().min(1)).min(1),
});

/** What a native speaker confirmed about Thai manners, in English. */
export const cultureNoteSchema = z.strictObject({ title: english, text: english });

/** Who confirmed a note. A live build shows only what a native speaker confirmed. */
export const noteConfirmations = ["ai", "native"] as const;

/** The longest title of a note, which is one line beside "Good to know" on a phone of 390 px. */
const longestNoteTitle = 26;

/** The longest text of a note, which is two sentences. */
const longestNoteText = 240;

/** One interesting fact about Thailand beside a phrase, in English. */
export const goodToKnowSchema = z.strictObject({
  title: english.refine(
    (title) => title.length <= longestNoteTitle,
    `The title of a note has at most ${longestNoteTitle} characters.`,
  ),
  text: english.refine(
    (text) => text.length <= longestNoteText,
    `The text of a note has at most ${longestNoteText} characters.`,
  ),
  confirmedBy: z.enum(noteConfirmations),
});

/** What a Topic says about itself. The library map decides it, and `content:topics` writes it. */
export const packTopicSchema = z.strictObject({
  title: english,
  access: z.enum(phraseAccesses),
  story: english,
  /** One sentence for the Learner who has finished the Topic, such as "You can order food in Thai." */
  canSay: english.optional(),
  cultureNotes: z.array(cultureNoteSchema),
  scenes: z.array(sceneSchema).min(1),
  /** The id of the phrase that stands for the Topic in a list. */
  bestKnown: z.string().trim().min(1),
  /**
   * The phrases of the Topic that are the longer or more polite version of a simple phrase, each with the id
   * of the simple one, which may be in another Topic. It stands here and not on the card, because it changes
   * no text that somebody approved.
   */
  fullerVersions: z.record(z.string().trim().min(1), z.string().trim().min(1)).optional(),
  /** The notes "Good to know", each by the id of its phrase. They stand here for the same reason. */
  goodToKnow: z.record(z.string().trim().min(1), goodToKnowSchema).optional(),
});

/** The longest note of a Word Set, which is two lines on a phone. */
const longestNote = 95;

/** What a Word Set says about itself. Its words are the words of its pack, in the order they are said. */
export const packWordSetSchema = z.strictObject({
  title: english,
  note: english
    .refine((note) => note.length <= longestNote, `A note has at most ${longestNote} characters.`)
    .optional(),
  /** The id of the phrase it ends on. The set belongs to the Topic of that phrase. */
  endsOn: z.string().trim().min(1),
});

/** One Topic with its phrases, one Word Set, or the prices and dishes, which belong to none and are free. */
export const studioPackSchema = z
  .strictObject({
    id: z.string().trim().min(1),
    automatedChecksPassed: z.boolean(),
    spotCheck: spotCheckSchema.nullable(),
    /**
     * Whether it has held every item of its part of the library that nobody held or cut. It stays true,
     * so an item added or rewritten later does not take the pack from a live build.
     */
    isWhole: z.boolean(),
    topic: packTopicSchema.optional(),
    wordSet: packWordSetSchema.optional(),
    phrases: z.array(phraseCardSchema),
    prices: z.array(priceItemSchema),
    dishes: z.array(dishSchema),
    words: z.array(wordCardSchema).default([]),
    buildUps: z.array(buildUpSchema).default([]),
  })
  .superRefine(scenesHoldEveryPhrase)
  .refine(
    ({ wordSet, phrases, prices, dishes, buildUps }) =>
      wordSet === undefined ||
      phrases.length + prices.length + dishes.length + buildUps.length === 0,
    { path: ["wordSet"], message: "A Word Set holds only words." },
  );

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

export type DishKind = Dish["kind"];

export type DishSentence = z.infer<typeof dishSentenceSchema>;

export type SpotCheck = z.infer<typeof spotCheckSchema>;

export type StudioPack = z.infer<typeof studioPackSchema>;

export type PackTopic = z.infer<typeof packTopicSchema>;

export type PackWordSet = z.infer<typeof packWordSetSchema>;

export type Scene = z.infer<typeof sceneSchema>;

export type CultureNote = z.infer<typeof cultureNoteSchema>;

export type GoodToKnow = z.infer<typeof goodToKnowSchema>;

interface ScenedPack {
  readonly topic?: PackTopic | undefined;
  readonly phrases: readonly Pick<PhraseCard, "id" | "status">[];
}

function scenesHoldEveryPhrase({ topic, phrases }: ScenedPack, ctx: z.RefinementCtx): void {
  const refuse = (path: (string | number)[], message: string) =>
    ctx.addIssue({ code: "custom", path, message });
  if (topic === undefined) {
    if (phrases.length > 0) refuse(["topic"], "Phrases need a Topic.");
    return;
  }
  const inPack = new Set(phrases.map(({ id }) => id));
  const seen = new Set<string>();
  for (const [index, scene] of topic.scenes.entries()) {
    for (const id of scene.phrases) {
      const path = ["topic", "scenes", index, "phrases"];
      if (!inPack.has(id)) refuse(path, `The pack has no phrase ${id}.`);
      if (seen.has(id)) refuse(path, `${id} is in the Scenes twice.`);
      seen.add(id);
    }
  }
  for (const id of inPack) if (!seen.has(id)) refuse(["phrases"], `${id} is in no Scene.`);
  const best = phrases.find(({ id }) => id === topic.bestKnown);
  if (best === undefined) {
    refuse(["topic", "bestKnown"], `The pack has no phrase ${topic.bestKnown}.`);
  } else if (
    best.status === "placeholder" &&
    phrases.some(({ status }) => status !== best.status)
  ) {
    refuse(["topic", "bestKnown"], `${best.id} is a placeholder, so testers would not see it.`);
  }
}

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
