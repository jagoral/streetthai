import {
  voices,
  type Clip,
  type Dish,
  type PackWord,
  type PhraseCard,
  type PriceItem,
  type StudioPack,
  type Syllable,
  type Voice,
} from "@streetthai/content";
import { settleAll } from "./settle.ts";

/** One line as one voice says it, with its clip once it has one. */
export interface VoicedLine {
  readonly thai: string;
  readonly syllables: readonly Syllable[];
  readonly clip?: Clip | undefined;
}

/** Where a line stands. `name` is unique in the library and names the clip. */
export interface LinePlace {
  readonly name: string;
  readonly voice: Voice;
  /** Whether a ball rides the line, so its clip needs the time of every syllable. */
  readonly rides: boolean;
}

export interface NamedLine extends Pick<LinePlace, "name" | "voice"> {
  readonly line: VoicedLine;
}

/** Any item the library holds. */
export type LibraryCard = PhraseCard | PriceItem | Dish | PackWord;

/** Returns a line changed or as it was. It never changes which fields the line has. */
export type ChangeLine = <Line extends VoicedLine>(line: Line, place: LinePlace) => Promise<Line>;

/** Every line of one card, replies included, with the name of its place. */
export function cardLines(card: LibraryCard): readonly NamedLine[] {
  if ("slug" in card) return named(card.slug, card.sentences);
  return [
    ...named(card.id, card.lines),
    ...("replyVariants" in card
      ? card.replyVariants.flatMap(({ lines }, index) =>
          named(`${card.id}-reply-${index + 1}`, lines),
        )
      : []),
  ];
}

function named(
  name: string,
  lines: Partial<Readonly<Record<Voice, VoicedLine>>>,
): readonly NamedLine[] {
  return voices.flatMap((voice) => {
    const line = lines[voice];
    return line === undefined ? [] : [{ name: `${name}-${voice}`, voice, line }];
  });
}

/** Changes every line of a pack. Each waits for all the others, and the first failure is thrown. */
export async function mapPackLines(pack: StudioPack, change: ChangeLine): Promise<StudioPack> {
  const [phrases, prices, dishes, words] = await Promise.all([
    settleAll(pack.phrases.map((card) => mapPhraseLines(card, change))),
    settleAll(pack.prices.map((item) => mapPriceLines(item, change))),
    settleAll(pack.dishes.map((dish) => mapDishLines(dish, change))),
    settleAll(pack.words.map((word) => mapWordLines(word, change))),
  ]);
  return { ...pack, phrases, prices, dishes, words };
}

export async function mapPhraseLines(card: PhraseCard, change: ChangeLine): Promise<PhraseCard> {
  const [lines, replyVariants] = await settleBoth(
    mapVoices(card.id, card.lines, change),
    settleAll(
      card.replyVariants.map(async (reply, index) => ({
        ...reply,
        lines: await mapVoices(`${card.id}-reply-${index + 1}`, reply.lines, change),
      })),
    ),
  );
  return { ...card, lines, replyVariants };
}

export async function mapPriceLines(item: PriceItem, change: ChangeLine): Promise<PriceItem> {
  return { ...item, lines: await mapOwnVoices(item.id, item.lines, change, false) };
}

export async function mapDishLines(dish: Dish, change: ChangeLine): Promise<Dish> {
  return { ...dish, sentences: await mapVoices(dish.slug, dish.sentences, change) };
}

export async function mapWordLines(word: PackWord, change: ChangeLine): Promise<PackWord> {
  return { ...word, lines: await mapOwnVoices(word.id, word.lines, change, true) };
}

async function mapVoices<Line extends VoicedLine>(
  name: string,
  lines: Readonly<Record<Voice, Line>>,
  change: ChangeLine,
): Promise<Record<Voice, Line>> {
  const [male, female] = await settleBoth(
    change(lines.male, { name: `${name}-male`, voice: "male", rides: true }),
    change(lines.female, { name: `${name}-female`, voice: "female", rides: true }),
  );
  return { male, female };
}

/** Changes the lines of an item that not every voice has to say. */
async function mapOwnVoices<Line extends VoicedLine>(
  name: string,
  { male, female }: Readonly<Partial<Record<Voice, Line>>>,
  change: ChangeLine,
  rides: boolean,
): Promise<Partial<Record<Voice, Line>>> {
  const place = (voice: Voice) => ({ name: `${name}-${voice}`, voice, rides });
  const [said, saidByWoman] = await settleBoth(
    male === undefined ? Promise.resolve(male) : change(male, place("male")),
    female === undefined ? Promise.resolve(female) : change(female, place("female")),
  );
  return {
    ...(said === undefined ? {} : { male: said }),
    ...(saidByWoman === undefined ? {} : { female: saidByWoman }),
  };
}

async function settleBoth<First, Second>(
  first: Promise<First>,
  second: Promise<Second>,
): Promise<readonly [First, Second]> {
  await Promise.allSettled([first, second]);
  return [await first, await second];
}
