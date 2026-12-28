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
import { afterOrder, plateIn, useFoodMemory, type FoodMemoryStore } from "./food-memory.ts";
import { changesWith, moreInstead } from "./more-of-meat.ts";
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
  /** Whether the order is shorter than the full line of the dish, so that it stands in one row. */
  readonly hasShortOrder: boolean;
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
  /** The names of the lines that the dish opened with, and not those that a press brought in since. */
  readonly opensWith: readonly string[];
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

/**
 * What a Learner says for a dish: the order, and every change after it. `store` keeps the order of each dish.
 */
export function useDishOrder(
  { dish, changes: usual = noChanges, short }: DishSpeech,
  voice: Voice,
  store: FoodMemoryStore,
): DishOrder {
  const { slug } = dish;
  const memory = useFoodMemory(store);
  const choices = choicesOf(slug, short);
  const plateOf = (other: string) => {
    const plate = plateIn(memory, other);
    return other === slug ? offeredOf(plate, choices) : plate;
  };
  const plate = plateOf(slug);
  const changes = changesWith(
    usual,
    choices.length === 0 ? undefined : (plate.meat ?? choices[0]?.choice?.meat),
  );
  const [brought, setBrought] = useState<Brought>({ slug, names: [] });
  const isNew = (name: string) => brought.slug === slug && brought.names.includes(name);
  const [replaced, setReplaced] = useState<Replaced>();
  const put = (now: OrderedPlate, name: string | undefined) => {
    store.set(afterOrder(store.get(), slug, now));
    if (name === undefined) return;
    setBrought((last) => ({ slug, names: [...(last.slug === slug ? last.names : []), name] }));
  };
  const chosen = plate.chosen.flatMap((id) => changes.find((change) => change.id === id) ?? []);
  const full = dish.sentences[voice];
  const amount = amountOf(full);
  const ordered = choices.find(({ choice }) => choice?.meat === plate.meat) ?? short?.orders[0];
  const order = ordered?.lines[voice] ?? full;
  const about = choices.length === 0 ? undefined : short;
  const isUsual = ordered === undefined || ordered === short?.orders[0];
  const lineNames = [ordered?.id ?? slug, ...chosen.map(({ id }) => id)];
  return {
    name: about?.name ?? dish.name,
    description: about?.description ?? dish.description,
    advice: [short?.aboutLine, about?.advice].flatMap((sentence) => sentence ?? []),
    says: ordered?.meaning ?? [dish.name, amount].filter(Boolean).join(", "),
    order,
    rows: ordered === undefined ? rowsOf(full) : [order],
    hasShortOrder: short !== undefined,
    isUsual,
    otherMeat: isUsual ? undefined : ordered.choice?.name,
    choices,
    choice: choices.length === 0 ? undefined : ordered,
    choose({ choice, id }) {
      const meat = choice === choices[0]?.choice ? undefined : choice?.meat;
      put({ chosen: moreInstead(plate.chosen, choice?.meat), meat }, id);
    },
    changes,
    chosen,
    toggle(id) {
      const isIn = plate.chosen.includes(id);
      const other = insteadOf.get(id);
      const others = plate.chosen.filter((one) => one !== id && one !== other);
      const tried = replaced?.slug === slug && replaced.by === id ? replaced : undefined;
      const comesBack =
        isIn &&
        other !== undefined &&
        tried?.wasThere === true &&
        usual.some((change) => change.id === other);
      const back = comesBack ? [other] : [];
      if (other !== undefined)
        setReplaced(isIn ? undefined : { slug, by: id, wasThere: plate.chosen.includes(other) });
      const asked = isIn ? [...others, ...back] : [...others, id];
      put({ ...plate, chosen: asked }, isIn ? undefined : id);
    },
    lines: [order, ...chosen.map(({ lines }) => lines[voice])],
    lineNames,
    opensWith: lineNames.filter((name) => !isNew(name)),
    plateOf,
  };
}

/** Wishes that say two different things about the chili, so that one takes the place of the other. */
const insteadOf: ReadonlyMap<OrderChangeId, OrderChangeId> = new Map([
  ["less-spicy", "no-chili"],
  ["no-chili", "less-spicy"],
]);

/** The wish on the dish `slug` that was tried last in place of the one that says something else about the chili. */
interface Replaced {
  readonly slug: string;
  readonly by: OrderChangeId;
  /** Whether the other one was in the order. Where the Learner had taken it out, it stays out. */
  readonly wasThere: boolean;
}

/** What was brought into the order of the dish `slug` since it opened. */
interface Brought {
  readonly slug: string;
  readonly names: readonly string[];
}

/** The plate without a meat that has no line, because a plate must never show another meat than the order says. */
function offeredOf(plate: OrderedPlate, choices: readonly ShortOrder[]): OrderedPlate {
  const isOffered = choices.some(({ choice }) => choice?.meat === plate.meat);
  return isOffered ? plate : { chosen: plate.chosen };
}

/** The clips of `lines` in the order they are said. */
export function clipsOf(lines: readonly DishSentence[]): readonly string[] {
  return lines.flatMap(({ clip }) => clip?.url ?? []);
}

/** Whether every sentence of the order has a voice, so that somebody can learn to say it. */
export function canLearn({ lines }: Pick<DishOrder, "lines">): boolean {
  return lines.every(({ clip }) => clip !== undefined);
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
