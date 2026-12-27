import { moreOfMeat, type OrderChange, type OrderChangeId } from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";

/**
 * What can be asked for with the meat that is ordered. A dish with a choice of meat has a "more" for each one, of which
 * only the one that fits stands there. Its button keeps one name, so that no button moves when the meat changes.
 */
export function changesWith(
  changes: readonly OrderChange[],
  meat: DishMeat | undefined,
): readonly OrderChange[] {
  const mores = changes.filter(({ id }) => isMoreMeat(id));
  if (mores.length < 2) return changes;
  const fitting = mores.find(({ id }) => id === moreOf(meat)) ?? mores[0];
  return changes.flatMap((change) => {
    if (!isMoreMeat(change.id)) return change;
    return change === fitting ? { ...change, name: "More meat" } : [];
  });
}

/** The same wishes for another meat: who asked for more minced pork then asks for more chicken. */
export function moreInstead(
  chosen: readonly OrderChangeId[],
  meat: DishMeat | undefined,
): readonly OrderChangeId[] {
  return chosen.flatMap((id) => (isMoreMeat(id) ? (moreOf(meat) ?? []) : id));
}

/** Whether a change asks for more of the meat, which usually costs a little more. */
export function isMoreMeat(id: OrderChangeId): boolean {
  return Object.values(moreOfMeat).some((more) => more === id);
}

function moreOf(meat: DishMeat | undefined): OrderChangeId | undefined {
  return Object.entries(moreOfMeat).find(([one]) => one === meat)?.[1];
}
