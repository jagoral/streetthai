import * as z from "zod/mini";

/** Reads the marks of the talks that the device kept. What is none is left out. */
export function parseTalkMarks(kept: string | null): readonly string[] {
  if (kept === null) return [];
  try {
    return z
      .array(z.unknown())
      .parse(JSON.parse(kept))
      .flatMap((mark) => markSchema.safeParse(mark).data ?? []);
  } catch {
    return [];
  }
}

export function isTalkMark(id: string): boolean {
  return pattern.test(id);
}

const pattern = /^(?:evening:[1-9]\d*|talk:.+)$/;
const markSchema = z.string().check(z.regex(pattern));
