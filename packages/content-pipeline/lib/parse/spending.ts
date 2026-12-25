import { z } from "zod";

const count = z.number().min(0);

const spendingSchema = z.record(
  z.string().min(1),
  z.strictObject({
    /** The characters that were spoken, delivery tags included. */
    characters: count,
    credits: count,
  }),
);

/** What each recording run cost, by the Topic and the moment it started. */
export type Spending = Readonly<z.infer<typeof spendingSchema>>;

export function parseSpending(file: string): Spending {
  return spendingSchema.parse(JSON.parse(file));
}
