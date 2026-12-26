/**
 * Stands under what a dish is and over a list of dishes, where it has to be read before the first one. The
 * first sentence also speaks to somebody who says "I just don't eat shrimp", and would skip a line on allergies
 * alone. Without the second one, a dish that names shrimp makes the others look as if they had none.
 */
export const notEverything =
  "If you have a food allergy, or a food makes you ill, don't use this app to decide what is safe to eat. Sauces, pastes and stock can have shrimp, fish or peanuts that are not named.";

/** What the strokes under an order are, in the words of Home. */
export const whatTheLinesAre = "Each line shows how your voice moves.";

/** Why an order does not start like the name of its dish, for the dishes where Learners ask. */
export const whyTheNameDiffers: Readonly<Record<string, string>> = {
  "pad-kra-pao": "“Pad” means stir-fried. With this dish, people often leave it out.",
};
