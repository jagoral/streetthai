import type { OrderChangeId } from "@streetthai/content";

/** Wishes that say two different things about the chili, so that one takes the place of the other. */
export const insteadOf: ReadonlyMap<OrderChangeId, OrderChangeId> = new Map([
  ["less-spicy", "no-chili"],
  ["no-chili", "less-spicy"],
]);
