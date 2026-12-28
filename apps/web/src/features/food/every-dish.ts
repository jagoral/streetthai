import { dishTastes, orderChanges, type Dish, type OrderChangeId } from "@streetthai/content";
import { insteadOf } from "./instead-of.ts";
import type { NamedChange, Said, Stays } from "./stays.ts";
import type { OrderedPlate } from "./use-dish-order.ts";

/**
 * What a Learner can ask for in every dish that has the line. None of them says that something is not in the food:
 * asked for everywhere, "no chili" or "no skin" would sound like a diet, or like an answer to an allergy.
 */
export const everywhereWishes = [
  "less-spicy",
  "less-oil",
  "more-vegetables",
  "less-rice",
  "fewer-noodles",
  "less-sweet",
] as const satisfies readonly OrderChangeId[];

/** The order of a dish on the device, and what of it came from the wishes for every dish. */
export interface KeptOrder extends OrderedPlate {
  /** Which of its wishes came because they are asked for in every dish. The others were chosen by hand. */
  readonly came?: readonly OrderChangeId[];
}

export function everywhereOrder(slug: string, everywhere: readonly OrderChangeId[]): KeptOrder {
  const chosen = everywhere.filter((id) => hasLine(slug, id));
  return { chosen, came: chosen };
}

export interface Wish {
  readonly slug: string;
  readonly id: OrderChangeId;
  /** Whether it was asked for in every dish before the press. */
  readonly isOn: boolean;
}

/** The changed order of a dish after a press on a wish for every dish. */
export function afterWish(order: KeptOrder, { slug, id, isOn }: Wish): KeptOrder {
  const came = order.came ?? [];
  if (isOn && came.includes(id))
    return {
      ...order,
      chosen: order.chosen.filter((one) => one !== id),
      came: came.filter((one) => one !== id),
    };
  const comes =
    !isOn && !order.chosen.includes(id) && hasLine(slug, id) && !clashes(id, order.chosen);
  return comes ? { ...order, chosen: [...order.chosen, id], came: [...came, id] } : order;
}

/** What the quiet line of a dish says about the wishes for every dish, when there is something to say. */
export function everyDishSays(
  { changes, chosen }: Said,
  everywhere: readonly OrderChangeId[],
  dish: Pick<Dish, "slug" | "kind">,
): Stays | undefined {
  const [missing, ...more] = withoutSentence(dish, everywhere);
  if (missing !== undefined)
    return {
      says:
        more.length > 0
          ? `Not in this order: ${[missing, ...more].map((id) => orderChanges[id].toLowerCase()).join(", ")}.`
          : `${orderChanges[missing]} is not in this order.`,
      isMissing: true,
    };
  const isChosen = (id: OrderChangeId) => chosen.some((one) => one.id === id);
  const [off, ...alsoOff] = changes.filter(({ id }) => everywhere.includes(id) && !isChosen(id));
  if (off === undefined) return undefined;
  const says =
    alsoOff.length > 0
      ? `${alsoOff.length + 1} of your wishes are off for this dish only.`
      : `${off.name}: off for this dish only.`;
  return { says, isMissing: false };
}

/** The quiet line of a dish whose order nobody changed, so that all its wishes came from Food. */
export function cameFromFood([first, ...others]: readonly NamedChange[]): string | undefined {
  if (first === undefined) return undefined;
  return others.length > 0
    ? "These are your wishes for every dish."
    : `${first.name}: your wish for every dish.`;
}

/**
 * What somebody asks for in every dish and has no sentence for in this one. Only what they could expect there counts:
 * less oil and less chili in a meal, less rice with rice, less sweet where it is sweet.
 */
function withoutSentence(
  { slug, kind }: Pick<Dish, "slug" | "kind">,
  everywhere: readonly OrderChangeId[],
): readonly OrderChangeId[] {
  const taste = dishTastes[slug];
  if (taste === undefined) return [];
  const isMeal = meals.has(kind);
  const isExpected: Partial<Record<OrderChangeId, boolean>> = {
    "less-spicy": isMeal || taste.heat !== "not-spicy",
    "less-oil": isMeal || taste.words.some((word) => word.includes("fried")),
    "more-vegetables": kind === "noodles",
    "fewer-noodles": kind === "noodles",
    "less-rice": kind === "rice",
    "less-sweet": taste.words.some((word) => word.includes("sweet")),
  };
  return everywhere.filter((id) => isExpected[id] === true && !hasLine(slug, id));
}

const meals: ReadonlySet<Dish["kind"]> = new Set(["rice", "noodles", "curries-soups"]);

function hasLine(slug: string, id: OrderChangeId): boolean {
  return dishTastes[slug]?.changes.includes(id) === true;
}

/** Whether `id` says something else about the chili than an order does. */
function clashes(id: OrderChangeId, chosen: readonly OrderChangeId[]): boolean {
  const other = insteadOf.get(id);
  return other !== undefined && chosen.includes(other);
}
