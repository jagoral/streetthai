import type { Dish, DishSentence, OrderChange, OrderChangeId, Voice } from "@streetthai/content";
import { useState } from "react";

export interface DishOrder {
  /** Every change that the Learner asks for, in the order they were chosen. None for the usual plate. */
  readonly chosen: readonly OrderChange[];
  /** Adds a change to the order, or takes it back. */
  readonly toggle: (id: OrderChangeId) => void;
  /** The order itself. */
  readonly order: DishSentence;
  /** What the changes say, one after the other, right after the order. */
  readonly after: readonly DishSentence[];
  /** The clips of all of them, in the order they are said. */
  readonly urls: readonly string[];
}

/** What a Learner says for a dish: the order, and every change after it. Another dish starts without changes. */
export function useDishOrder(dish: Dish, changes: readonly OrderChange[], voice: Voice): DishOrder {
  const { slug } = dish;
  const [last, setLast] = useState<Asked>({ slug, ids: [] });
  const ids = idsFor(slug, last);
  const chosen = ids.flatMap((id) => changes.find((candidate) => candidate.id === id) ?? []);
  const order = dish.sentences[voice];
  const after = chosen.map(({ lines }) => lines[voice]);
  return {
    chosen,
    toggle: (id) =>
      setLast((asked) => {
        const before = idsFor(slug, asked);
        return {
          slug,
          ids: before.includes(id)
            ? before.filter((other) => other !== id)
            : [...before.filter((other) => insteadOf.get(id) !== other), id],
        };
      }),
    order,
    after,
    urls: [order, ...after].flatMap(({ clip }) => clip?.url ?? []),
  };
}

interface Asked {
  readonly slug: string;
  readonly ids: readonly OrderChangeId[];
}

function idsFor(slug: string, asked: Asked): readonly OrderChangeId[] {
  return asked.slug === slug ? asked.ids : [];
}

/** Changes that say two different things about the chili, so that one takes the place of the other. */
const insteadOf: ReadonlyMap<OrderChangeId, OrderChangeId> = new Map([
  ["less-spicy", "no-chili"],
  ["no-chili", "less-spicy"],
]);
