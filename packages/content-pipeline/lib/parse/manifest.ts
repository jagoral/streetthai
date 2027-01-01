import {
  buildUpSchema,
  dishDescriptionSchema,
  dishKinds,
  dishNoteSchema,
  mostReplies,
  packTopicSchema,
  packWordSetSchema,
  voices,
} from "@streetthai/content";
import { z } from "zod";
import { omit } from "zod/mini";

/** Every item StreetThai gives a voice, by Topic, with the brief the owner agreed to. */
export type Manifest = z.infer<typeof manifestSchema>;

export type Topic = z.infer<typeof topicSchema>;

export type ManifestItem = z.infer<typeof itemSchema>;

export type ItemKind = ManifestItem["kind"];

export type PhraseBrief = Omit<z.infer<typeof phraseSchema>, "kind">;

export type WordBrief = Omit<z.infer<typeof wordSchema>, "kind">;

export type PriceBrief = Omit<z.infer<typeof priceSchema>, "kind">;

export type DishBrief = Omit<z.infer<typeof dishSchema>, "kind">;

/** Thrown when the manifest is not one library: it names every problem. */
export class ManifestError extends Error {
  readonly problems: readonly string[];

  constructor(problems: readonly string[]) {
    super(`The library manifest is invalid:\n${problems.map((line) => `  - ${line}`).join("\n")}`);
    this.name = "ManifestError";
    this.problems = problems;
  }
}

export function parseManifest(text: string): Manifest {
  const result = manifestSchema.safeParse(JSON.parse(text));
  if (!result.success) {
    throw new ManifestError(
      result.error.issues.map(({ path, message }) => `${path.map(String).join(".")}: ${message}`),
    );
  }
  const problems = libraryProblems(result.data);
  if (problems.length > 0) throw new ManifestError(problems);
  return result.data;
}

function libraryProblems({ topics }: Manifest): readonly string[] {
  const items = topics.flatMap((topic) => topic.items);
  const buildUps = topics.flatMap((topic) => topic.buildUps);
  const kinds = new Map(items.map(({ id, kind }) => [id, kind]));
  return [
    ...topics.flatMap(({ id: topicId, about, items: own }) =>
      Object.entries(about?.fullerVersions ?? {}).flatMap(([fuller, simple]) => [
        ...(own.some(({ id }) => id === fuller)
          ? []
          : [`The Topic ${topicId} has no phrase ${fuller}, which it calls a fuller version.`]),
        ...(kinds.get(simple) === "phrase"
          ? []
          : [`${fuller} is a fuller version of ${simple}, which is no phrase.`]),
      ]),
    ),
    ...repeated([...items, ...buildUps].map(({ id }) => id)).map(
      (id) => `The id ${id} is used twice.`,
    ),
    ...repeated(topics.map(({ id }) => id)).map((id) => `The Topic ${id} is there twice.`),
    ...buildUps.flatMap(({ id, steps }) =>
      steps.flatMap((step) => {
        const [kind, item] = "word" in step ? ["word", step.word] : ["phrase", step.phrase];
        return kinds.get(item) === kind ? [] : [`The Build-up ${id} needs the ${kind} ${item}.`];
      }),
    ),
    ...topics.flatMap(aboutProblems),
    ...topics.flatMap((topic) => wordSetProblems(topic, kinds)),
    ...items.flatMap((item) =>
      item.kind === "phrase" &&
      item.replacedBy !== undefined &&
      kinds.get(item.replacedBy) !== "phrase"
        ? [`${item.id} is replaced by ${item.replacedBy}, which is no phrase.`]
        : [],
    ),
    ...items.flatMap((item) =>
      item.kind === "price" && item.id !== `baht-${item.amount}`
        ? [`The price ${item.id} must be called baht-${item.amount}.`]
        : [],
    ),
  ];
}

/** Every phrase of a Topic is in one of its Scenes, so none is lost when the pack is made. */
function aboutProblems({ id, about, items }: Topic): readonly string[] {
  const phrases = items.filter(({ kind }) => kind === "phrase").map((item) => item.id);
  if (about === undefined) {
    return phrases.length === 0 ? [] : [`The Topic ${id} has phrases and no access or Scenes.`];
  }
  const placed = about.scenes.flatMap((scene) => scene.phrases);
  return [
    ...phrases
      .filter((phrase) => !placed.includes(phrase))
      .map((phrase) => `The phrase ${phrase} is in no Scene of ${id}.`),
    ...repeated(placed).map((phrase) => `The phrase ${phrase} is in the Scenes of ${id} twice.`),
    ...[...placed, about.bestKnown]
      .filter((phrase) => !phrases.includes(phrase))
      .map((phrase) => `The Topic ${id} has no phrase ${phrase}.`),
  ];
}

function wordSetProblems(
  { id, wordSet, items }: Topic,
  kinds: ReadonlyMap<string, ItemKind>,
): readonly string[] {
  if (wordSet === undefined) return [];
  const { endsOn } = wordSet;
  return [
    ...(kinds.get(endsOn) === "phrase"
      ? []
      : [`The Word Set ${id} ends on ${endsOn}, which is no phrase.`]),
    ...(items.every(({ kind }) => kind === "word")
      ? []
      : [`The Word Set ${id} holds more than words.`]),
  ];
}

function repeated(ids: readonly string[]): readonly string[] {
  return [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
}

const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const english = z
  .string()
  .trim()
  .min(1)
  .refine((text) => !/\p{Script=Thai}/u.test(text), "The manifest holds no Thai script.");
const spoken = {
  id,
  situation: english,
  intent: english,
  /** Decides `kâ` or `ká` on the female line. */
  sentence: z.enum(["statement", "question"]),
  /** What else the writer must know, such as who hears the line. */
  notes: z.array(english).optional(),
};

const phraseSchema = z
  .strictObject({
    kind: z.literal("phrase"),
    ...spoken,
    /** How many Reply Variants the card has. */
    replies: z.number().int().min(0).max(mostReplies),
    /** The Cue of a reaction. That of a phrase with replies stands in its Topic, outside the approved text. */
    cue: english.optional(),
    /** The phrase of the map that takes this one's place. A cut phrase stays until that one is published. */
    replacedBy: id.optional(),
  })
  .refine(({ cue, replies }) => cue === undefined || replies === 0, {
    path: ["cue"],
    message: "A reaction has a Cue or replies, not both.",
  });

/** A single word, a Build-up step of a few words, or a line of a talk. */
const wordSchema = z.strictObject({
  kind: z.literal("word"),
  ...spoken,
  /** Who says it, when that is not the Learner. */
  speaker: english.optional(),
  /** The only voice that says it. Without it both do. */
  voice: z.enum(voices).optional(),
});

/** A price a vendor says. `short` asks for the clipped spoken form, such as "thousand two". */
const priceSchema = z.strictObject({
  kind: z.literal("price"),
  id,
  amount: z.number().int().min(1).max(9999),
  reading: z.enum(["full", "short"]),
  situation: english,
});

/** A dish to order. Learners see `name` and `description`, which also tells the writer which dish it is. */
const dishSchema = z.strictObject({
  kind: z.literal("dish"),
  id,
  name: english,
  /** The part of the menu it stands in. The dishes are listed in the order of the menu. */
  dishKind: z.enum(dishKinds),
  description: dishDescriptionSchema,
  note: z.optional(dishNoteSchema),
});

const itemSchema = z.discriminatedUnion("kind", [
  phraseSchema,
  wordSchema,
  priceSchema,
  dishSchema,
]);

const topicSchema = z.strictObject({
  id,
  title: english,
  /** What a Topic of phrases says about itself. The owner decides its access. */
  about: z.optional(omit(packTopicSchema, { title: true })),
  /** What a Word Set says about itself, and the phrase of the map it ends on. */
  wordSet: z.optional(omit(packWordSetSchema, { title: true })),
  /**
   * Its items are recorded in their order while the credits last, and a draft may lack the others. Without it a
   * Topic is recorded as a whole.
   */
  recordsInOrder: z.optional(z.literal(true)),
  /** Whether the native speaker reads every item of the Topic, or a sample of it. */
  nativeReads: z.enum(["all", "sample"]),
  /** Recorded for a test of the voice, and never published to Learners. */
  isTestOnly: z.boolean(),
  items: z.array(itemSchema),
  buildUps: z.array(buildUpSchema),
});

const manifestSchema = z.strictObject({ topics: z.array(topicSchema) });
