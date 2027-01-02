import {
  dishSchema,
  phraseCardSchema,
  priceItemSchema,
  voices,
  wordCardSchema,
  type Dish,
  type PackWord,
  type PhraseCard,
  type PriceItem,
  type Voice,
} from "@streetthai/content";
import type { z } from "zod";
import type { DishBrief, PhraseBrief, PriceBrief, WordBrief } from "./parse/manifest.ts";
import {
  lineProblems,
  meaningProblems,
  ownLineProblems,
  sharedLineProblems,
  spacingProblems,
  spokenBy,
  type ParticleRule,
  type SpokenLine,
} from "./check-line.ts";
import { fitProblems, stageFitProblems } from "./fit-problems.ts";
import {
  generatedSchemas,
  parseGenerated,
  parseValue,
  type GeneratedLine,
} from "./parse/generated.ts";
import { isNumeral, numberReadings } from "./thai-number.ts";

/** A raw generation either becomes an item, or yields every problem found and no item. */
export type Check<Item> =
  | { readonly ok: true; readonly item: Item }
  | { readonly ok: false; readonly problems: readonly string[] };

export function checkPhrase(brief: PhraseBrief, text: string): Check<PhraseCard> {
  const parsed = parseGenerated(generatedSchemas.phrase, text);
  if (!parsed.ok) return parsed;
  const { meaning, tip, line, female = line, replies } = parsed.value;
  const problems = [
    ...learnerLineProblems(line, female, "required"),
    ...(replies.length === brief.replies
      ? []
      : [`replies: write exactly ${brief.replies}, not ${replies.length}.`]),
    ...replies.flatMap((reply, index) => [
      ...lineProblems(`replies.${index}`, reply.line, "optional"),
      ...sharedLineProblems(`replies.${index}`, reply.line),
    ]),
    ...(thaiScript.test(tip) ? ["tip: Thai script is not allowed here."] : []),
  ];
  return judge(
    problems,
    phraseCardSchema,
    {
      id: brief.id,
      status: "generated",
      meaning,
      tip,
      ...(brief.cue === undefined ? {} : { cue: brief.cue }),
      lines: {
        male: spokenBy("male", brief.sentence, line),
        female: spokenBy("female", brief.sentence, female),
      },
      replyVariants: replies.map((reply) => ({
        meaning: reply.meaning,
        lines: bothVoices(reply.question ? "question" : "statement", reply.line),
      })),
    },
    ({ lines, replyVariants }) => [
      ...voices.flatMap((voice) => stageFitProblems(`${voice} line`, lines[voice])),
      ...replyVariants.flatMap((reply, index) =>
        voices.flatMap((voice) =>
          stageFitProblems(`replies.${index} ${voice}`, reply.lines[voice]),
        ),
      ),
    ],
  );
}

/**
 * Checks a single word, a Build-up step or a line of a talk, each of which may stand without a polite
 * particle. A line that one person says gets only their voice.
 */
export function checkWord(brief: WordBrief, text: string): Check<PackWord> {
  const parsed = parseGenerated(generatedSchemas.word, text);
  if (!parsed.ok) return parsed;
  const { meaning, line, female } = parsed.value;
  const { voice: only } = brief;
  const herLine = female ?? line;
  return judge(
    only === undefined
      ? learnerLineProblems(line, herLine, "optional")
      : oneVoiceProblems(only, line, female),
    wordCardSchema,
    {
      id: brief.id,
      status: "generated",
      meaning,
      lines: {
        ...(only === "female" ? {} : { male: spokenBy("male", brief.sentence, line) }),
        ...(only === "male" ? {} : { female: spokenBy("female", brief.sentence, herLine) }),
      },
    },
    ({ lines }) =>
      voices.flatMap((voice) => {
        const spoken = lines[voice];
        return spoken === undefined ? [] : stageFitProblems(`${voice} line`, spoken);
      }),
  );
}

export function checkPrice(brief: PriceBrief, text: string): Check<PriceItem> {
  const parsed = parseGenerated(generatedSchemas.price, text);
  if (!parsed.ok) return parsed;
  const { line } = parsed.value;
  const problems = [
    ...lineProblems("line", line),
    ...meaningProblems("line", line),
    ...spacingProblems("line", line),
    ...amountProblems("line", brief, line),
  ];
  return judge(
    problems,
    priceItemSchema,
    {
      id: brief.id,
      status: "generated",
      amount: brief.amount,
      lines: bothVoices("statement", line),
    },
    ({ lines }) =>
      voices.flatMap((voice) => {
        const spoken = lines[voice];
        return spoken === undefined ? [] : fitProblems(`${voice} line`, spoken);
      }),
  );
}

export function checkDish(brief: DishBrief, text: string): Check<Dish> {
  const parsed = parseGenerated(generatedSchemas.dish, text);
  if (!parsed.ok) return parsed;
  const { line } = parsed.value;
  return judge(
    [...lineProblems("line", line), ...spacingProblems("line", line)],
    dishSchema,
    {
      slug: brief.id,
      status: "generated",
      name: brief.name,
      kind: brief.dishKind,
      description: brief.description,
      ...(brief.note === undefined ? {} : { note: brief.note }),
      sentences: bothVoices("statement", line),
    },
    ({ sentences }) =>
      voices.flatMap((voice) => stageFitProblems(`${voice} line`, sentences[voice])),
  );
}

function learnerLineProblems(
  line: GeneratedLine,
  female: GeneratedLine,
  particleRule: ParticleRule,
): readonly string[] {
  const own = [...lineProblems("line", line, particleRule), ...meaningProblems("line", line)];
  if (female === line) return [...own, ...sharedLineProblems("line", line)];
  return [
    ...own,
    ...lineProblems("female", female, particleRule),
    ...meaningProblems("female", female),
    ...ownLineProblems("female", "female", female),
  ];
}

function oneVoiceProblems(
  voice: Voice,
  line: GeneratedLine,
  female: GeneratedLine | undefined,
): readonly string[] {
  return [
    ...lineProblems("line", line, "optional"),
    ...meaningProblems("line", line),
    ...ownLineProblems("line", voice, line),
    ...(female === undefined
      ? []
      : [
          `female: only a ${voice === "male" ? "man" : "woman"} says this line, so leave "female" out.`,
        ]),
  ];
}

function bothVoices(
  sentence: PhraseBrief["sentence"],
  line: GeneratedLine,
): Record<Voice, SpokenLine> {
  return {
    male: spokenBy("male", sentence, line),
    female: spokenBy("female", sentence, line),
  };
}

function judge<Item>(
  problems: readonly string[],
  schema: z.core.$ZodType<Item>,
  item: object,
  misfits: (item: Item) => readonly string[],
): Check<Item> {
  if (problems.length > 0) return { ok: false, problems };
  const parsed = parseValue(schema, item);
  if (!parsed.ok) return parsed;
  const unfit = misfits(parsed.value);
  return unfit.length > 0 ? { ok: false, problems: unfit } : { ok: true, item: parsed.value };
}

function amountProblems(where: string, brief: PriceBrief, line: GeneratedLine): string[] {
  const words = line.words.map((word) => word.thai);
  const first = words.findIndex(isNumeral);
  const last = words.findLastIndex(isNumeral);
  const said = first === -1 ? "" : words.slice(first, last + 1).join("");
  const accepted = numberReadings(brief.amount, brief.reading);
  return accepted.includes(said)
    ? []
    : [
        `${where}: the line must say ${brief.amount} as ${accepted.join(" or ")}, in its own words.`,
      ];
}

const thaiScript = /\p{Script=Thai}/u;
