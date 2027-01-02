import * as z from "zod/mini";

const usedLineSchema = z.tuple([z.string(), z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/))]);

export type UsedLine = Readonly<z.infer<typeof usedLineSchema>>;

/** Reads which lines were used here, and leaves out what it cannot read. */
export function parseLately(kept: string | null): readonly UsedLine[] {
  if (kept === null) return [];
  try {
    return z
      .array(z.unknown())
      .parse(JSON.parse(kept))
      .flatMap((one) => {
        const line = usedLineSchema.safeParse(one);
        return line.success ? [line.data] : [];
      });
  } catch {
    return [];
  }
}
