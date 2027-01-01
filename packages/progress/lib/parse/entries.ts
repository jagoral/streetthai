import * as z from "zod/mini";
import { lineSteps, maxKeptChecks } from "../line-checks.ts";

const id = z.string().check(z.minLength(1), z.maxLength(100));
const area = z.string().check(z.minLength(1), z.maxLength(40));
const day = z.iso.date();
const count = z.int().check(z.gte(0), z.lte(1_000_000_000));

/**
 * The objects are strict: an entry with a field that this version does not know counts as one that it cannot read.
 * Otherwise the field would be dropped without a word, and confirmed.
 */
const phraseSchema = z.strictObject({
  kind: z.literal("phrase"),
  id,
  isHeard: z.boolean(),
  isBuilt: z.boolean(),
  isStarted: z.boolean(),
  openedOn: z.nullable(day),
  turn: count,
});

const lineSchema = z.strictObject({
  kind: z.literal("line"),
  id,
  days: z.array(day).check(z.maxLength(40)),
  before: z.array(z.strictObject({ area, count, last: z.nullable(day) })).check(z.maxLength(20)),
});

const maxReadChecks = maxKeptChecks + 50;
const checkDays = z.readonly(z.array(day).check(z.maxLength(maxReadChecks)));
const checksSchema = z.strictObject({
  kind: z.literal("checks"),
  id,
  before: z.readonly(
    z.array(z.strictObject({ steps: z.literal(lineSteps), day })).check(z.maxLength(10)),
  ),
  unsaid: checkDays,
  passed: checkDays,
  unsure: checkDays,
  failed: checkDays,
});

const saveSchema = z.strictObject({
  kind: z.literal("save"),
  id,
  phraseId: id,
  savedAt: z.iso.datetime(),
  isRemoved: z.boolean(),
});

const offerSchema = z.strictObject({
  kind: z.literal("offer"),
  day,
  area,
  lines: z.array(id).check(z.maxLength(60)),
  until: z.nullable(id),
  passed: z.array(id).check(z.maxLength(240)),
});

const markSchema = z.strictObject({ kind: z.literal("mark"), id });

const choice = {
  kind: z.literal("choice"),
  id,
  value: z.string().check(z.maxLength(32)),
  area,
  number: count,
};

const heldEntrySchema = z.discriminatedUnion("kind", [
  phraseSchema,
  lineSchema,
  checksSchema,
  saveSchema,
  offerSchema,
  markSchema,
  z.strictObject({ ...choice, version: count }),
]);

const sentEntrySchema = z.discriminatedUnion("kind", [
  phraseSchema,
  lineSchema,
  checksSchema,
  saveSchema,
  offerSchema,
  markSchema,
  z.strictObject({ ...choice, basedOn: count }),
]);

/** So many entries fit in one request. */
export const maxSentEntries = 500;

const requestSchema = z.object({
  since: z.nullable(count),
  entries: z.array(z.unknown()).check(z.maxLength(maxSentEntries)),
});

/** What the account answers to an exchange. */
export const progressAnswerSchema = z.object({
  /** Goes up with each change. The device sends it back as `since`. */
  version: count,
  /** All entries, or only those that were sent when nothing else is new since the version that the device knew. */
  entries: z.array(heldEntrySchema),
  /** Entries that this server cannot read, for a device that can. They come together with all entries. */
  others: z.array(z.unknown()),
  /** How many of the sent entries were not taken. */
  refused: count,
  /** Whether the account takes no new entries. Those that it holds can still change. */
  isFull: z.boolean(),
});

/** One entry as the account holds it. */
export type HeldEntry = z.infer<typeof heldEntrySchema>;

/** One entry as a device sends it. A choice says on which version the Learner decided. */
export type SentEntry = z.infer<typeof sentEntrySchema>;

export type ProgressAnswer = z.infer<typeof progressAnswerSchema>;

/** What a device sends. `since` is the version that it knows, or `null` when it asks for everything. */
export interface ProgressRequest {
  readonly since: number | null;
  readonly entries: readonly SentEntry[];
}

/** A request after its reading. */
export interface ReadRequest extends ProgressRequest {
  /** How many entries had no form that this server knows. */
  readonly unreadable: number;
}

/** The part of an entry that names it. */
export type NamedEntry =
  | Pick<Extract<HeldEntry, Record<"kind", "offer">>, "kind">
  | Pick<Exclude<HeldEntry, Record<"kind", "offer">>, "kind" | "id">;

/** What an account holds, by the names of the entries. */
export interface HeldProgress {
  readonly entries: ReadonlyMap<string, HeldEntry>;
  /** Entries that a newer version wrote and this one cannot read. They are written back as they are. */
  readonly others: ReadonlyMap<string, unknown>;
}

/** Reads a request, or `undefined` when it is none. One entry that cannot be read is left out alone. */
export function parseProgressRequest(body: string): ReadRequest | undefined {
  try {
    const { since, entries: sent } = requestSchema.parse(JSON.parse(body));
    const entries = sent.flatMap((entry) => sentEntrySchema.safeParse(entry).data ?? []);
    return { since, entries, unreadable: sent.length - entries.length };
  } catch {
    return undefined;
  }
}

/** Reads the text that the database holds. */
export function parseHeldProgress(stored: string): HeldProgress {
  return readEntries(z.array(z.unknown()).parse(JSON.parse(stored)));
}

/** Tells the entries that this version can read from the others. */
export function readEntries(list: readonly unknown[]): HeldProgress {
  const entries = new Map<string, HeldEntry>();
  const others = new Map<string, unknown>();
  for (const one of list) {
    const { data } = heldEntrySchema.safeParse(one);
    if (data === undefined) others.set(nameOfOther(one), one);
    else entries.set(nameOf(data), data);
  }
  return { entries, others };
}

/** What an entry is known by. An account has one offer, the one of the newest day. */
export function nameOf(entry: NamedEntry): string {
  return entry.kind === "offer" ? entry.kind : `${entry.kind}:${entry.id}`;
}

const otherSchema = z.object({ kind: z.string(), id: z.optional(z.string()) });

/** The name that a version which can read the entry gives it, as far as it follows `nameOf`. */
function nameOfOther(entry: unknown): string {
  const { data } = otherSchema.safeParse(entry);
  if (data === undefined) return JSON.stringify(entry);
  return data.id === undefined || data.kind === "offer" ? data.kind : `${data.kind}:${data.id}`;
}
