import type { OrderChange, OrderChangeId } from "@streetthai/content";
import type { DishMeat } from "@streetthai/content/dish-orders";
import recorded from "../../../../../src/content/order-lines.json";
import unrecorded from "./sketch-lines.json";
import { dishTastes, orderChanges } from "@streetthai/content";

/** Sketch only: the wishes for a lighter meal of each dish, in the order of their buttons. */
const lighter: Readonly<Record<string, readonly OrderChangeId[]>> = {
  "pad-kra-pao": ["less-oil", "less-rice"],
  "khao-man-gai": ["chicken-breast", "less-rice"],
  "khao-pad": ["less-rice"],
  "khao-kha-moo": ["no-fat", "boiled-egg"],
  "pad-thai": ["more-shrimp", "fewer-noodles", "no-sugar"],
  "boat-noodles": ["boiled-egg"],
  "pad-see-ew": ["fewer-noodles"],
  "tom-yum-noodles": ["fewer-noodles"],
  "rad-na": ["fewer-noodles"],
  "som-tam": ["no-sugar"],
  "gai-yang": ["chicken-breast"],
  "kana-moo-krob": ["less-oil", "more-crispy-pork"],
};

const tips: Readonly<Record<string, string>> = {
  "som-tam":
    "Say it before they start to pound. At some stalls the sauce is mixed in advance and has sugar in it.",
  "pad-thai":
    "The sauce is usually mixed in advance and already has sugar in it, so the cook can only leave out extra sugar.",
};

export function changesOf(
  slug: string,
  meat: DishMeat | undefined,
  changes: readonly OrderChange[],
): readonly OrderChange[] {
  const more = slug === "pad-kra-pao" ? [moreOf(meat)] : [];
  return [
    ...changes,
    ...[...(lighter[slug] ?? []), ...more]
      .filter((id) => !changes.some((change) => change.id === id))
      .map(lineOf)
      .map((line) => (more.includes(line.id) ? { ...line, name: "More meat" } : line)),
  ];
}

export function moreOf(meat: DishMeat | undefined): OrderChangeId {
  return `more-${meat ?? "minced-pork"}` as OrderChangeId;
}

export function isMoreMeat(id: OrderChangeId): boolean {
  return id.startsWith("more-") && id !== "more-vegetables";
}

function lineOf(id: OrderChangeId): OrderChange {
  const line = [...recorded, ...unrecorded].find((one) => one.id === id);
  return { ...line, name: orderChanges[id] } as unknown as OrderChange;
}

export function hasLine(slug: string, id: OrderChangeId): boolean {
  return dishTastes[slug]?.changes.includes(id) === true || lighter[slug]?.includes(id) === true;
}

export function noteOf(slug: string, id: OrderChangeId | undefined): string | undefined {
  if (id === undefined) return undefined;
  if (isMoreMeat(id)) return "It costs a little more.";
  return id === "no-sugar" ? tips[slug] : undefined;
}
