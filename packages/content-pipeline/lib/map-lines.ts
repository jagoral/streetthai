import type {
  Clip,
  Dish,
  PhraseCard,
  PriceItem,
  StudioPack,
  Syllable,
  Voice,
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

/** Returns a line changed or as it was. It never changes which fields the line has. */
export type ChangeLine = <Line extends VoicedLine>(line: Line, place: LinePlace) => Promise<Line>;

/** Changes every line of a pack. Each waits for all the others, and the first failure is thrown. */
export async function mapPackLines(pack: StudioPack, change: ChangeLine): Promise<StudioPack> {
  const [phrases, prices, dishes] = await Promise.all([
    settleAll(pack.phrases.map((card) => mapPhraseLines(card, change))),
    settleAll(pack.prices.map((item) => mapPriceLines(item, change))),
    settleAll(pack.dishes.map((dish) => mapDishLines(dish, change))),
  ]);
  return { ...pack, phrases, prices, dishes };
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
  const { male, female } = item.lines;
  const place = (voice: Voice) => ({ name: `${item.id}-${voice}`, voice, rides: false });
  const [said, saidByWoman] = await settleBoth(
    male === undefined ? Promise.resolve(male) : change(male, place("male")),
    female === undefined ? Promise.resolve(female) : change(female, place("female")),
  );
  return {
    ...item,
    lines: {
      ...(said === undefined ? {} : { male: said }),
      ...(saidByWoman === undefined ? {} : { female: saidByWoman }),
    },
  };
}

export async function mapDishLines(dish: Dish, change: ChangeLine): Promise<Dish> {
  return { ...dish, sentences: await mapVoices(dish.slug, dish.sentences, change) };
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

async function settleBoth<First, Second>(
  first: Promise<First>,
  second: Promise<Second>,
): Promise<readonly [First, Second]> {
  await Promise.allSettled([first, second]);
  return [await first, await second];
}
