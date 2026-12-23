import type { Syllable } from "@streetthai/content";
import { tones } from "@streetthai/ui";
import { z } from "zod";

export interface GeneratedWord {
  readonly thai: string;
  readonly syllables: readonly Pick<Syllable, "soundSpelling" | "tone">[];
}

/** One spoken line. Its Thai is the words themselves, so script and Sound Spelling cannot drift. */
export interface GeneratedLine {
  readonly thai: string;
  readonly words: readonly GeneratedWord[];
}

/**
 * A line as the model writes it: each word as `thai=sound:tone-sound:tone`, with the tone's first
 * letter, words separated by spaces, and `_` where the Thai itself has a space.
 */
const lineSchema = z.string().transform((text, ctx): GeneratedLine => {
  const words: GeneratedWord[] = [];
  let thai = "";
  for (const token of text.trim().split(/\s+/)) {
    if (token === "_") {
      thai += " ";
      continue;
    }
    const word = parseWord(token);
    if (word === undefined) {
      ctx.addIssue({ code: "custom", message: `"${token}" is not thai=sound:tone.` });
      return z.NEVER;
    }
    words.push(word);
    thai += word.thai;
  }
  return { thai, words };
});

const replyVariantSchema = z.object({
  meaning: z.string().min(1),
  sentence: z.enum(["statement", "question"]),
  male: lineSchema,
  female: lineSchema,
});

const bothVoicesSchema = z.object({ male: lineSchema, female: lineSchema });

/** What the model returns for one item of each kind (ADR-0009). */
export const generatedSchemas = {
  phrase: bothVoicesSchema.extend({
    meaning: z.string().min(1),
    tip: z.string().min(1),
    replyVariants: z.array(replyVariantSchema).length(2),
  }),
  price: bothVoicesSchema,
  dish: bothVoicesSchema,
} as const;

export type ItemKind = keyof typeof generatedSchemas;

function parseWord(token: string): GeneratedWord | undefined {
  const [thai, spoken, ...rest] = token.split("=");
  if (thai === undefined || thai === "" || spoken === undefined || rest.length > 0)
    return undefined;
  const syllables: GeneratedWord["syllables"][number][] = [];
  for (const part of spoken.split("-")) {
    const [soundSpelling, letter, ...extra] = part.split(":");
    const tone = tones.find((candidate) => candidate[0] === letter);
    if (soundSpelling === undefined || tone === undefined || extra.length > 0) return undefined;
    syllables.push({ soundSpelling, tone });
  }
  return { thai, syllables };
}

export type ParseResult<Value> =
  | { readonly ok: true; readonly value: Value }
  | { readonly ok: false; readonly problems: readonly string[] };

/** Splits the answer to a batch into one raw text per item; an item the model skipped is empty. */
export function splitBatch(text: string, size: number): readonly string[] {
  const result = parseGenerated(z.object({ items: z.array(z.unknown()) }), text);
  const items = result.ok ? result.value.items : [];
  return Array.from({ length: size }, (_, index) =>
    items[index] === undefined || items.length !== size ? "" : JSON.stringify(items[index]),
  );
}

export function parseGenerated<Value>(schema: z.ZodType<Value>, text: string): ParseResult<Value> {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, problems: ["The output is not JSON."] };
  }
  const result = schema.safeParse(body);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    problems: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
  };
}
