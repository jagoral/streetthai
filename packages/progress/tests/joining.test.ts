import {
  array,
  assert,
  boolean,
  constantFrom,
  dictionary,
  integer,
  nat,
  option,
  property,
  record,
  subarray,
  uniqueArray,
  type Arbitrary,
} from "fast-check";
import { describe, expect, test } from "vitest";
import {
  acceptedDays,
  byLastOpening,
  countMetDays,
  decideChoice,
  joinMetLines,
  joinPhrases,
  joinSaves,
  maxKeptDays,
  underCurrentIds,
  type AccountSave,
  type Choice,
  type ChoiceChange,
  type DaysBefore,
  type MetLine,
  type PhraseFacts,
  type PhraseMarks,
} from "@streetthai/progress";

const sampled = { seed: 20261227, numRuns: 500 } as const;

const dayNumber = integer({ min: 0, max: 60 });
const day = dayNumber.map((number) => dayOf(number));

const marks: Arbitrary<PhraseMarks> = record(
  {
    isHeard: boolean(),
    isBuilt: boolean(),
    isStarted: boolean(),
    openedOn: option(day),
    arrival: nat({ max: 3 }),
  },
  { noNullPrototype: true },
);
const phrases: Arbitrary<PhraseFacts> = dictionary(
  constantFrom("hello", "thanks", "old-hello", "water"),
  marks,
  { noNullPrototype: true },
).map((facts) => new Map(Object.entries(facts)));

/** What three areas had counted before days were kept. Each is written once. */
const oldCounts: [string, DaysBefore][] = [
  ["a", { count: 5, last: dayOf(10) }],
  ["b", { count: 2, last: null }],
  ["c", { count: 9, last: dayOf(30) }],
];

const metLine: Arbitrary<MetLine> = record({
  days: uniqueArray(day, { maxLength: maxKeptDays + 5 }).map((days) =>
    acceptedDays(days, dayOf(60)),
  ),
  before: subarray(oldCounts).map((counts) => new Map(counts)),
});

const saves: Arbitrary<readonly AccountSave[]> = dictionary(
  constantFrom("1", "2", "3", "4"),
  boolean(),
).map((removed) =>
  Object.entries(removed).map(([id, isRemoved]) => ({
    id,
    phraseId: `phrase-${Number(id) % 2}`,
    savedAt: dayOf(Number(id)),
    isRemoved,
  })),
);

describe("joining is adding: order and repeats change nothing", () => {
  test("phrases", () => {
    expect(() => assertLaws(phrases, joinPhrases)).not.toThrow();
  });
  test("days on which a line was met", () => {
    expect(() => assertLaws(metLine, joinMetLines)).not.toThrow();
  });
  test("saves", () => {
    expect(() => assertLaws(saves, joinSaves, byId)).not.toThrow();
  });
});

describe("phrases", () => {
  test("no mark is lost, and both devices order the phrases alike", () => {
    assert(
      property(phrases, phrases, (phone, laptop) => {
        const joined = joinPhrases(phone, laptop);
        for (const [id, before] of [...phone, ...laptop]) {
          const after = joined.get(id);
          expect(after?.isHeard === true || !before.isHeard).toBe(true);
          expect(after?.isBuilt === true || !before.isBuilt).toBe(true);
          expect(after?.isStarted === true || !before.isStarted).toBe(true);
          expect((after?.openedOn ?? "") >= (before.openedOn ?? "")).toBe(true);
        }
        expect(byLastOpening(joined)).toEqual(byLastOpening(joinPhrases(laptop, phone)));
      }),
      sampled,
    );
  });

  test("a phrase that was replaced keeps its marks, whether they are mapped before or after the joining", () => {
    assert(
      property(phrases, phrases, (phone, laptop) => {
        const mappedFirst = joinPhrases(
          underCurrentIds(phone, currentId),
          underCurrentIds(laptop, currentId),
        );
        expect(sorted(underCurrentIds(joinPhrases(phone, laptop), currentId))).toEqual(
          sorted(mappedFirst),
        );
        expect(mappedFirst.has("old-hello")).toBe(false);
      }),
      sampled,
    );
  });

  test("the openings of one day stand in the order in which they arrived", () => {
    const opened = (arrival: number): PhraseMarks => ({
      isHeard: true,
      isBuilt: false,
      isStarted: false,
      openedOn: dayOf(1),
      arrival,
    });
    const facts = new Map([
      ["water", opened(2)],
      ["hello", { ...opened(9), openedOn: dayOf(0) }],
      ["thanks", opened(1)],
    ]);
    expect(byLastOpening(facts)).toEqual(["hello", "thanks", "water"]);
  });
});

describe("days on which a line was met", () => {
  test("a day on two devices counts once, and different days add up", () => {
    const phone = { days: [dayOf(1), dayOf(2)], before: new Map() };
    const laptop = { days: [dayOf(2), dayOf(3)], before: new Map() };
    expect(countMetDays(joinMetLines(phone, laptop))).toBe(3);
  });

  test("the count of today's store stays, and its last day is not counted twice", () => {
    const old = { days: [], before: new Map([["phone", { count: 5, last: dayOf(10) }]]) };
    const sameDay = { days: [dayOf(10)], before: new Map() };
    const nextDay = { days: [dayOf(11)], before: new Map() };
    expect(countMetDays(old)).toBe(5);
    expect(countMetDays(joinMetLines(old, sameDay))).toBe(5);
    expect(countMetDays(joinMetLines(old, nextDay))).toBe(6);
  });

  test("joining never lowers the count, and never counts more than both together", () => {
    assert(
      property(metLine, metLine, (phone, laptop) => {
        const joined = countMetDays(joinMetLines(phone, laptop));
        const [one, other] = [countMetDays(phone), countMetDays(laptop)];
        expect(joined).toBeGreaterThanOrEqual(Math.min(maxKeptDays, Math.max(one, other)));
        expect(joined).toBeLessThanOrEqual(one + other);
      }),
      sampled,
    );
  });

  test("a clock that was wrong adds no day, and pushes out none", () => {
    const real = Array.from({ length: maxKeptDays }, (_, number) => dayOf(number));
    const today = dayOf(maxKeptDays - 1);
    const tomorrow = dayOf(maxKeptDays);
    expect(acceptedDays([...real, "2031-01-01"], today)).toEqual(real);
    expect(acceptedDays([tomorrow, dayOf(maxKeptDays + 1)], today)).toEqual([tomorrow]);
  });
});

describe("a choice that replaces the one before it", () => {
  test("the word of the account stands when a guest signs in", () => {
    const held = decideChoice(undefined, change("krap", "phone", 1, 0));
    expect(decideChoice(held, change("ka", "laptop", 1, 0))).toBe(held);
  });

  test("a change on top of the newest version is taken", () => {
    const held = decideChoice(undefined, change("krap", "phone", 1, 0));
    expect(decideChoice(held, change("ka", "laptop", 1, held.version)).value).toBe("ka");
  });

  test("the next choice of a device is no conflict with its last one, whose answer was lost", () => {
    const held = decideChoice(undefined, change("krap", "phone", 1, 0));
    expect(decideChoice(held, change("ka", "phone", 2, 0)).value).toBe("ka");
  });

  test("a repeated or late request changes nothing", () => {
    const changes: Arbitrary<ChoiceChange<string>> = record({
      value: constantFrom("krap", "ka"),
      area: constantFrom("phone", "laptop"),
      number: integer({ min: 1, max: 4 }),
      basedOn: nat({ max: 4 }),
    });
    assert(
      property(array(changes, { minLength: 1, maxLength: 8 }), changes, (all, last) => {
        const held = all.reduce<Choice<string> | undefined>(decideChoice, undefined);
        const once = decideChoice(held, last);
        expect(decideChoice(once, last)).toBe(once);
      }),
      sampled,
    );
  });
});

function currentId(id: string): string {
  return id === "old-hello" ? "hello" : id;
}

function change(
  value: string,
  area: string,
  number: number,
  basedOn: number,
): ChoiceChange<string> {
  return { value, area, number, basedOn };
}

function byId(all: readonly AccountSave[]): readonly AccountSave[] {
  return all.toSorted((one, other) => (one.id < other.id ? -1 : 1));
}

type Join<Facts> = (one: Facts, other: Facts) => Facts;

function assertLaws<Facts>(
  arbitrary: Arbitrary<Facts>,
  join: Join<Facts>,
  inOrder: (facts: Facts) => unknown = sorted,
): void {
  assert(
    property(arbitrary, arbitrary, arbitrary, (a, b, c) => {
      expect(inOrder(join(a, b))).toEqual(inOrder(join(b, a)));
      expect(inOrder(join(join(a, b), c))).toEqual(inOrder(join(a, join(b, c))));
      expect(inOrder(join(join(a, b), b))).toEqual(inOrder(join(a, b)));
    }),
    sampled,
  );
}

function sorted(facts: unknown): unknown {
  return facts instanceof Map ? new Map([...facts].toSorted()) : facts;
}

function dayOf(number: number): string {
  return new Date(Date.UTC(2026, 11, 1 + number)).toISOString().slice(0, 10);
}
