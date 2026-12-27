import type { Day } from "./met-lines.ts";

/** What is true of one phrase. A mark only ever becomes true, so two devices are joined by adding. */
export interface PhraseMarks {
  readonly isHeard: boolean;
  readonly isBuilt: boolean;
  /** Start of a Topic led to it. */
  readonly isStarted: boolean;
  /** The day on which it was opened last, or `null` when nobody kept one. */
  readonly openedOn: Day | null;
  /**
   * The number that the server gave to this opening, counted up for each Learner, or 0 while it has not
   * arrived there. It puts the openings of one day in order.
   */
  readonly arrival: number;
}

/** The marks of the phrases by their ids. */
export type PhraseFacts = ReadonlyMap<string, PhraseMarks>;

/** Everything that is true on one side or on the other. The later opening wins, by its day and then by its arrival. */
export function joinPhrases(one: PhraseFacts, other: PhraseFacts): PhraseFacts {
  const joined = new Map(one);
  for (const [id, marks] of other) {
    const known = joined.get(id);
    joined.set(id, known === undefined ? marks : joinMarks(known, marks));
  }
  return joined;
}

/** The facts under the ids that the phrases have today. What was heard under a retired id counts for the new one. */
export function underCurrentIds(
  facts: PhraseFacts,
  currentId: (id: string) => string,
): PhraseFacts {
  return [...facts].reduce<PhraseFacts>(
    (joined, [id, marks]) => joinPhrases(joined, new Map([[currentId(id), marks]])),
    new Map(),
  );
}

/** The ids of the phrases, the one that was opened last at the end. It is the same on every device. */
export function byLastOpening(facts: PhraseFacts): readonly string[] {
  return [...facts]
    .toSorted(
      ([id, marks], [otherId, other]) => compareOpenings(marks, other) || compare(id, otherId),
    )
    .map(([id]) => id);
}

function joinMarks(one: PhraseMarks, other: PhraseMarks): PhraseMarks {
  const { openedOn, arrival } = compareOpenings(one, other) < 0 ? other : one;
  return {
    isHeard: one.isHeard || other.isHeard,
    isBuilt: one.isBuilt || other.isBuilt,
    isStarted: one.isStarted || other.isStarted,
    openedOn,
    arrival,
  };
}

function compareOpenings(one: PhraseMarks, other: PhraseMarks): number {
  return compare(one.openedOn ?? "", other.openedOn ?? "") || one.arrival - other.arrival;
}

function compare(one: string, other: string): number {
  if (one === other) return 0;
  return one < other ? -1 : 1;
}
