/**
 * Stands under what a dish is and over a list of dishes, where it has to be read before the first one. The
 * first sentence also speaks to somebody who says "I just don't eat shrimp", and would skip a line on allergies
 * alone. Without the second one, a dish that names shrimp makes the others look as if they had none.
 */
export const notEverything =
  "If you have a food allergy, or a food makes you ill, don't use this app to decide what is safe to eat. Sauces, pastes and stock can have shrimp, fish or peanuts that are not named.";

/** Why an order does not start like the name of its dish, for the dishes where Learners ask. */
export const whyTheNameDiffers: Readonly<Record<string, string>> = {
  "pad-kra-pao": "“Pad” means stir-fried. With this dish, people often leave it out.",
};

/** What the full line of a dish asks for, where that is more than its short order says. */
export const longerNames: Readonly<Record<string, string>> = {
  "pad-kra-pao": "Pad kra pao with minced pork over rice",
};
