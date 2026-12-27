import { isAcceptedDay, type Day } from "./met-lines.ts";

/** What is true of one phrase. A mark only ever becomes true, so two devices are joined by adding. */
export interface PhraseMarks {
  readonly isHeard: boolean;
  readonly isBuilt: boolean;
  /** Start of a Topic led to it. */
  readonly isStarted: boolean;
  /** The day on which it was opened last, or `null` when nobody kept one. */
  readonly openedOn: Day | null;
  /**
   * Puts the openings of one day in order: one more than the highest turn that the device knew. It needs no
   * clock, and a phrase that is opened again moves to the end.
   */
  readonly turn: number;
}

/** The marks of the phrases by their ids. */
export type PhraseFacts = ReadonlyMap<string, PhraseMarks>;

/** Everything that is true on one side or on the other. The later opening wins, by its day and then by its turn. */
export function joinPhrases(one: PhraseFacts, other: PhraseFacts): PhraseFacts {
  const joined = new Map(one);
  for (const [id, marks] of other) {
    const known = joined.get(id);
    joined.set(id, known === undefined ? marks : joinMarks(known, marks));
  }
  return joined;
}

/**
 * The facts once a phrase stands large on `today`. After a flight to the west the last opening can be from
 * tomorrow; the phrase then takes that day, so that it still stands last. `acceptedPhrases` goes before it.
 */
export function openPhrase(facts: PhraseFacts, id: string, today: Day): PhraseFacts {
  const turn = Math.max(0, ...[...facts.values()].map((marks) => marks.turn)) + 1;
  const openedOn = [...facts.values()].reduce(
    (latest, marks) => ((marks.openedOn ?? "") > latest ? (marks.openedOn ?? latest) : latest),
    today,
  );
  const { isHeard, isBuilt, isStarted } = facts.get(id) ?? noMarks;
  return new Map([...facts, [id, { isHeard, isBuilt, isStarted, openedOn, turn }]]);
}

/** The facts without days that no clock can be right about. The marks of such a phrase stay. */
export function acceptedPhrases(facts: PhraseFacts, today: Day): PhraseFacts {
  return new Map(
    [...facts].map(([id, marks]) => {
      const isWrong = marks.openedOn !== null && !isAcceptedDay(marks.openedOn, today);
      return [id, isWrong ? { ...marks, openedOn: null } : marks];
    }),
  );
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

const noMarks = { isHeard: false, isBuilt: false, isStarted: false };

function joinMarks(one: PhraseMarks, other: PhraseMarks): PhraseMarks {
  const { openedOn, turn } = compareOpenings(one, other) < 0 ? other : one;
  return {
    isHeard: one.isHeard || other.isHeard,
    isBuilt: one.isBuilt || other.isBuilt,
    isStarted: one.isStarted || other.isStarted,
    openedOn,
    turn,
  };
}

function compareOpenings(one: PhraseMarks, other: PhraseMarks): number {
  return compare(one.openedOn ?? "", other.openedOn ?? "") || one.turn - other.turn;
}

function compare(one: string, other: string): number {
  if (one === other) return 0;
  return one < other ? -1 : 1;
}
