import * as z from "zod/mini";
import { currentLineId } from "../daily-talk/line-ids.ts";
import type { LocalDay } from "../old-lines/met-days.ts";
import type { KeptEntry } from "./diary-entry.ts";

/** Reads one entry, or `undefined` when it is none. Its lines get the ids that they have today. */
export function parseEntry(kept: unknown): KeptEntry | undefined {
  const { data } = entrySchema.safeParse(kept);
  if (data === undefined || data.kind === "talk") return data;
  if (data.kind === "real") return { ...data, line: currentLineId(data.line) };
  const { line, more } = data;
  return {
    ...data,
    ...(line !== undefined && { line: currentLineId(line) }),
    ...(more !== undefined && { more: { ...more, line: currentLineId(more.line) } }),
  };
}

export function parseEntryText(text: string): KeptEntry | undefined {
  return parseEntry(jsonIn(text));
}

/** What `makeCopy` writes into its file. An entry that cannot be read is left out alone. */
export interface CopyData extends LastCopy {
  readonly entries: readonly KeptEntry[];
}

export function parseCopyData(text: string): CopyData | undefined {
  const { data } = copySchema.safeParse(jsonIn(text));
  return data && { ...data, entries: data.entries.flatMap((entry) => parseEntry(entry) ?? []) };
}

/** The day and the moment in which a copy was made. */
export interface LastCopy {
  readonly day: LocalDay;
  readonly at: number;
}

export function parseLastCopy(kept: string | undefined): LastCopy | undefined {
  return lastCopySchema.safeParse(jsonIn(kept ?? "")).data;
}

/** The old day that stood on top of *My Days* last, and the day on which it did. */
export interface LastTop {
  readonly day: LocalDay;
  readonly on: LocalDay;
}

export function parseLastTop(kept: string | undefined): LastTop | undefined {
  return lastTopSchema.safeParse(jsonIn(kept ?? "")).data;
}

/** How many days were opened, up to three, and when the last one was. */
export interface OpenedDays {
  readonly times: number;
  readonly last: LocalDay;
}

export function parseOpenedDays(kept: string | null): OpenedDays | undefined {
  return openedDaysSchema.safeParse(jsonIn(kept ?? "")).data;
}

function jsonIn(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

const words = z.string();
const moment = z.int().check(z.gte(0));
const lastCopySchema = z.object({ day: z.iso.date(), at: moment });
const lastTopSchema = z.object({ day: z.iso.date(), on: z.iso.date() });
const openedDaysSchema = z.object({ times: moment, last: z.iso.date() });
const copySchema = z.object({
  version: z.literal(1),
  day: z.iso.date(),
  at: moment,
  entries: z.array(z.unknown()),
});
const always = {
  day: z.iso.date(),
  evening: z.exactOptional(z.int().check(z.gte(1))),
  to: words,
  toldAt: moment,
};
const entrySchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("day"),
    ...always,
    picture: words,
    word: words,
    english: words,
    line: z.exactOptional(words),
    ownWord: z.exactOptional(words),
    question: z.exactOptional(words),
    more: z.exactOptional(z.object({ line: words, english: words })),
  }),
  z.object({
    kind: z.literal("real"),
    ...always,
    who: words,
    english: words,
    line: words,
    caught: z.enum(["line", "word"]),
  }),
  z.object({
    kind: z.literal("talk"),
    ...always,
    talk: words,
    name: words,
    picture: words,
    isFromMemory: z.exactOptional(z.literal(true)),
  }),
]);
