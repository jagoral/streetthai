import type { ContentCatalog } from "@streetthai/content";

/** What the Thailand Pass unlocks and what is free, counted from the loaded content. */
export interface OfferCounts {
  readonly passPhrases: number;
  readonly passReplies: number;
  readonly freePhrases: number;
  readonly dishes: number;
}

/** The only price StreetThai sells (ADR-0012). */
export const PASS_PRICE = "$19.99";

/** Statement descriptor shown on the Paywall and in the Refund Policy. */
export const STATEMENT_DESCRIPTOR = "PADDLE.NET* STREETTHAI";

/** Mandatory EU Art. 16(m) Commission model waiver copy. */
export const EU_ART_16M_CONSENT_LABEL =
  "I hereby consent to the immediate performance of the contract and acknowledge that I will lose my right of withdrawal once the download or streaming of the digital content has begun.";

export async function countOffer(content: ContentCatalog): Promise<OfferCounts> {
  const [phrases, dishes] = await Promise.all([content.listPhrases(), content.listDishes()]);
  const pass = phrases.filter(({ access }) => access === "pass");
  return {
    passPhrases: pass.length,
    passReplies: pass.flatMap(({ replyVariants }) => replyVariants).length,
    freePhrases: phrases.length - pass.length,
    dishes: dishes.length,
  };
}
