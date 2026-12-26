import type { Dish, DishSentence, OrderChange, OrderChangeId, Voice } from "@streetthai/content";
import { useState } from "react";

export interface DishOrder {
  /** The change that the Learner asks for, or `undefined` for the usual plate. */
  readonly change: OrderChange | undefined;
  readonly choose: (id: OrderChangeId | undefined) => void;
  /** The order itself. */
  readonly order: DishSentence;
  /** What the change says, right after the order. */
  readonly after: DishSentence | undefined;
  /** The clips of both, in the order they are said. */
  readonly urls: readonly string[];
}

/** What a Learner says for a dish: the order, and one change after it. */
export function useDishOrder(dish: Dish, changes: readonly OrderChange[], voice: Voice): DishOrder {
  const [id, choose] = useState<OrderChangeId | undefined>(undefined);
  const change = changes.find((candidate) => candidate.id === id);
  const order = dish.sentences[voice];
  const after = change?.lines[voice];
  return {
    change,
    choose,
    order,
    after,
    urls: [order, after].flatMap((sentence) => sentence?.clip?.url ?? []),
  };
}
