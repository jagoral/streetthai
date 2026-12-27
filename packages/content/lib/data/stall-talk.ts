/** The Topic whose page opens the talk at the drinks stall. */
export const stallTopic = "first-days";

/** The phrases that the Learner says at the stall, by what they do there, in the order of the talk. */
export const stallPhrases = {
  toGo: "takeaway",
  askPrice: "how-much",
  askToPay: "can-i-pay-by-card",
  thanks: "thank-you",
} as const;

/** The drinks that the Learner can order, by their dish, with what each can cost. Each has its picture and its line. */
export const stallDrinks = [
  {
    slug: "thai-iced-tea",
    name: "A Thai iced tea",
    meaning: "One Thai iced tea, please.",
    baht: [20, 30],
  },
  {
    slug: "mango-smoothie",
    name: "A mango smoothie",
    meaning: "One mango smoothie, please.",
    baht: [50, 60, 70],
  },
] as const;

/** The phrases that the Learner may say at the stall when they decide so. All of them are free. */
export const stallWishes = {
  lessSweet: "less-sweet",
  noBag: "no-bag",
  payCash: "pay-cash",
  noWorries: "no-worries",
  yes: "yes-please",
  no: "no-thank-you",
  right: "thats-right",
  notRight: "it-isnt",
} as const;

/** What the Learner may say to the seller while they make the drink, from the second talk on. All of it is free. */
export const stallChat = {
  isHot: "so-hot-today",
  learning: "learning-thai",
  onHoliday: "on-holiday",
  likeIt: "yes-i-like-it",
} as const;

/** The countries that stand to choose from when the app does not know where the Learner comes from. */
export const stallCountries = ["from-uk", "from-the-us", "from-poland"] as const;

/** The phrases that help the Learner when they did not understand the seller. */
export const stallHelp = {
  again: "sorry-what",
  slowly: "speak-slowly",
} as const;

/**
 * What the seller says back: a Reply Variant by its English, so that it stays the same line when the replies
 * change places.
 */
export const stallReplies = {
  onlyCash: { to: "can-i-pay-by-card", meaning: "I only take cash." },
  cardIsFine: { to: "can-i-pay-by-card", meaning: "Yes, you can." },
  comeAgain: { to: "thank-you", meaning: "Come again!" },
  thanksToo: { to: "thank-you", meaning: "Thank you!" },
  gotIt: { to: "less-sweet", meaning: "Sure, got it." },
  fine: { to: "no-bag", meaning: "Sure, okay." },
  sure: { to: "yes-please", meaning: "Sure." },
  allRight: { to: "no-thank-you", meaning: "OK!" },
  isLessSweet: { to: "same-again", meaning: "Less sweet, right?" },
  wantsBag: { to: "take-two", meaning: "Would you like a bag?" },
  wantsReceipt: { to: "no-bag", meaning: "Would you like a receipt?" },
  hotToo: { to: "so-hot-today", meaning: "It really is!" },
  youAreGood: { to: "learning-thai", meaning: "You're really good!" },
  whereFrom: { to: "on-holiday", meaning: "Where are you from?" },
  likesThailand: { to: "three-days", meaning: "Do you like Thailand?" },
  glad: { to: "yes-i-like-it", meaning: "I'm so glad!" },
  soldOut: { to: "have-sunscreen", meaning: "Sorry, we're out." },
  moreSlowly: { to: "speak-slowly", meaning: "I'll speak slower." },
} as const;

/**
 * What a drink can cost, in baht. The seller names one price in each talk, so the Learner has to listen. A price
 * without a recording is left out, and so is its place in the list of a drink.
 */
export const stallPrices = [
  { baht: 20, to: "how-much", meaning: "Twenty baht." },
  { baht: 30, to: "check-bill", meaning: "Thirty baht." },
  { baht: 50, to: "one-mat", meaning: "Fifty baht." },
  { baht: 60, to: "one-coconut", meaning: "Sixty baht." },
  { baht: 70, to: "sorry-what", meaning: "Seventy baht." },
] as const;

/**
 * The phrases that may stand beside the right one, for each line of the Learner. People say all of them at a
 * stall, and at that moment none of them does what the Learner wants. Some are as long as the right one, so
 * that its length does not give it away.
 */
export const stallOthers = {
  toGo: ["how-much", "can-i-pay-by-card", "thank-you", "less-sweet", "have-this-one"],
  askPrice: ["can-i-pay-by-card", "thank-you", "thank-you-so-much", "no-bag", "less-sweet"],
  askToPay: ["takeaway", "thank-you", "thank-you-so-much", "speak-slowly", "pay-cash"],
  thanks: ["takeaway", "how-much", "sorry", "no-bag"],
} as const satisfies Record<keyof typeof stallPhrases, readonly string[]>;
