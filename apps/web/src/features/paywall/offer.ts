import type { ContentCatalog, PhraseAccess } from "@streetthai/content";
import { hasAnswers } from "../answer-drill/met-phrases.ts";

/**
 * The kinds of content that need the Thailand Pass or are free, by their access label. A test fails when the
 * catalog labels a kind that is missing here. Content without a label is not covered: it stays free.
 */
export const passKinds = {
  phrases: ({ phrases }) => phrases,
  wordSets: ({ wordSets }) => wordSets,
  buildUps: ({ topics }) =>
    topics.flatMap(({ scenes }) => scenes.flatMap(({ buildUps }) => buildUps)),
} as const satisfies Record<
  string,
  (catalog: ContentCatalog) => readonly { readonly access: PhraseAccess }[]
>;

export type KindCounts = Readonly<Record<keyof typeof passKinds, number>>;

/** What the Thailand Pass unlocks and what is free, counted from the content of this build. */
export interface OfferCounts {
  readonly pass: KindCounts;
  readonly passReplies: number;
  readonly free: KindCounts;
  readonly dishes: number;
  readonly hasPrices: boolean;
  readonly hasAnswers: boolean;
  readonly hasSoundIntro: boolean;
  readonly hasFirstConversation: boolean;
}

/** The only price StreetThai sells (ADR-0012). */
export const PASS_PRICE = "$19.99";

/** Statement descriptor shown on the Paywall and in the Refund Policy. */
export const STATEMENT_DESCRIPTOR = "PADDLE.NET* STREETTHAI";

/** Mandatory EU Art. 16(m) Commission model waiver copy. */
export const EU_ART_16M_CONSENT_LABEL =
  "I hereby consent to the immediate performance of the contract and acknowledge that I will lose my right of withdrawal once the download or streaming of the digital content has begun.";

export function countOffer(catalog: ContentCatalog): OfferCounts {
  const countOf = (label: PhraseAccess): KindCounts => {
    const count = (kind: keyof typeof passKinds) =>
      passKinds[kind](catalog).filter(({ access }) => access === label).length;
    return {
      phrases: count("phrases"),
      wordSets: count("wordSets"),
      buildUps: count("buildUps"),
    };
  };
  return {
    pass: countOf("pass"),
    passReplies: catalog.phrases
      .filter(({ access }) => access === "pass")
      .reduce((total, { replies }) => total + replies, 0),
    free: countOf("free"),
    dishes: catalog.dishes.length,
    hasPrices: catalog.priceCount > 0,
    hasAnswers: hasAnswers(catalog.phrases),
    hasSoundIntro: catalog.hasSoundIntro,
    hasFirstConversation: catalog.hasFirstConversation,
  };
}
