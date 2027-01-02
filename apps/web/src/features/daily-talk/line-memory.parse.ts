import { lineSteps, type LineChecks } from "@streetthai/progress";
import * as z from "zod/mini";

/** Reads what the device kept of the lines, by their ids. One line that cannot be read is left out alone. */
export function parseLineChecks(kept: string | null): ReadonlyMap<string, LineChecks> {
  if (kept === null) return new Map();
  try {
    const lines = listSchema.parse(JSON.parse(kept));
    return new Map(
      lines.flatMap((line) => {
        const { data } = lineSchema.safeParse(line);
        return data === undefined ? [] : [data];
      }),
    );
  } catch {
    return new Map();
  }
}

const listSchema = z.array(z.unknown());
const day = z.iso.date();
const days = z.array(day);

const lineSchema = z.tuple([
  z.string(),
  z.object({
    before: z.array(z.object({ steps: z.literal(lineSteps), day })),
    unsaid: days,
    passed: days,
    unsure: days,
    failed: days,
  }),
]);
