/** The examples have to find dishes, because a reader takes them as the way to search. */
const byName = "by name, such as Pad Thai, or by words such as soup and noodles";

/**
 * It stands first for a food, a diet and a refusal, also over a dish that was found. It never names the food,
 * because "which dishes have shrimp", read fast, can turn into "no dishes have shrimp".
 */
export const whatIsInDishes = `This search cannot tell you what is in a dish. It finds dishes ${byName}.`;

/**
 * It stands wherever a search finds no dish, whatever else it finds: "pla" is fish and finds "plane". Without
 * it, a Learner who avoids a food could think that no dish has it. Only a search that is plainly about
 * something else, such as "friend", goes without it.
 */
export const howDishesAreFound = `Dishes are found ${byName}, not by what is in them.`;
