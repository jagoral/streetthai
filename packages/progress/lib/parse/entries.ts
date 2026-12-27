import { z } from "zod";

const id = z.string().min(1).max(100);
const area = z.string().min(1).max(40);
const day = z.iso.date();
const count = z.int().min(0).max(1_000_000_000);

const phraseSchema = z.object({
  kind: z.literal("phrase"),
  id,
  isHeard: z.boolean(),
  isBuilt: z.boolean(),
  isStarted: z.boolean(),
  openedOn: day.nullable(),
  turn: count,
});

const lineSchema = z.object({
  kind: z.literal("line"),
  id,
  days: z.array(day).max(40),
  before: z.array(z.object({ area, count, last: day.nullable() })).max(20),
});

const saveSchema = z.object({
  kind: z.literal("save"),
  id,
  phraseId: id,
  savedAt: z.iso.datetime(),
  isRemoved: z.boolean(),
});

const offerSchema = z.object({
  kind: z.literal("offer"),
  day,
  area,
  lines: z.array(id).max(20),
  until: id.nullable(),
  passed: z.array(id).max(80),
});

const markSchema = z.object({ kind: z.literal("mark"), id });

const choice = {
  kind: z.literal("choice"),
  id,
  value: z.string().max(32),
  area,
  number: count,
};

export const heldEntrySchema = z.discriminatedUnion("kind", [
  phraseSchema,
  lineSchema,
  saveSchema,
  offerSchema,
  markSchema,
  z.object({ ...choice, version: count }),
]);

const sentEntrySchema = z.discriminatedUnion("kind", [
  phraseSchema,
  lineSchema,
  saveSchema,
  offerSchema,
  markSchema,
  z.object({ ...choice, basedOn: count }),
]);

/** So many entries fit in one request. */
export const maxSentEntries = 500;

const requestSchema = z.object({
  since: count.nullable(),
  entries: z.array(z.unknown()).max(maxSentEntries),
});

/** What the account answers to an exchange. */
export const progressAnswerSchema = z.object({
  /** Goes up with each change. The device sends it back as `since`. */
  version: count,
  /** All entries, or only those that were sent when nothing else is new since the version that the device knew. */
  entries: z.array(heldEntrySchema),
  /** How many of the sent entries were not taken. */
  refused: count,
  /** Whether the account takes no new entries. Those that it holds can still change. */
  isFull: z.boolean(),
});

/** One entry as the account holds it: a phrase, a line and its days, a save, the offer of a day, a mark or a choice. */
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
  /** Entries that a newer server wrote and this one cannot read. They are written back as they are. */
  readonly others: readonly unknown[];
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
  const entries = new Map<string, HeldEntry>();
  const others: unknown[] = [];
  for (const one of z.array(z.unknown()).parse(JSON.parse(stored))) {
    const { data } = heldEntrySchema.safeParse(one);
    if (data === undefined) others.push(one);
    else entries.set(nameOf(data), data);
  }
  return { entries, others };
}

/** What an entry is known by. An account has one offer, the one of the newest day. */
export function nameOf(entry: NamedEntry): string {
  return entry.kind === "offer" ? entry.kind : `${entry.kind}:${entry.id}`;
}
