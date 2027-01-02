import { checkResults } from "@streetthai/progress";
import * as z from "zod/mini";
import { momentNow } from "../moment.ts";
import { emptyRecord, type Fact, type TalkRecord } from "../record.ts";
import { emptyStreet, visitVersion, type StreetMemory, type Visit } from "../visit.ts";

/**
 * The record from what the phone kept. It always gives one: an empty one for `null` or broken text, and one without its
 * visit when another version of the app planned it. What is owed and what the Learner told stay.
 */
export function parseTalkRecord(text: string | null): TalkRecord {
  const stored = recordSchema.safeParse(jsonIn(text));
  if (!stored.success) return emptyRecord;
  const { count, owed, visit } = stored.data;
  const street = streetIn(stored.data.street);
  return {
    version: 1,
    count,
    owed: owed.flatMap((fact) => factIn(fact) ?? []),
    visit: visitIn(visit, street),
    street,
  };
}

function jsonIn(text: string | null): unknown {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return null;
  }
}

function factIn(stored: unknown): Fact | undefined {
  const fact = factSchema.safeParse(stored);
  return fact.success ? fact.data : undefined;
}

function visitIn(stored: unknown, street: StreetMemory): Visit | null {
  if (!visitSchema.safeParse(stored).success) return null;
  // SAFETY: only this package writes a visit. `tests/left-visits.json` holds older ones, so a change of its type that
  // needs another `visitVersion` fails a test, and `canBeShown` refuses what no page could show.
  const visit = stored as Visit;
  return canBeShown(visit, street) ? visit : null;
}

function canBeShown(visit: Visit, street: StreetMemory): boolean {
  try {
    return momentNow({ ...emptyRecord, visit, street }) !== undefined;
  } catch {
    return false;
  }
}

function streetIn(stored: unknown): StreetMemory {
  const street = streetSchema.safeParse(stored);
  return street.success ? street.data : emptyStreet;
}

const count = z.int().check(z.gte(0));

const day = z.iso.date();

const answer = {
  id: z.string(),
  words: z.exactOptional(z.string()),
  line: z.exactOptional(z.string()),
  means: z.exactOptional(z.string()),
  picture: z.exactOptional(z.string()),
};

const recordSchema = z.object({
  version: z.literal(1),
  count,
  owed: z.array(z.unknown()),
  visit: z.unknown(),
  street: z.unknown(),
});

const factSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("line"),
    id: count,
    day,
    line: z.string(),
    result: z.enum(checkResults),
  }),
  z.object({ kind: z.literal("evening"), id: count, day, evening: count }),
  z.object({
    kind: z.literal("big-talk"),
    id: count,
    day,
    talk: z.string(),
    isFromMemory: z.boolean(),
    evening: z.exactOptional(count),
  }),
  z.object({
    kind: z.literal("my-day"),
    id: count,
    day,
    questionId: z.string(),
    answer: z.object(answer),
    questionLine: z.exactOptional(z.string()),
    askedBy: z.exactOptional(z.string()),
    more: z.exactOptional(z.string()),
    evening: z.exactOptional(count),
  }),
]);

const visitSchema = z.looseObject({
  version: z.literal(visitVersion),
  at: count,
  now: z.looseObject({ kind: z.string() }),
  rest: z.array(z.looseObject({ turns: z.array(z.unknown()) })),
});

const open = z.object({
  question: z.string(),
  recap: z.string(),
  last: z.nullable(z.string()),
  said: z.nullable(z.string()),
  evening: z.nullable(count),
});

const streetSchema = z.object({
  answers: z.catch(z.record(z.string(), z.object({ ...answer, times: count })), {}),
  open: z.catch(z.nullable(open), null),
  errand: z.catch(z.nullable(z.string()), null),
  lastDay: z.catch(z.nullable(day), null),
  lastLine: z.catch(z.nullable(z.string()), null),
  doneOn: z.catch(z.nullable(day), null),
  visits: z.catch(count, 0),
  met: z.catch(z.array(z.string()), []),
  shown: z.catch(z.record(z.string(), count), {}),
  stoodBeside: z.catch(z.record(z.string(), count), {}),
  today: z.catch(
    z.object({
      day: z.nullable(day),
      lines: z.array(z.object({ line: z.string(), returns: count })),
    }),
    { day: null, lines: [] },
  ),
  between: z.catch(z.nullable(z.object({ id: z.string(), done: count })), null),
});
