import { tones } from "@streetthai/ui";
import * as z from "zod/mini";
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

/** A text that is not empty, without the spaces around it. */
const filled = z.string().check(z.trim(), z.minLength(1));

export const syllableSchema = z.strictObject({
  soundSpelling: filled,
  tone: z.enum(tones),
  joinsNext: z.prefault(z.boolean(), false),
});

const seconds = z.number().check(z.nonnegative());

/**
 * When a clip says each syllable of its line, in seconds from its start, measured from the audio.
 * Between one syllable's end and the next one's start the voice pauses.
 */
export const clipTimingSchema = z
  .strictObject({
    starts: z.readonly(z.array(seconds)),
    ends: z.readonly(z.array(seconds)),
    length: seconds,
  })
  .check(z.refine(runsForward, "Syllables must follow one another inside the clip."));

export const clipSchema = z.strictObject({
  url: filled,
  source: z.enum(clipSources),
  timing: z.optional(clipTimingSchema),
});

const english = z.string().check(
  z.trim(),
  z.minLength(1),
  z.refine((text) => !/\p{Script=Thai}/u.test(text), "Thai script is not allowed here."),
);

const learnerLineSchema = z
  .strictObject({
    thai: filled,
    particle: z.enum(particles),
    syllables: z.array(syllableSchema).check(z.minLength(1)),
    wordMeanings: z.optional(z.array(english)),
    clip: z.optional(clipSchema),
  })
  .check(
    z.refine(timesEverySyllable, timesEverySyllableRule),
    z.refine(meansEveryWord, meansEveryWordRule),
  );

export const phraseLineSchema = learnerLineSchema;

export const dishSentenceSchema = learnerLineSchema;

/** A line of a single word or a Build-up step, which may stand without a polite particle. */
export const wordLineSchema = z
  .strictObject({
    thai: filled,
    particle: z.optional(z.enum(particles)),
    syllables: z.array(syllableSchema).check(z.minLength(1)),
    wordMeanings: z.optional(z.array(english)),
    clip: z.optional(clipSchema),
  })
  .check(
    z.refine(timesEverySyllable, timesEverySyllableRule),
    z.refine(meansEveryWord, meansEveryWordRule),
  );

/** A line of the other person. Not every reply has its Word Meanings yet. */
export const vendorLineSchema = wordLineSchema;

export const replyVariantSchema = z.strictObject({
  meaning: filled,
  lines: z.record(z.enum(voices), vendorLineSchema).check(z.superRefine(eachMatchesItsVoice)),
});

/** The most Reply Variants a Phrase Card has. */
export const mostReplies = 2;

export const phraseCardSchema = z
  .strictObject({
    id: filled,
    status: z.enum(reviewStatuses),
    meaning: filled,
    tip: filled,
    /** How many syllables the first of two rows holds, where the sense breaks, for a long phrase. */
    firstRow: z.optional(z.int().check(z.minimum(1))),
    lines: z.record(z.enum(voices), phraseLineSchema).check(z.superRefine(eachMatchesItsVoice)),
    /** The Cue of a reaction, in place of Reply Variants. That of another phrase stands in its Topic. */
    cue: z.optional(english),
    replyVariants: z.prefault(z.array(replyVariantSchema).check(z.maxLength(mostReplies)), []),
  })
  .check(
    z.refine(({ cue, replyVariants }) => cue === undefined || replyVariants.length === 0, {
      path: ["cue"],
      message: "A reaction has a Cue or Reply Variants, not both.",
    }),
  );

/**
 * One spoken item that is not a Phrase Card: a single word, a Build-up step of a few words, or a line of a
 * talk. What a person of a talk says has one voice, theirs.
 */
export const wordCardSchema = z.strictObject({
  id: filled,
  status: z.enum(reviewStatuses),
  meaning: english,
  lines: z
    .partialRecord(z.enum(voices), wordLineSchema)
    .check(
      z.refine(hasAVoice, "A word needs a line in at least one voice."),
      z.superRefine(eachMatchesItsVoice),
    ),
});

/** A step says a word card or a Phrase Card, which may belong to another Topic. */
export const buildUpStepSchema = z.union([
  z.strictObject({ word: filled }),
  z.strictObject({ phrase: filled }),
]);

/** A Build-up: its verb first, and a full Phrase Card last. */
export const buildUpSchema = z.strictObject({
  id: filled,
  steps: z.array(buildUpStepSchema).check(
    z.minLength(3),
    z.maxLength(5),
    z.refine((steps) => {
      const [first, last] = [steps[0], steps.at(-1)];
      return first !== undefined && "word" in first && last !== undefined && "phrase" in last;
    }, "A Build-up starts with a word and ends on a Phrase Card."),
  ),
});

export const priceItemSchema = z.strictObject({
  id: filled,
  status: z.enum(reviewStatuses),
  amount: z.int().check(z.positive()),
  lines: z
    .partialRecord(z.enum(voices), vendorLineSchema)
    .check(
      z.refine(hasAVoice, "A price needs a line in at least one voice."),
      z.superRefine(eachMatchesItsVoice),
    ),
});

/** What comes on the plate, in English: the main things of the dish and never everything in it. */
export const dishDescriptionSchema = english.check(
  z.maxLength(160, "A dish is described in at most 160 characters."),
  z.regex(/^\p{Lu}/u, "It starts with a capital letter."),
);

/** One English sentence about an order that its picture alone would get wrong. Only the Learner reads it. */
export const dishNoteSchema = english.check(
  z.maxLength(120, "A dish has a note of at most 120 characters."),
  z.regex(/^\p{Lu}.*\.$/u, "It is a sentence."),
);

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
  slug: z.string().check(z.regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)),
  status: z.enum(reviewStatuses),
  name: filled,
  kind: z.enum(dishKinds),
  description: dishDescriptionSchema,
  note: z.optional(dishNoteSchema),
  sentences: z.record(z.enum(voices), dishSentenceSchema).check(z.superRefine(eachMatchesItsVoice)),
});

export const spotCheckSchema = z.strictObject({
  passed: z.boolean(),
  reviewer: filled,
  date: z.iso.date(),
});

/** A run of Phrase Cards by id, in the order Learners see them. */
export const sceneSchema = z.strictObject({
  id: filled,
  title: english,
  phrases: z.array(filled).check(z.minLength(1)),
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
  title: english.check(
    z.refine(
      (title) => title.length <= longestNoteTitle,
      `The title of a note has at most ${longestNoteTitle} characters.`,
    ),
  ),
  text: english.check(
    z.refine(
      (text) => text.length <= longestNoteText,
      `The text of a note has at most ${longestNoteText} characters.`,
    ),
  ),
  confirmedBy: z.enum(noteConfirmations),
});

const longestCueBesideReplies = 70;

/** What a Topic says about itself. The library map decides it, and `content:topics` writes it. */
export const packTopicSchema = z.strictObject({
  title: english,
  access: z.enum(phraseAccesses),
  story: english,
  /** One sentence for the Learner who has finished the Topic, such as "You can order food in Thai." */
  canSay: z.optional(english),
  cultureNotes: z.array(cultureNoteSchema),
  scenes: z.array(sceneSchema).check(z.minLength(1)),
  /** The id of the phrase that stands for the Topic in a list. */
  bestKnown: filled,
  /**
   * The phrases of the Topic that are the longer or more polite version of a simple phrase, each with the id
   * of the simple one, which may be in another Topic. It stands here and not on the card, because it changes
   * no text that somebody approved.
   */
  fullerVersions: z.optional(z.record(filled, filled)),
  /** The notes "Good to know", each by the id of its phrase. They stand here for the same reason. */
  goodToKnow: z.optional(z.record(filled, goodToKnowSchema)),
  /** The Cues of phrases that have Reply Variants, each by the id of its phrase. They stand here for the same reason. */
  cues: z.optional(
    z.record(
      filled,
      english.check(
        z.refine(
          (cue) => cue.length <= longestCueBesideReplies,
          `A Cue has at most ${longestCueBesideReplies} characters.`,
        ),
      ),
    ),
  ),
});

/** The longest note of a Word Set, which is two lines on a phone. */
const longestNote = 95;

/** What a Word Set says about itself. Its words are the words of its pack, in the order they are said. */
export const packWordSetSchema = z.strictObject({
  title: english,
  note: z.optional(
    english.check(
      z.refine(
        (note) => note.length <= longestNote,
        `A note has at most ${longestNote} characters.`,
      ),
    ),
  ),
  /** The id of the phrase it ends on. The set belongs to the Topic of that phrase. */
  endsOn: filled,
  /** Only for a set that is free although its Topic needs the Thailand Pass (ADR-0012). */
  access: z.optional(z.literal("free")),
});

/** One Topic with its phrases, one Word Set, or the prices and dishes, which belong to none and are free. */
export const studioPackSchema = z
  .strictObject({
    id: filled,
    automatedChecksPassed: z.boolean(),
    spotCheck: z.nullable(spotCheckSchema),
    /**
     * Whether it has held every item of its part of the library that nobody held or cut. It stays true,
     * so an item added or rewritten later does not take the pack from a live build.
     */
    isWhole: z.boolean(),
    topic: z.optional(packTopicSchema),
    wordSet: z.optional(packWordSetSchema),
    phrases: z.array(phraseCardSchema),
    prices: z.array(priceItemSchema),
    dishes: z.array(dishSchema),
    words: z.prefault(z.array(wordCardSchema), []),
    buildUps: z.prefault(z.array(buildUpSchema), []),
  })
  .check(
    z.superRefine(scenesHoldEveryPhrase),
    z.refine(
      ({ wordSet, phrases, prices, dishes, buildUps }) =>
        wordSet === undefined ||
        phrases.length + prices.length + dishes.length + buildUps.length === 0,
      { path: ["wordSet"], message: "A Word Set holds only words." },
    ),
  );

export type Syllable = z.infer<typeof syllableSchema> & {
  /**
   * Only on a word that the Learner wrote, such as their name, which no pack holds: how large it stands beside the
   * Sound Spelling. The app knows no tone for it.
   */
  readonly ownScale?: number;
};

export type Clip = z.infer<typeof clipSchema>;

export type ClipTiming = z.infer<typeof clipTimingSchema>;

export type PhraseCard = z.infer<typeof phraseCardSchema>;

export type ReplyVariant = z.infer<typeof replyVariantSchema>;

export type PhraseLine = z.infer<typeof phraseLineSchema>;

export type VendorLine = z.infer<typeof vendorLineSchema>;

export type WordLine = z.infer<typeof wordLineSchema>;

/** A word as its pack holds it, in both voices or in one. */
export type PackWord = z.infer<typeof wordCardSchema>;

/** A word that both voices say. Wherever a Learner has chosen a voice, only these may stand. */
export interface WordCard extends PackWord {
  lines: Record<Voice, WordLine>;
}

export function hasBothVoices(word: PackWord): word is WordCard {
  return voices.every((voice) => word.lines[voice] !== undefined);
}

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

function scenesHoldEveryPhrase({ topic, phrases }: ScenedPack, ctx: z.core.$RefinementCtx): void {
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

function hasAVoice(lines: Partial<Readonly<Record<Voice, VoiceCheckedLine>>>): boolean {
  return Object.keys(lines).length > 0;
}

function eachMatchesItsVoice(
  lines: Partial<Readonly<Record<Voice, VoiceCheckedLine>>>,
  ctx: z.core.$RefinementCtx,
): void {
  for (const voice of voices) {
    const line = lines[voice];
    if (line !== undefined) matchVoice(voice, line, ctx);
  }
}

function matchVoice(voice: Voice, line: VoiceCheckedLine, ctx: z.core.$RefinementCtx): void {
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
