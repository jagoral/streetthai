import type {
  Dish,
  DishSentence,
  OrderChange,
  OrderChangeId,
  ShortOrder,
  ShortOrders,
  Voice,
} from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";
import { useState } from "react";
import { amountOf } from "./order-amount.ts";
import {
  isSamePlate,
  likedPlate,
  noLikes,
  ordersAfterLikes,
  type FoodLikes,
} from "./food-likes.ts";
import { changesOf, isMoreMeat } from "./lighter.ts";
import { orderParts } from "./order-parts.ts";
import { hasPlateWith } from "./living-plate.tsx";

/** What a Learner can say for a dish, as the content has it. */
export interface DishSpeech {
  readonly dish: Dish;
  /** What can be asked for after the order. */
  readonly changes?: readonly OrderChange[] | undefined;
  /** The shortest ways to order it. Without them the order is the full line of the dish. */
  readonly short?: ShortOrders | undefined;
}

export interface DishOrder {
  /** The name and the description of the dish, which fit every meat when there is a choice. */
  readonly name: string;
  readonly description: string;
  /** What to know about the order, and before the choice. */
  readonly advice: readonly string[];
  /** What the order means. */
  readonly says: string;
  /** The order itself. */
  readonly order: DishSentence;
  /** The rows of its Thai for the vendor, where the sense breaks. */
  readonly rows: readonly ThaiRow[];
  /** The full line of the dish, when the order is a shorter one. */
  readonly longer: LongerOrder | undefined;
  /** Whether the order asks for the usual meat, which the description and the full line name, so that neither stands beside another one where it could be taken for the order. */
  readonly isUsual: boolean;
  /** The short orders that differ in the meat, or none when there is nothing to choose. */
  readonly choices: readonly ShortOrder[];
  /** The one of `choices` that is ordered. */
  readonly choice: ShortOrder | undefined;
  readonly choose: (order: ShortOrder) => void;
  /** The meat that was chosen in place of the usual one. */
  readonly otherMeat: string | undefined;
  /** Everything that can be asked for with the chosen meat. */
  readonly changes: readonly OrderChange[];
  /** Every change that the Learner asks for, in the order they were chosen. None for the usual plate. */
  readonly chosen: readonly OrderChange[];
  /** Adds a change to the order, or takes it back. */
  readonly toggle: (id: OrderChangeId) => void;
  /** The order and what the changes say, one after the other. */
  readonly lines: readonly DishSentence[];
  /** What each of `lines` is, whoever says it. */
  readonly lineNames: readonly string[];
  /** The names of the lines that the dish opens with, because the Learner likes it that way. */
  readonly likedNames: readonly string[];
  /** Gives every order what the Learner likes now. What they changed by hand stays. */
  readonly follow: (next: FoodLikes) => void;
  /** What was chosen for a dish, also for one that is not open. */
  readonly plateOf: (slug: string) => OrderedPlate;
}

/** What an order changes on the plate. */
export interface OrderedPlate {
  readonly chosen: readonly OrderChangeId[];
  /** Missing until somebody chooses one. */
  readonly meat?: DishMeat | undefined;
}

export type ThaiRow = Pick<DishSentence, "thai" | "syllables">;

export interface LongerOrder {
  readonly line: DishSentence;
  readonly amount: string | undefined;
  /** The short order that asks for the same. */
  readonly usual: string;
}

/**
 * What a Learner says for a dish: the order, and every change after it. `kept` holds what was chosen for each dish
 * until the app is loaded again, so that a look at another dish or another page loses none of it. A dish that nobody
 * has touched has what the Learner likes.
 */
export function useDishOrder(
  { dish, changes: usual = noChanges, short }: DishSpeech,
  voice: Voice,
  kept?: Map<string, OrderedPlate>,
  likes: FoodLikes = noLikes,
): DishOrder {
  const { slug } = dish;
  const [asked, setAsked] = useState<ReadonlyMap<string, OrderedPlate>>(() => new Map(kept));
  const choices = choicesOf(slug, short);
  const liked = offeredOf(likedPlate(slug, likes), choices);
  const plateOf = (other: string) =>
    asked.get(other) ?? (other === slug ? liked : likedPlate(other, likes));
  const plate = plateOf(slug);
  const changes = changesOf(slug, plate.meat, usual);
  const put = (now: OrderedPlate) => {
    kept?.set(slug, now);
    setAsked((last) => new Map([...last, [slug, now]]));
  };
  const chosen = plate.chosen.flatMap((id) => changes.find((change) => change.id === id) ?? []);
  const full = dish.sentences[voice];
  const amount = amountOf(full);
  const ordered = choices.find(({ choice }) => choice?.meat === plate.meat) ?? short?.orders[0];
  const order = ordered?.lines[voice] ?? full;
  const about = choices.length === 0 ? undefined : short;
  const isUsual = ordered === undefined || ordered === short?.orders[0];
  return {
    name: about?.name ?? dish.name,
    description: about?.description ?? dish.description,
    advice: [short?.aboutLine, about?.advice].flatMap((sentence) => sentence ?? []),
    says: ordered?.meaning ?? [dish.name, amount].filter(Boolean).join(", "),
    order,
    rows: ordered === undefined ? rowsOf(full) : [order],
    longer: short && { line: full, amount, usual: short.orders[0].meaning },
    isUsual,
    otherMeat: isUsual ? undefined : ordered.choice?.name,
    choices,
    choice: choices.length === 0 ? undefined : ordered,
    choose: ({ choice }) =>
      put({
        chosen: plate.chosen.map((id) =>
          isMoreMeat(id) ? (`more-${choice?.meat ?? "minced-pork"}` as OrderChangeId) : id,
        ),
        meat: choice?.meat,
      }),
    changes,
    chosen,
    toggle(id) {
      const isIn = plate.chosen.includes(id);
      const others = plate.chosen.filter((other) => other !== id && other !== insteadOf.get(id));
      put({
        ...plate,
        chosen: isIn ? plate.chosen.filter((other) => other !== id) : [...others, id],
      });
    },
    lines: [order, ...chosen.map(({ lines }) => lines[voice])],
    lineNames: [ordered?.id ?? slug, ...chosen.map(({ id }) => id)],
    likedNames: [
      choices.find(({ choice }) => choice?.meat === liked.meat)?.id ?? short?.orders[0].id ?? slug,
      ...liked.chosen,
    ],
    follow(next) {
      const orders = new Map(ordersAfterLikes(asked, likes, next));
      if (!isSamePlate(plate, likedPlate(slug, next))) orders.set(slug, plate);
      if (kept !== undefined) keepOrders(kept, orders);
      setAsked(orders);
    },
    plateOf,
  };
}

/** Puts `orders` in the place of everything that is kept. */
export function keepOrders(
  kept: Map<string, OrderedPlate>,
  orders: ReadonlyMap<string, OrderedPlate>,
): void {
  kept.clear();
  for (const [slug, order] of orders) kept.set(slug, order);
}

/** The liked plate without a meat that has no line, because a plate must never show another meat than the order says. */
function offeredOf(plate: OrderedPlate, choices: readonly ShortOrder[]): OrderedPlate {
  const isOffered = choices.some(({ choice }) => choice?.meat === plate.meat);
  return isOffered ? plate : { chosen: plate.chosen };
}

/** The clips of `lines` in the order they are said. */
export function clipsOf(lines: readonly DishSentence[]): readonly string[] {
  return lines.flatMap(({ clip }) => clip?.url ?? []);
}

/** A choice stands there only when its plate is drawn, because a plate with the wrong meat is a lie. */
function choicesOf(slug: string, short: ShortOrders | undefined): readonly ShortOrder[] {
  const [usual, ...others] = short?.orders ?? [];
  if (usual?.choice === undefined) return [];
  const shown = others.filter(({ choice }) => choice && hasPlateWith(slug, choice.meat));
  return shown.length === 0 ? [] : [usual, ...shown];
}

/** The dish and how many as rows of their own, so that no row holds the end of the one and the start of the other. */
function rowsOf(order: DishSentence): readonly ThaiRow[] {
  const { firstRow, thaiRows } = orderParts(order);
  if (firstRow === undefined || thaiRows === undefined) return [order];
  return [
    { thai: thaiRows[0], syllables: order.syllables.slice(0, firstRow) },
    { thai: thaiRows[1], syllables: order.syllables.slice(firstRow) },
  ];
}

const noChanges: readonly OrderChange[] = [];

/** Changes that say two different things about the chili, so that one takes the place of the other. */
const insteadOf: ReadonlyMap<OrderChangeId, OrderChangeId> = new Map([
  ["less-spicy", "no-chili"],
  ["no-chili", "less-spicy"],
]);
