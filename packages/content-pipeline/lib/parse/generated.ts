import { mostReplies, type Syllable } from "@streetthai/content";
import { tones } from "@streetthai/ui";
import { z } from "zod";
import type { ItemKind } from "./manifest.ts";

export interface GeneratedWord {
  readonly thai: string;
  readonly syllables: readonly Pick<Syllable, "soundSpelling" | "tone">[];
  /** Its Word Meaning, on the lines a Learner says. */
  readonly meaning?: string;
}

/**
 * One spoken line without its polite particle, which each voice adds. The model writes each word as
 * `thai=sound:tone-sound:tone=meaning` with the tone's first letter, `_` for a space in the meaning or
 * on its own where the Thai has one, and a closing `*` for the particle. The Thai is the words themselves, so it cannot drift from the
 * Sound Spelling.
 */
export interface GeneratedLine {
  readonly thai: string;
  readonly words: readonly GeneratedWord[];
  /** Whether the speaker ends the line with a polite particle. */
  readonly polite: boolean;
}

const lineSchema = z.string().transform((text, ctx): GeneratedLine => {
  const words: GeneratedWord[] = [];
  let thai = "";
  const tokens = text.trim().split(/\s+/);
  const polite = tokens.at(-1) === "*";
  for (const token of polite ? tokens.slice(0, -1) : tokens) {
    if (token === "_") {
      thai += " ";
      continue;
    }
    const word = parseWord(token);
    if (word === undefined) {
      ctx.addIssue({
        code: "custom",
        message: `"${token}" is not thai=sound:tone or thai=sound:tone=meaning.`,
      });
      return z.NEVER;
    }
    words.push(word);
    thai += word.thai;
  }
  return { thai, words, polite };
});

const replySchema = z.object({
  meaning: z.string().min(1),
  question: z.boolean(),
  line: lineSchema,
});

const wordSchema = z.object({
  meaning: z.string().min(1),
  line: lineSchema,
  female: lineSchema.optional(),
});

const lineOnlySchema = z.object({ line: lineSchema });

/**
 * What a writer answers for one item of each kind (ADR-0009). Code adds the particles and the second
 * voice.
 */
export const generatedSchemas = {
  phrase: z.object({
    meaning: z.string().min(1),
    tip: z.string().min(1),
    line: lineSchema,
    female: lineSchema.optional(),
    replies: z.array(replySchema).max(mostReplies).default([]),
  }),
  word: wordSchema,
  price: lineOnlySchema,
  dish: lineOnlySchema,
} as const satisfies Readonly<Record<ItemKind, z.ZodType>>;

export type ParseResult<Value> =
  | { readonly ok: true; readonly value: Value }
  | { readonly ok: false; readonly problems: readonly string[] };

export function parseGenerated<Value>(
  schema: z.core.$ZodType<Value>,
  text: string,
): ParseResult<Value> {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return { ok: false, problems: ["The output is not JSON."] };
  }
  return parseValue(schema, body);
}

/** `parseGenerated` for a value that code made, and no text. */
export function parseValue<Value>(
  schema: z.core.$ZodType<Value>,
  value: unknown,
): ParseResult<Value> {
  const result = z.safeParse(schema, value);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    problems: result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
  };
}

function parseWord(token: string): GeneratedWord | undefined {
  const [thai, spoken, meaning, ...rest] = token.split("=");
  if (thai === undefined || thai === "" || spoken === undefined || rest.length > 0)
    return undefined;
  if (meaning !== undefined && !/^[^_]+(?:_[^_]+)*$/u.test(meaning)) return undefined;
  const syllables: GeneratedWord["syllables"][number][] = [];
  for (const part of spoken.split("-")) {
    const [soundSpelling, letter, ...extra] = part.split(":");
    const tone = tones.find((candidate) => candidate[0] === letter);
    if (soundSpelling === undefined || tone === undefined || extra.length > 0) return undefined;
    syllables.push({ soundSpelling, tone });
  }
  return {
    thai,
    syllables,
    ...(meaning === undefined ? {} : { meaning: meaning.replaceAll("_", " ") }),
  };
}
