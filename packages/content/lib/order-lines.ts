import * as z from "zod/mini";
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
  id: z.enum(keysOf(orderChanges)),
  packId: z.string().check(z.minLength(1)),
  status: z.enum(reviewStatuses),
  meaning: z.string().check(z.minLength(1)),
  lines: spokenLinesSchema,
});

/** The line of an Order Change with its sound, and the pack that it comes from. */
export type OrderLine = z.infer<typeof orderLineSchema>;

/** What a Learner can say right after the order of a dish. */
export interface OrderChange {
  readonly id: OrderChangeId;
  /** Its short name, such as "Less spicy". */
  readonly name: string;
  readonly meaning: string;
  readonly lines: Readonly<Record<Voice, DishSentence>>;
}

/** Finds the changes for a dish in its own order, among the stored lines that `isOpen` lets through. */
export function orderChangesOf(
  input: unknown,
  isOpen: (line: OrderLine) => boolean,
): (slug: string) => readonly OrderChange[] {
  const open = z.array(orderLineSchema).parse(input).filter(isOpen);
  const changes = new Map(
    open.map(({ id, meaning, lines }) => [id, { id, name: orderChanges[id], meaning, lines }]),
  );
  return (slug) => (dishTastes[slug]?.changes ?? []).flatMap((id) => changes.get(id) ?? []);
}

/**
 * Takes the lines of the Order Changes out of `packs`, each only with a clip in both voices. They have a file of
 * their own, `src/content/order-lines.json`, so that a dish does not load a whole Topic for one line, and the
 * page of a free dish never brings the other cards of a paid one.
 */
export function orderLinesOf(packs: readonly StudioPack[]): readonly OrderLine[] {
  const cards = packs.flatMap(({ id: packId, phrases, words }) =>
    [...phrases, ...words].map((card) => ({ packId, card })),
  );
  return keysOf(orderChanges).flatMap((id) => {
    const found = cards.find(({ card }) => card.id === id);
    const lines = spokenLinesSchema.safeParse(found?.card.lines);
    if (found === undefined || !lines.success) return [];
    const { status, meaning } = found.card;
    return [{ id, packId: found.packId, status, meaning, lines: lines.data }];
  });
}

function keysOf(changes: typeof orderChanges): readonly OrderChangeId[] {
  // SAFETY: `orderChanges` is a constant, so it has exactly the keys of its type.
  return Object.keys(changes) as OrderChangeId[];
}
