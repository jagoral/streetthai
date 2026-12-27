/** The Topic whose page opens the talk at the drinks stall. */
export const stallTopic = "first-days";

/** The phrases that the Learner says at the stall, by what they do there. */
export const stallPhrases = {
  toGo: "takeaway",
  askPrice: "how-much",
  askToPay: "can-i-pay-by-card",
  thanks: "thank-you",
} as const;

/**
 * What the seller says back: a Reply Variant by its English, so that it stays the same line when the replies
 * change places.
 */
export const stallReplies = {
  wait: { to: "takeaway", meaning: "Wait a moment, please." },
  onlyCash: { to: "can-i-pay-by-card", meaning: "I only take cash." },
  comeAgain: { to: "thank-you", meaning: "Come again!" },
} as const;

/** What an iced tea can cost, in baht. The seller names one price in each talk, so the Learner has to listen. */
export const stallPrices = [
  { baht: 20, to: "how-much", meaning: "Twenty baht." },
  { baht: 50, to: "one-mat", meaning: "Fifty baht." },
  { baht: 100, to: "sorry-what", meaning: "It's one hundred baht." },
] as const;
