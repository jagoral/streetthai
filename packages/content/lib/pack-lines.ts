import {
  voices,
  type Clip,
  type ReviewStatus,
  type StudioPack,
  type Voice,
  type WordLine,
} from "./schema.ts";

export type SpokenLine = WordLine & { readonly clip: Clip };

export interface PackLine {
  readonly id: string;
  readonly packId: string;
  readonly status: ReviewStatus;
  readonly meaning: string;
  readonly lines: Readonly<Partial<Record<Voice, SpokenLine>>>;
}

export function spokenLinesOf({
  id: packId,
  phrases,
  words,
  prices,
  dishes,
}: StudioPack): readonly PackLine[] {
  const replies = phrases.flatMap(({ id, status, replyVariants }) =>
    replyVariants.map((reply, place) => ({ ...reply, id: `${id}#${place + 1}`, status })),
  );
  const priced = prices.map((price) => ({ ...price, meaning: `${price.amount} baht` }));
  const served = dishes.map(({ slug, status, name, sentences }) => ({
    id: `dish-${slug}`,
    status,
    meaning: name,
    lines: sentences,
  }));
  return [...phrases, ...replies, ...words, ...priced, ...served].flatMap(
    ({ id, status, meaning, lines }) => {
      const spoken = voicedLines(lines);
      return Object.keys(spoken).length === 0
        ? []
        : [{ id, packId, status, meaning, lines: spoken }];
    },
  );
}

function voicedLines(lines: Readonly<Partial<Record<Voice, WordLine>>>): PackLine["lines"] {
  return Object.fromEntries(
    voices.flatMap((voice) => {
      const line = lines[voice];
      return line?.clip === undefined ? [] : [[voice, { ...line, clip: line.clip }]];
    }),
  );
}
