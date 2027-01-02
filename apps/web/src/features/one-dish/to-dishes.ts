import { where } from "../three-places/where.ts";
import { dishesName } from "./dishes-name.ts";

/** The way back from a dish that no page of the three places opened. */
export const toDishes = { name: dishesName, link: { to: where.dishes } } as const;
