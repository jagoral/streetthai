import * as z from "zod/mini";
import { hobbyUses } from "./data/hobby-uses.ts";
import { notOrQuestionUses } from "./data/not-or-question.ts";
import { verbUses, type VerbUseSource } from "./data/verb-uses.ts";
import { lineWords, placeOfWords, type LineWord } from "./line-words.ts";
import {
  reviewStatuses,
  voices,
  wordLineSchema,
  type StudioPack,
  type Voice,
  type WordLine,
} from "./schema.ts";

const spokenLinesSchema = z.record(
  z.enum(voices),
  wordLineSchema.check(z.refine(({ clip }) => clip !== undefined)),
);

const filled = z.string().check(z.minLength(1));

const verbLineSchema = z.strictObject({
  /** The word card of the verb or the hobby that it stands under. */
  verb: filled,
  id: filled,
  packId: filled,
  status: z.enum(reviewStatuses),
  meaning: filled,
  isAnswer: z.boolean(),
  verbAt: z.int().check(z.minimum(0)),
  verbLength: z.int().check(z.minimum(1)),
  lines: spokenLinesSchema,
});

/** A use of a verb or a hobby with its sound, and the pack that it comes from. */
export type VerbLine = z.infer<typeof verbLineSchema>;

/** A line that shows how people use a verb, or say whether they like a hobby. */
export interface VerbUse {
  readonly id: string;
  readonly meaning: string;
  /** Whether the Learner hears it from the other person and does not say it. */
  readonly isAnswer: boolean;
  /** The place among the `lineWords` of the line where the words of the card begin. */
  readonly verbAt: number;
  /** How many `lineWords` the card has: one for "eat", two for "go to the sea". */
  readonly verbLength: number;
  readonly lines: Readonly<Record<Voice, WordLine>>;
}

/** Finds the uses of a verb by its word card, among the stored lines that `isOpen` lets through. */
export function verbUsesOf(
  input: unknown,
  isOpen: (line: VerbLine) => boolean,
): (wordId: string) => readonly VerbUse[] {
  const open = z.array(verbLineSchema).parse(input).filter(isOpen);
  return (wordId) =>
    open
      .filter(({ verb }) => verb === wordId)
      .map(({ id, meaning, isAnswer, verbAt, verbLength, lines }) => ({
        id,
        meaning,
        isAnswer,
        verbAt,
        verbLength,
        lines,
      }));
}

/**
 * Takes the lines of `verbUses`, `hobbyUses` and `notOrQuestionUses` out of `packs`, each only with a clip in both voices. They
 * have a file of their own, `src/content/verb-lines.json`, so that a free Word Set never brings another
 * card, tip or answer of a paid Topic.
 */
export function verbLinesOf(packs: readonly StudioPack[]): readonly VerbLine[] {
  const words = new Map(
    packs.flatMap((pack) =>
      pack.words.map((card) => [card.id, { card, packId: pack.id }] as const),
    ),
  );
  const phrases = new Map(
    packs.flatMap((pack) =>
      pack.phrases.map((card) => [card.id, { card, packId: pack.id }] as const),
    ),
  );

  function sourceOf(use: VerbUseSource) {
    if ("line" in use) {
      const found = words.get(use.line);
      return found && { ...found, said: found.card, id: use.line, isAnswer: use.isAnswer === true };
    }
    const found = phrases.get("phrase" in use ? use.phrase : use.to);
    if (found === undefined) return undefined;
    if ("phrase" in use) return { ...found, said: found.card, id: use.phrase, isAnswer: false };
    const place = found.card.replyVariants.findIndex(({ meaning }) => meaning === use.answer);
    const said = found.card.replyVariants[place];
    return said && { ...found, said, id: `${use.to}-answer-${place + 1}`, isAnswer: true };
  }

  return Object.entries({ ...verbUses, ...hobbyUses, ...notOrQuestionUses }).flatMap(
    ([verb, uses]) =>
      uses.flatMap((use) => {
        const source = sourceOf(use);
        const lines = spokenLinesSchema.safeParse(source?.said.lines);
        if (source === undefined || !lines.success) return [];
        const said = lineWords(lines.data.male);
        const marked =
          use.marks === undefined
            ? lineWords(words.get(use.says ?? verb)?.card.lines.male ?? { syllables: [] })
            : said.filter((word) => isSpelled(word, use.marks)).slice(0, 1);
        const verbAt = marked.length === 0 ? undefined : placeOfWords(said, marked);
        if (verbAt === undefined) return [];
        const { id, packId, card, isAnswer } = source;
        return [
          {
            verb,
            id,
            packId,
            status: card.status,
            meaning: source.said.meaning,
            isAnswer,
            verbAt,
            verbLength: marked.length,
            lines: lines.data,
          },
        ];
      }),
  );
}

function isSpelled({ syllables }: LineWord, spelling: string | undefined): boolean {
  return syllables.map(({ soundSpelling }) => soundSpelling).join("-") === spelling;
}
