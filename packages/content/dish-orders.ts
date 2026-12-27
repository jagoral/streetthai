/**
 * The short orders of the dishes. They have their own entry point, because only the page of a dish needs them, and
 * the start of the app would load them otherwise.
 */
export {
  dishMeats,
  dishOrders,
  type DishChoice,
  type DishMeat,
  type DishOrder,
  type DishOrders,
} from "./lib/data/dish-orders.ts";
