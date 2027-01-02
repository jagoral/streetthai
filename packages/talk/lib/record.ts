import type { CheckResult, Day } from "@streetthai/progress";
import type { Answer, LineId } from "./lines.ts";
import { emptyStreet, type StreetMemory, type Visit } from "./visit.ts";

/**
 * All that the Daily Talk keeps on this phone, as JSON. Save it whole after every change, and read the stored one again
 * before you change it, because another tab may have gone on. Read only `owed` in it. The first one is
 * `parseTalkRecord(null)`.
 */
export interface TalkRecord {
  readonly version: 1;
  readonly count: number;
  /** What isn't written outside the record yet, the oldest first. */
  readonly owed: readonly Fact[];
  readonly visit: Visit | null;
  /** What the Learner chose and told. It never leaves the phone (ADR-0008). */
  readonly street: StreetMemory;
}

/** Something to write outside the record. Write it for its own `day`, because writing it twice then changes nothing. */
export type Fact = LineFact | EveningFact | BigTalkFact | MyDayFact;

/**
 * How a turn of the Learner went, once they go on from it, or a voice that they misunderstood. Of several on one day the
 * heaviest counts, as `addCheck` of `@streetthai/progress` does it.
 */
export interface LineFact extends FactBase {
  readonly kind: "line";
  readonly line: LineId;
  readonly result: CheckResult;
}

/** A visit without its story and one more talk give none. */
export interface EveningFact extends FactBase {
  readonly kind: "evening";
  readonly evening: number;
}

export interface BigTalkFact extends FactBase {
  readonly kind: "big-talk";
  readonly talk: string;
  /** They took no help in it. */
  readonly isFromMemory: boolean;
  /** Missing in one more talk. */
  readonly evening?: number;
}

/**
 * What the Learner told about their real day, for *My Days*. It stays on the phone. It comes once "Change" is no longer
 * there, so nobody has to take one back.
 */
export interface MyDayFact extends FactBase {
  readonly kind: "my-day";
  readonly questionId: string;
  readonly answer: Answer;
  readonly questionLine?: LineId;
  /** By the name that the Learner knows now: "Ploy". */
  readonly askedBy?: string;
  /** What they said next about the same thing: "It was really delicious." The fact then comes once more, with it. */
  readonly more?: LineId;
  /** Missing in one more talk. */
  readonly evening?: number;
}

export const emptyRecord: TalkRecord = {
  version: 1,
  count: 0,
  owed: [],
  visit: null,
  street: emptyStreet,
};

/** The record without these facts. Facts that came in the meantime stay. */
export function settleFacts(record: TalkRecord, written: readonly Fact[]): TalkRecord {
  const ids = new Set(written.map(({ id }) => id));
  return { ...record, owed: record.owed.filter(({ id }) => !ids.has(id)) };
}

export type NewFact = Fact extends infer One
  ? One extends Fact
    ? Omit<One, "id" | "day">
    : never
  : never;

export function withFact(record: TalkRecord, fact: NewFact, day: Day): TalkRecord {
  const count = record.count + 1;
  return { ...record, count, owed: [...record.owed, { ...fact, id: count, day }] };
}

interface FactBase {
  readonly id: number;
  /** The day on which the Learner did it, also when the talk went on later. */
  readonly day: Day;
}
