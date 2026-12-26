/**
 * What the app says to somebody whom a food can hurt, the same words wherever it speaks about food. It also
 * speaks to somebody who says "I just don't eat shrimp", and would skip a line on allergies alone.
 */
export const notForSafety =
  "If you have a food allergy, or a food makes you ill, don't use this app to decide what is safe to eat.";

/**
 * Stands under what a dish is and over a list of dishes, where it has to be read before the first one. Without
 * the last sentence, a dish that names shrimp makes the others look as if they had none.
 */
export const notEverything = `${notForSafety} Sauces, pastes and stock can have shrimp, fish or peanuts that are not named.`;
