import type { Dish, ShortOrder } from "@streetthai/content";

/** What the button says that opens the other ways to order a dish. It names what is in the order now. */
export function swapName({ choice }: ShortOrder): string {
  if (choice === undefined || choice.meat === "plain") return "Order it another way";
  return `Swap the ${shortNames[choice.meat] ?? choice.name.toLowerCase()}`;
}

/** A word is enough for what the order itself says in full. */
const shortNames: Readonly<Partial<Record<NonNullable<ShortOrder["choice"]>["meat"], string>>> = {
  shrimp: "shrimp",
};

/** What somebody says before they order a dish, and after it. Nobody asks for a drink or a sweet that is not spicy. */
export function beforeAndAfter({ kind }: Pick<Dish, "kind">): readonly string[] {
  if (kind === "drinks") return ["less-sweet", "how-much"];
  return kind === "sweets" ? ["how-much"] : ["not-spicy", "how-much"];
}

/** The line of the library that says an order, so that a talk can bring it. Without a short order it is the full one. */
export function lineOfOrder(slug: string, order: Pick<ShortOrder, "id"> | undefined): string {
  return order?.id ?? `dish-${slug}`;
}

/** An order as a sentence of its own. */
export function asSentence(says: string): string {
  return /[.!?]$/.test(says) ? says : `${says}.`;
}
