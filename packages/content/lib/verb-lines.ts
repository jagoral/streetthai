import * as z from "zod/mini";
import { verbUses, type VerbUseSource } from "./data/verb-uses.ts";
import { lineWords, placeOfWord } from "./line-words.ts";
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
  /** The word card of the verb it stands under. */
  verb: filled,
  id: filled,
  packId: filled,
  status: z.enum(reviewStatuses),
  meaning: filled,
  isAnswer: z.boolean(),
  verbAt: z.int().check(z.minimum(0)),
  lines: spokenLinesSchema,
});

/** A use of a verb with its sound, and the pack that it comes from. */
export type VerbLine = z.infer<typeof verbLineSchema>;

/** A line that shows how people use a verb. */
export interface VerbUse {
  readonly id: string;
  readonly meaning: string;
  /** Whether the Learner hears it from the other person and does not say it. */
  readonly isAnswer: boolean;
  /** The place of the verb among the `lineWords` of the line. */
  readonly verbAt: number;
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
      .map(({ id, meaning, isAnswer, verbAt, lines }) => ({
        id,
        meaning,
        isAnswer,
        verbAt,
        lines,
      }));
}

/**
 * Takes the lines of `verbUses` out of `packs`, each only with a clip in both voices. They have a file of
 * their own, `src/content/verb-lines.json`, so that a free Word Set never brings another card, tip or
 * answer of a paid Topic.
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

  return Object.entries(verbUses).flatMap(([verb, uses]) =>
    uses.flatMap((use) => {
      const source = sourceOf(use);
      const verbCard = words.get(use.says ?? verb)?.card;
      const lines = spokenLinesSchema.safeParse(source?.said.lines);
      if (source === undefined || verbCard === undefined || !lines.success) return [];
      const verbAt = placeOfWord(lineWords(lines.data.male), lineWords(verbCard.lines.male));
      if (verbAt === undefined) return [];
      const { id, packId, card, said, isAnswer } = source;
      return [
        {
          verb,
          id,
          packId,
          status: card.status,
          meaning: said.meaning,
          isAnswer,
          verbAt,
          lines: lines.data,
        },
      ];
    }),
  );
}
