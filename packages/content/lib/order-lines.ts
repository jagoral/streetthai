import * as z from "zod/mini";
import { dishOrders, type DishOrder, type DishOrders } from "./data/dish-orders.ts";
import { dishTastes, orderChanges, type OrderChangeId } from "./data/dish-tastes.ts";
import {
  dishSentenceSchema,
  reviewStatuses,
  voices,
  type DishSentence,
  type StudioPack,
  type Voice,
} from "./schema.ts";

const spokenSentenceSchema = dishSentenceSchema.check(z.refine(({ clip }) => clip !== undefined));
const spokenLinesSchema = z.record(z.enum(voices), spokenSentenceSchema);

const orderLineSchema = z.strictObject({
  id: z.string().check(z.minLength(1)),
  packId: z.string().check(z.minLength(1)),
  status: z.enum(reviewStatuses),
  meaning: z.string().check(z.minLength(1)),
  lines: spokenLinesSchema,
});

/** The line of an Order Change or of a short order with its sound, and the pack that it comes from. */
export type OrderLine = z.infer<typeof orderLineSchema>;

/** What a Learner can say right after the order of a dish. */
export interface OrderChange {
  readonly id: OrderChangeId;
  /** Its short name, such as "Less spicy". */
  readonly name: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, DishSentence>>;
}

/** A short order that the app can say. */
export interface ShortOrder extends DishOrder {
  readonly lines: Readonly<Record<Voice, DishSentence>>;
}

/** The short orders of a dish that have their sound. */
export interface ShortOrders extends Omit<DishOrders, "orders"> {
  /** The usual one first. */
  readonly orders: readonly [ShortOrder, ...ShortOrder[]];
}

/** What a Learner can say for a dish. */
export interface DishLines {
  /** The changes in the order of the dish. */
  readonly changes: (slug: string) => readonly OrderChange[];
  /** Nothing until the usual order of the dish has its sound. An order without it is left out. */
  readonly shortOrders: (slug: string) => ShortOrders | undefined;
}

/** Finds what can be said for a dish among the stored lines that `isOpen` lets through. */
export function dishLinesOf(input: unknown, isOpen: (line: OrderLine) => boolean): DishLines {
  const open = new Map(
    z
      .array(orderLineSchema)
      .parse(input)
      .filter(isOpen)
      .map((line) => [line.id, line]),
  );
  const said = (order: DishOrder): readonly ShortOrder[] => {
    const line = open.get(order.id);
    return line === undefined ? [] : [{ ...order, lines: line.lines }];
  };
  return {
    changes: (slug) =>
      (dishTastes[slug]?.changes ?? []).flatMap((id) => {
        const line = open.get(id);
        if (line === undefined) return [];
        return [{ id, name: orderChanges[id], meaning: line.meaning, lines: line.lines }];
      }),
    shortOrders(slug) {
      const dish = dishOrders[slug];
      if (dish === undefined) return undefined;
      const [usual, ...others] = dish.orders;
      const [first] = said(usual);
      return first && { ...dish, orders: [first, ...others.flatMap(said)] };
    },
  };
}

/**
 * Takes the lines of the Order Changes and of the short orders out of `packs`, each only with a clip in both
 * voices. They have a file of their own, `src/content/order-lines.json`, so that a dish does not load a whole Topic for one line, and the
 * page of a free dish never brings the other cards of a paid one.
 */
export function orderLinesOf(packs: readonly StudioPack[]): readonly OrderLine[] {
  const cards = packs.flatMap(({ id: packId, phrases, words }) =>
    [...phrases, ...words].map((card) => ({ packId, card })),
  );
  const ids = [
    ...Object.keys(orderChanges),
    ...Object.values(dishOrders).flatMap(({ orders }) => orders.map(({ id }) => id)),
  ];
  return ids.flatMap((id) => {
    const found = cards.find(({ card }) => card.id === id);
    const lines = spokenLinesSchema.safeParse(found?.card.lines);
    if (found === undefined || !lines.success) return [];
    const { status, meaning } = found.card;
    return [{ id, packId: found.packId, status, meaning, lines: lines.data }];
  });
}
