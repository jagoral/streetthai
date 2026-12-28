import type { OrderChangeId } from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";

/** What an order changes on the plate. */
export interface OrderedPlate {
  readonly chosen: readonly OrderChangeId[];
  /** Missing until somebody chooses one. */
  readonly meat?: DishMeat | undefined;
}
