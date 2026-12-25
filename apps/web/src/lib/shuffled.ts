/** A number from 0 up to 1, as `Math.random` gives it. */
export type Random = () => number;

/** The same items in another order. A `random` that never changes leaves them as they are. */
export function shuffled<Item>(items: readonly Item[], random: Random): Item[] {
  return items
    .map((item) => ({ item, place: random() }))
    .toSorted((one, other) => one.place - other.place)
    .map(({ item }) => item);
}

/** The same items in another order that never opens with the item that opened before. */
export function reordered<Item>(items: readonly Item[], random: Random): Item[] {
  const next = shuffled(items, random);
  const [first, ...rest] = next;
  return first === undefined || first !== items[0] ? next : [...rest, first];
}
