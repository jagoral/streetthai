import type { Dish, DishSentence, OrderChange, OrderChangeId, Voice } from "@streetthai/content";
import { useState } from "react";

export interface DishOrder {
  /** Every change that the Learner asks for, in the order they were chosen. None for the usual plate. */
  readonly chosen: readonly OrderChange[];
  /** What was chosen for a dish, also for one that is not open. */
  readonly askedOf: (slug: string) => readonly OrderChangeId[];
  /** Adds a change to the order, or takes it back. */
  readonly toggle: (id: OrderChangeId) => void;
  /** The order itself. */
  readonly order: DishSentence;
  /** What the changes say, one after the other, right after the order. */
  readonly after: readonly DishSentence[];
  /** The clips of all of them, in the order they are said. */
  readonly urls: readonly string[];
}

/**
 * What a Learner says for a dish: the order, and every change after it. Each dish keeps its own changes for as
 * long as the page is open, so that a look at another dish loses none of them.
 */
export function useDishOrder(dish: Dish, changes: readonly OrderChange[], voice: Voice): DishOrder {
  const { slug } = dish;
  const [asked, setAsked] = useState<ReadonlyMap<string, readonly OrderChangeId[]>>(new Map());
  const askedOf = (other: string) => asked.get(other) ?? [];
  const chosen = askedOf(slug).flatMap((id) => changes.find((change) => change.id === id) ?? []);
  const order = dish.sentences[voice];
  const after = chosen.map(({ lines }) => lines[voice]);
  return {
    chosen,
    askedOf,
    toggle: (id) =>
      setAsked((last) => {
        const before = last.get(slug) ?? [];
        const now = before.includes(id)
          ? before.filter((other) => other !== id)
          : [...before.filter((other) => insteadOf.get(id) !== other), id];
        return new Map([...last, [slug, now]]);
      }),
    order,
    after,
    urls: [order, ...after].flatMap(({ clip }) => clip?.url ?? []),
  };
}

/** Changes that say two different things about the chili, so that one takes the place of the other. */
const insteadOf: ReadonlyMap<OrderChangeId, OrderChangeId> = new Map([
  ["less-spicy", "no-chili"],
  ["no-chili", "less-spicy"],
]);
