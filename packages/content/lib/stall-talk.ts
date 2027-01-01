import { conversationCountries, moreConversationCountries } from "./data/first-conversation.ts";
import {
  stallChat,
  stallDrinks,
  stallHelp,
  stallOthers,
  stallPhrases,
  stallPrices,
  stallReplies,
  stallWishes,
} from "./data/stall-talk.ts";
import { isReal, voiced, type ConversationCard } from "./first-conversation.ts";
import { hasBothVoices, type Dish, type PackWord, type PhraseCard } from "./schema.ts";

/** What the Learner and the seller say to each other at the drinks stall. */
export interface StallTalk {
  readonly lines: Readonly<Record<StallLineId, ConversationCard>>;
  /** What the Learner can order. There is at least one. */
  readonly drinks: readonly [StallDrink, ...StallDrink[]];
  /** What the Learner can say about where they come from: every country that has its line. */
  readonly countries: readonly ConversationCard[];
  /** What a drink can cost, from low to high. There is at least one. */
  readonly prices: readonly [StallPrice, ...StallPrice[]];
  /** The phrases that may stand beside each line of the Learner as a wrong choice. */
  readonly others: Readonly<Record<StallOwnLine, readonly ConversationCard[]>>;
}

export interface StallDrink {
  /** The dish, whose picture shows it. */
  readonly slug: string;
  /** Such as "A Thai iced tea". */
  readonly name: string;
  /** What it can cost. Not every price has its recording. */
  readonly baht: readonly number[];
  /** How the Learner orders it. */
  readonly card: ConversationCard;
}

export interface StallPrice {
  readonly baht: number;
  /** How the seller says it. */
  readonly card: ConversationCard;
}

/** A line that the Learner says in every talk. */
export type StallOwnLine = keyof typeof stallPhrases;

export type StallLineId =
  | StallOwnLine
  | keyof typeof stallWishes
  | keyof typeof stallChat
  | keyof typeof stallHelp
  | keyof typeof stallReplies;

/** The phrases that hold a line of the talk. */
const stallPhraseIds: readonly string[] = [
  ...new Set([
    ...Object.values(stallPhrases),
    ...Object.values(stallWishes),
    ...Object.values(stallChat),
    ...Object.values(stallHelp),
    ...[...Object.values(stallReplies), ...stallPrices].map(({ to }) => to),
  ]),
];

/**
 * Puts the talk together, or returns `undefined` while a line that it needs is missing. A placeholder counts
 * as missing, because only an internal build shows it. A wrong choice that is missing leaves the talk whole.
 */
export function stallTalkFrom(packs: readonly StallSource[]): StallTalk | undefined {
  const phrases = packs.flatMap((pack) => pack.phrases).filter(isReal);
  const words = packs
    .flatMap((pack) => pack.words)
    .filter(isReal)
    .filter(hasBothVoices);
  const dishes = packs.flatMap((pack) => pack.dishes).filter(isReal);
  const phrase = (id: string) => voiced(phrases.find((card) => card.id === id));
  const reply = ({ to, meaning }: SellerLine) => {
    const lines = phrases
      .find(({ id }) => id === to)
      ?.replyVariants.find((variant) => variant.meaning === meaning)?.lines;
    return lines && voiced({ id: `${to}: ${meaning}`, meaning, lines });
  };
  const others = (ids: readonly string[]) => ids.flatMap((id) => phrase(id) ?? []);
  const wishes = {
    lessSweet: phrase(stallWishes.lessSweet),
    noBag: phrase(stallWishes.noBag),
    payCash: phrase(stallWishes.payCash),
    noWorries: phrase(stallWishes.noWorries),
    yes: phrase(stallWishes.yes),
    no: phrase(stallWishes.no),
    right: phrase(stallWishes.right),
    notRight: phrase(stallWishes.notRight),
  };
  const lines = {
    ...wishes,
    isHot: phrase(stallChat.isHot),
    learning: phrase(stallChat.learning),
    onHoliday: phrase(stallChat.onHoliday),
    likeIt: phrase(stallChat.likeIt),
    toGo: phrase(stallPhrases.toGo),
    askPrice: phrase(stallPhrases.askPrice),
    askToPay: phrase(stallPhrases.askToPay),
    thanks: phrase(stallPhrases.thanks),
    again: phrase(stallHelp.again),
    slowly: phrase(stallHelp.slowly),
    onlyCash: reply(stallReplies.onlyCash),
    cardIsFine: reply(stallReplies.cardIsFine),
    comeAgain: reply(stallReplies.comeAgain),
    thanksToo: reply(stallReplies.thanksToo),
    gotIt: reply(stallReplies.gotIt),
    fine: reply(stallReplies.fine),
    sure: reply(stallReplies.sure),
    allRight: reply(stallReplies.allRight),
    isLessSweet: reply(stallReplies.isLessSweet),
    wantsBag: reply(stallReplies.wantsBag),
    wantsReceipt: reply(stallReplies.wantsReceipt),
    hotToo: reply(stallReplies.hotToo),
    youAreGood: reply(stallReplies.youAreGood),
    whereFrom: reply(stallReplies.whereFrom),
    likesThailand: reply(stallReplies.likesThailand),
    glad: reply(stallReplies.glad),
    soldOut: reply(stallReplies.soldOut),
    moreSlowly: reply(stallReplies.moreSlowly),
  };
  const [price, ...otherPrices] = stallPrices.flatMap(({ baht, ...line }) => {
    const card = reply(line);
    return card === undefined ? [] : [{ baht, card }];
  });
  const [drink, ...otherDrinks] = stallDrinks.flatMap(({ slug, name, meaning, baht }) => {
    const dish = dishes.find((one) => one.slug === slug);
    const card = dish && voiced({ id: `dish: ${slug}`, meaning, lines: dish.sentences });
    return card === undefined || dish === undefined ? [] : [{ slug, name, card, baht }];
  });
  if (drink === undefined || otherDrinks.length < stallDrinks.length - 1) return undefined;
  const isSold = ({ baht }: StallDrink) =>
    [price, ...otherPrices].some((one) => one !== undefined && baht.includes(one.baht));
  if (!isWhole(lines) || price === undefined || ![drink, ...otherDrinks].every(isSold))
    return undefined;
  return {
    lines,
    drinks: [drink, ...otherDrinks],
    prices: [price, ...otherPrices],
    countries: [...conversationCountries, ...moreConversationCountries].flatMap(
      (id) => phrase(id) ?? voiced(words.find((card) => card.id === id)) ?? [],
    ),
    others: {
      toGo: others(stallOthers.toGo),
      askPrice: others(stallOthers.askPrice),
      askToPay: others(stallOthers.askToPay),
      thanks: others(stallOthers.thanks),
    },
  };
}

/** The part of a pack that can hold a line of the talk. */
export interface StallSource {
  readonly phrases: readonly PhraseCard[];
  readonly words: readonly PackWord[];
  readonly dishes: readonly Dish[];
}

/** Whether the pack holds a line of the talk. */
export function holdsStallLine({ phrases, dishes }: StallSource): boolean {
  return (
    phrases.some(({ id }) => stallPhraseIds.includes(id)) ||
    dishes.some(({ slug }) => stallDrinks.some((drink) => drink.slug === slug))
  );
}

interface SellerLine {
  readonly to: string;
  readonly meaning: string;
}

function isWhole(
  lines: Readonly<Record<StallLineId, ConversationCard | undefined>>,
): lines is Readonly<Record<StallLineId, ConversationCard>> {
  return Object.values(lines).every((card) => card !== undefined);
}
