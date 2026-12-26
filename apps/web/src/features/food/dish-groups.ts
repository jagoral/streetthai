import { dishKinds, type Dish, type DishKind } from "@streetthai/content";

/** The dishes of one kind, as the menu shows them. */
export interface DishGroup {
  readonly kind: DishKind;
  readonly title: string;
  /** The dish that stands large on the tablecloth. */
  readonly star: Dish;
  readonly others: readonly Dish[];
}

/** The heading of each kind of dish. */
export const kindTitles = {
  rice: "Rice dishes",
  noodles: "Noodles",
  "curries-soups": "Curries and soups",
  "grilled-salads": "Salads, grilled and fried dishes",
  "vegetables-sides": "Vegetables and sides",
  sweets: "Sweets",
  drinks: "Drinks",
} as const satisfies Record<DishKind, string>;

/** The kinds that have dishes, in the order of the menu. The star of a kind stands before the others. */
export function dishGroups(dishes: readonly Dish[]): readonly DishGroup[] {
  return dishKinds.flatMap((kind) => {
    const ofKind = dishes.filter((dish) => dish.kind === kind);
    const star = ofKind.find(({ slug }) => slug === chosenStars.get(kind)) ?? ofKind[0];
    if (star === undefined) return [];
    const others = ofKind.filter((dish) => dish !== star);
    return [{ kind, title: kindTitles[kind], star, others }];
  });
}

/** The dishes in the order in which the menu shows them. */
export function inMenuOrder(dishes: readonly Dish[]): readonly Dish[] {
  return dishGroups(dishes).flatMap(({ star, others }) => [star, ...others]);
}

/** Where the first dish of a kind is not its star: pad kra pao usually comes without the egg of its picture. */
const chosenStars: ReadonlyMap<DishKind, string> = new Map([["rice", "khao-mok-gai"]]);
