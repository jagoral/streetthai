import { dishTastes, type OrderChangeId } from "@streetthai/content";
import { isMoreMeat } from "./more-of-meat.ts";

/** What to know about a change of an order, which stands under its line. */
export function changeNote(slug: string, id: OrderChangeId): string | undefined {
  return dishTastes[slug]?.changeNotes?.[id] ?? (isMoreMeat(id) ? costsMore : undefined);
}

const costsMore = "It costs a little more.";
