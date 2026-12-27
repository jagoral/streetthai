import {
  stallHelp,
  stallOthers,
  stallPhrases,
  stallPrices,
  stallReplies,
} from "./data/stall-talk.ts";
import { isReal, voiced, type ConversationCard } from "./first-conversation.ts";
import type { PhraseCard } from "./schema.ts";

/** What the Learner and the seller say to each other at the drinks stall. */
export interface StallTalk {
  readonly lines: Readonly<Record<StallLineId, ConversationCard>>;
  /** What a drink can cost, from low to high. There is at least one. */
  readonly prices: readonly [StallPrice, ...StallPrice[]];
  /** The phrases that may stand beside each line of the Learner as a wrong choice. */
  readonly others: Readonly<Record<StallOwnLine, readonly ConversationCard[]>>;
}

export interface StallPrice {
  readonly baht: number;
  /** How the seller says it. */
  readonly card: ConversationCard;
}

/** A line that the Learner says in every talk. */
export type StallOwnLine = keyof typeof stallPhrases;

export type StallLineId = StallOwnLine | keyof typeof stallHelp | keyof typeof stallReplies;

/** The phrases that hold a line of the talk. */
export const stallPhraseIds: readonly string[] = [
  ...new Set([
    ...Object.values(stallPhrases),
    ...Object.values(stallHelp),
    ...[...Object.values(stallReplies), ...stallPrices].map(({ to }) => to),
  ]),
];

/**
 * Puts the talk together, or returns `undefined` while a line that it needs is missing. A placeholder counts
 * as missing, because only an internal build shows it. A wrong choice that is missing leaves the talk whole.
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
  const others = (ids: readonly string[]) => ids.flatMap((id) => phrase(id) ?? []);
  const lines = {
    toGo: phrase(stallPhrases.toGo),
    askPrice: phrase(stallPhrases.askPrice),
    askToPay: phrase(stallPhrases.askToPay),
    thanks: phrase(stallPhrases.thanks),
    again: phrase(stallHelp.again),
    slowly: phrase(stallHelp.slowly),
    wait: reply(stallReplies.wait),
    onlyCash: reply(stallReplies.onlyCash),
    cardIsFine: reply(stallReplies.cardIsFine),
    comeAgain: reply(stallReplies.comeAgain),
    thanksToo: reply(stallReplies.thanksToo),
    moreSlowly: reply(stallReplies.moreSlowly),
  };
  const [price, ...otherPrices] = stallPrices.flatMap(({ baht, ...line }) => {
    const card = reply(line);
    return card === undefined ? [] : [{ baht, card }];
  });
  if (!isWhole(lines) || price === undefined || otherPrices.length < stallPrices.length - 1)
    return undefined;
  return {
    lines,
    prices: [price, ...otherPrices],
    others: {
      toGo: others(stallOthers.toGo),
      askPrice: others(stallOthers.askPrice),
      askToPay: others(stallOthers.askToPay),
      thanks: others(stallOthers.thanks),
    },
  };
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
