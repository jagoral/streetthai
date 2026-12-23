import {
  dishSchema,
  phraseCardSchema,
  priceItemSchema,
  type Dish,
  type Particle,
  type PhraseCard,
  type PriceItem,
  type Syllable,
} from "@streetthai/content";
import type { DishBrief, PhraseBrief, PriceBrief } from "./briefs.ts";
import { lineProblems, particleEnding, spacingProblems, syllablesOf } from "./check-line.ts";
import {
  generatedSchemas,
  parseGenerated,
  type GeneratedLine,
  type ParseResult,
} from "./parse/generated.ts";
import { isNumeral, numberReadings } from "./thai-number.ts";

/** A raw generation either becomes an item, or yields every problem found and no item. */
export type Check<Item> =
  | { readonly ok: true; readonly item: Item }
  | { readonly ok: false; readonly problems: readonly string[] };

export function checkPhrase(brief: PhraseBrief, text: string): Check<PhraseCard> {
  const parsed = parseGenerated(generatedSchemas.phrase, text);
  if (!parsed.ok) return parsed;
  const { meaning, tip, male, female, replyVariants } = parsed.value;
  const problems = [
    ...lineProblems("male", "male", brief.sentence, male),
    ...lineProblems("female", "female", brief.sentence, female),
    ...replyVariants.flatMap((reply, index) => [
      ...lineProblems(
        `replyVariants.${index}.male`,
        "male",
        reply.sentence,
        reply.male,
        "optional",
      ),
      ...lineProblems(
        `replyVariants.${index}.female`,
        "female",
        reply.sentence,
        reply.female,
        "optional",
      ),
    ]),
    ...(thaiScript.test(tip) ? ["tip: Thai script is not allowed here."] : []),
  ];
  return judge(
    problems,
    parseGenerated(
      phraseCardSchema,
      JSON.stringify({
        id: brief.id,
        status: "generated",
        meaning,
        tip,
        lines: { male: toLine(male), female: toLine(female) },
        replyVariants: replyVariants.map((reply) => ({
          meaning: reply.meaning,
          lines: { male: toLine(reply.male), female: toLine(reply.female) },
        })),
      }),
    ),
  );
}

export function checkPrice(brief: PriceBrief, text: string): Check<PriceItem> {
  const parsed = parseGenerated(generatedSchemas.price, text);
  if (!parsed.ok) return parsed;
  const { male, female } = parsed.value;
  const problems = [
    ...lineProblems("male", "male", "statement", male),
    ...lineProblems("female", "female", "statement", female),
    ...spacingProblems("male", male),
    ...spacingProblems("female", female),
    ...amountProblems("male", brief, male),
    ...amountProblems("female", brief, female),
  ];
  return judge(
    problems,
    parseGenerated(
      priceItemSchema,
      JSON.stringify({
        id: priceId(brief),
        status: "generated",
        amount: brief.amount,
        lines: { male: toLine(male), female: toLine(female) },
      }),
    ),
  );
}

export function checkDish(brief: DishBrief, text: string): Check<Dish> {
  const parsed = parseGenerated(generatedSchemas.dish, text);
  if (!parsed.ok) return parsed;
  const { male, female } = parsed.value;
  const problems = [
    ...lineProblems("male", "male", "statement", male),
    ...lineProblems("female", "female", "statement", female),
    ...spacingProblems("male", male),
    ...spacingProblems("female", female),
  ];
  return judge(
    problems,
    parseGenerated(
      dishSchema,
      JSON.stringify({
        slug: brief.slug,
        status: "generated",
        name: brief.name,
        sentences: { male: toLine(male), female: toLine(female) },
      }),
    ),
  );
}

export function priceId(brief: PriceBrief): string {
  return `baht-${brief.amount}`;
}

function judge<Item>(problems: readonly string[], item: ParseResult<Item>): Check<Item> {
  const all = item.ok ? problems : [...problems, ...item.problems];
  return item.ok && all.length === 0
    ? { ok: true, item: item.value }
    : { ok: false, problems: all };
}

interface ContentLine {
  readonly thai: string;
  readonly particle?: Particle;
  readonly syllables: readonly Syllable[];
}

function toLine(line: GeneratedLine): ContentLine {
  const particle = particleEnding(line);
  return {
    thai: line.thai,
    ...(particle === undefined ? {} : { particle }),
    syllables: syllablesOf(line),
  };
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
