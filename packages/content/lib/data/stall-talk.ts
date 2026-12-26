/** The Topic whose page opens the talk at the drinks stall. */
export const stallTopic = "first-days";

/** The phrases that the Learner says at the stall, by what they do there. */
export const stallPhrases = {
  toGo: "takeaway",
  askPrice: "how-much",
  askToScan: "pay-by-scan",
  thanks: "thank-you",
} as const;

/**
 * What the seller says back: a Reply Variant by its English, so that it stays the same line when the replies
 * change places. The price is a reply to another phrase, because fifty baht is a usual price for an iced tea.
 */
export const stallReplies = {
  wait: { to: "takeaway", meaning: "Wait a moment, please." },
  price: { to: "one-mat", meaning: "Fifty baht." },
  scanHere: { to: "pay-by-scan", meaning: "You can scan right here." },
  welcome: { to: "thank-you", meaning: "You're welcome." },
} as const;
