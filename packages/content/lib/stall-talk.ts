import { stallPhrases, stallPrices, stallReplies } from "./data/stall-talk.ts";
import { isReal, voiced, type ConversationCard } from "./first-conversation.ts";
import type { PhraseCard } from "./schema.ts";

/** What the Learner and the seller say to each other at the drinks stall. */
export interface StallTalk {
  readonly lines: Readonly<Record<StallLineId, ConversationCard>>;
  /** What the tea can cost, from low to high. There is at least one. */
  readonly prices: readonly [StallPrice, ...StallPrice[]];
}

export interface StallPrice {
  readonly baht: number;
  /** How the seller says it. */
  readonly card: ConversationCard;
}

export type StallLineId = keyof typeof stallPhrases | keyof typeof stallReplies;

/** The phrases that hold a line of the talk. */
export const stallPhraseIds: readonly string[] = [
  ...new Set([
    ...Object.values(stallPhrases),
    ...[...Object.values(stallReplies), ...stallPrices].map(({ to }) => to),
  ]),
];

/**
 * Puts the talk together, or returns `undefined` while a line that it needs is missing. A placeholder counts
 * as missing, because only an internal build shows it.
 */
export function stallTalkFrom(source: readonly PhraseCard[]): StallTalk | undefined {
  const phrases = source.filter(isReal);
  const phrase = (id: string) => voiced(phrases.find((card) => card.id === id));
  const reply = ({ to, meaning }: SellerLine) => {
    const lines = phrases
      .find(({ id }) => id === to)
      ?.replyVariants.find((variant) => variant.meaning === meaning)?.lines;
    return lines && voiced({ id: `${to}: ${meaning}`, meaning, lines });
  };
  const toGo = phrase(stallPhrases.toGo);
  const askPrice = phrase(stallPhrases.askPrice);
  const askToPay = phrase(stallPhrases.askToPay);
  const thanks = phrase(stallPhrases.thanks);
  const wait = reply(stallReplies.wait);
  const [price, ...otherPrices] = stallPrices.flatMap(({ baht, ...line }) => {
    const card = reply(line);
    return card === undefined ? [] : [{ baht, card }];
  });
  const cardIsFine = reply(stallReplies.cardIsFine);
  const comeAgain = reply(stallReplies.comeAgain);
  if (
    toGo === undefined ||
    askPrice === undefined ||
    askToPay === undefined ||
    thanks === undefined ||
    wait === undefined ||
    price === undefined ||
    otherPrices.length < stallPrices.length - 1 ||
    cardIsFine === undefined ||
    comeAgain === undefined
  )
    return undefined;
  return {
    lines: { toGo, askPrice, askToPay, thanks, wait, cardIsFine, comeAgain },
    prices: [price, ...otherPrices],
  };
}

interface SellerLine {
  readonly to: string;
  readonly meaning: string;
}
