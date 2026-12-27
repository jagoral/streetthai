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

/** What a Learner can say after one Topic of the Pass, such as "Ask the way and rent a scooter". */
export interface PassAbility {
  readonly topicId: string;
  readonly text: string;
}

export type KindCounts = Readonly<Record<keyof typeof passKinds, number>>;

/** What the Thailand Pass unlocks and what is free, counted from the content of this build. */
export interface OfferCounts {
  readonly pass: KindCounts;
  /** How many phrases of the Pass come with a reply. Many replies return after other phrases, so they are not counted. */
  readonly passAnswered: number;
  /** How many Scenes the Topics of the Pass have. */
  readonly passScenes: number;
  /** One for every Topic of the Pass whose text says it. */
  readonly passAbilities: readonly PassAbility[];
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
  const passTopics = catalog.topics.filter(({ access }) => access === "pass");
  return {
    pass: countOf("pass"),
    passAnswered: catalog.phrases.filter(({ access, replies }) => access === "pass" && replies > 0)
      .length,
    passScenes: passTopics.reduce((sum, { scenes }) => sum + scenes.length, 0),
    passAbilities: passTopics.flatMap(({ id, canSay }) => {
      const text = canSay === undefined ? undefined : abilityIn(canSay);
      return text === undefined ? [] : [{ topicId: id, text }];
    }),
    free: countOf("free"),
    dishes: catalog.dishCount,
    hasPrices: catalog.priceCount > 0,
    hasAnswers: hasAnswers(catalog.phrases),
    hasSoundIntro: catalog.hasSoundIntro,
    hasFirstConversation: catalog.hasFirstConversation,
  };
}

/** The part of "You can ask the way, in Thai." that names the ability, as the start of a line. */
function abilityIn(canSay: string): string | undefined {
  const words = /^You can (.+), in Thai\.$/.exec(canSay)?.[1];
  return words === undefined ? undefined : words.charAt(0).toUpperCase() + words.slice(1);
}
