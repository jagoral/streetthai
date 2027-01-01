import {
  array,
  assert,
  boolean,
  constant,
  constantFrom,
  dictionary,
  integer,
  nat,
  option,
  property,
  record,
  subarray,
  tuple,
  uniqueArray,
  type Arbitrary,
} from "fast-check";
import { describe, expect, test } from "vitest";
import {
  acceptedDays,
  acceptedOffer,
  acceptedPhrases,
  areaWithMoves,
  byLastOpening,
  countMetDays,
  daysBefore,
  decideChoice,
  joinChecks,
  joinMetLines,
  joinOffers,
  joinPhrases,
  joinSaves,
  markShown,
  maxKeptChecks,
  maxKeptDays,
  movesIn,
  openPhrase,
  receiveSaves,
  settleSaves,
  toShow,
  underCurrentIds,
  type AccountSave,
  type Choice,
  type ChoiceChange,
  type DayOffer,
  type DaysBefore,
  type LineChecks,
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
    turn: nat({ max: 3 }),
  },
  { noNullPrototype: true },
);
const phrases: Arbitrary<PhraseFacts> = dictionary(
  constantFrom("hello", "thanks", "old-hello", "water"),
  marks,
  { noNullPrototype: true },
).map((facts) => new Map(Object.entries(facts)));

const noOpening = { isBuilt: false, isStarted: false, openedOn: null, turn: 0 };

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

/** What three areas chose for two days, each in one of two tabs: with and without old phrases, and with an end that had moved. */
const offer: Arbitrary<DayOffer> = record({
  area: constantFrom("a", "b", "c"),
  day: constantFrom(dayOf(1), dayOf(2)),
  passed: subarray(["hello", "thanks", "water"]),
  tab: constantFrom("1", "2"),
  moves: constantFrom(0, 1, 2),
  isEmpty: boolean(),
}).map(({ area, day: chosenOn, passed, tab, moves, isEmpty }) => ({
  area: areaWithMoves(area, moves),
  day: chosenOn,
  passed,
  lines: isEmpty ? [] : [`line-${area}-${chosenOn}-${tab}`],
  until: `until-${area}-${chosenOn}-${tab}-${moves}`,
}));

const checkDays = uniqueArray(integer({ min: 0, max: 400 }).map(dayOf), { maxLength: 130 }).map(
  (days) => days.toSorted().slice(-maxKeptChecks),
);
const lineChecks: Arbitrary<LineChecks> = record({
  before: subarray([1, 2] as const).chain((steps) =>
    tuple(...steps.map((step) => record({ steps: constant(step), day }))),
  ),
  unsaid: checkDays,
  passed: checkDays,
  unsure: checkDays,
  failed: checkDays,
});

describe("joining is adding: order and repeats change nothing", () => {
  test("phrases", () => {
    expect(() => assertLaws(phrases, joinPhrases)).not.toThrow();
  });
  test("days on which a line was met", () => {
    expect(() => assertLaws(metLine, joinMetLines)).not.toThrow();
  });
  test("checks of a line", () => {
    expect(() => assertLaws(lineChecks, joinChecks)).not.toThrow();
  });
  test("offers of a day", () => {
    expect(() => assertLaws(offer, joinOffers, passedInOrder)).not.toThrow();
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

  test("the openings of one day stand in the order of their turns", () => {
    const opened = (turn: number): PhraseMarks => ({
      isHeard: true,
      isBuilt: false,
      isStarted: false,
      openedOn: dayOf(1),
      turn,
    });
    const facts = new Map([
      ["water", opened(2)],
      ["hello", { ...opened(9), openedOn: dayOf(0) }],
      ["thanks", opened(1)],
    ]);
    expect(byLastOpening(facts)).toEqual(["hello", "thanks", "water"]);
  });
});

describe("the order of the phrases", () => {
  test("a phrase that is opened again on the same day stands last, and a repeated request changes nothing", () => {
    const opened = openPhrase(openPhrase(new Map(), "hello", dayOf(1)), "thanks", dayOf(1));
    const again = openPhrase(opened, "hello", dayOf(1));
    expect(byLastOpening(joinPhrases(opened, again))).toEqual(["thanks", "hello"]);
    expect(byLastOpening(joinPhrases(joinPhrases(opened, again), opened))).toEqual([
      "thanks",
      "hello",
    ]);
  });

  test("after a flight to the west the phrase that is opened next stands last", () => {
    const inBangkok = openPhrase(new Map(), "hello", dayOf(2));
    expect(byLastOpening(openPhrase(inBangkok, "thanks", dayOf(1)))).toEqual(["hello", "thanks"]);
  });

  test("a wrong clock loses its day and keeps the marks", () => {
    const wrong = openPhrase(new Map(), "hello", "2031-01-01");
    const heard = joinPhrases(wrong, new Map([["hello", { ...noOpening, isHeard: true }]]));
    const facts = openPhrase(acceptedPhrases(heard, dayOf(1)), "thanks", dayOf(1));
    expect(byLastOpening(facts)).toEqual(["hello", "thanks"]);
    expect(facts.get("hello")?.isHeard).toBe(true);
  });
});

describe("the old phrases of a day", () => {
  test("lines and end come from one device, and what was left behind on either stays behind", () => {
    assert(
      property(offer, offer, (phone, laptop) => {
        const joined = joinOffers(phone, laptop);
        const chosen = [phone, laptop].map(({ lines, until }) => ({ lines, until }));
        expect(chosen).toContainEqual({ lines: joined.lines, until: joined.until });
        const sameDay = [phone, laptop].filter(({ day: on }) => on === joined.day);
        expect(new Set(joined.passed)).toEqual(new Set(sameDay.flatMap(({ passed }) => passed)));
        expect(joined.day >= phone.day && joined.day >= laptop.day).toBe(true);
      }),
      sampled,
    );
  });
});

test("on one day old phrases win over none, and then the end that has moved more often", () => {
  const chosen = { day: dayOf(1), passed: [] };
  const empty = { ...chosen, area: areaWithMoves("a", 3), lines: [], until: "a" };
  const old = { ...chosen, area: "b", lines: ["hello"], until: "a" };
  const moved = { ...old, area: areaWithMoves("c", 1), until: "z" };
  const movedAgain = { ...old, area: areaWithMoves("d", 12), until: "y" };
  for (const [first, second] of [
    [old, empty],
    [moved, old],
    [movedAgain, moved],
  ] as const) {
    expect(joinOffers(first, second)).toEqual(first);
    expect(joinOffers(second, first)).toEqual(first);
  }
});

test("the name of an area tells its moves, and fits into an entry", () => {
  const area = "5f1cbb27-8a55-4a0e-9d3b-0e2f7c1a9b10";
  expect(areaWithMoves(area, 0)).toBe(area);
  for (const moves of [0, 1, 40, 99]) expect(movesIn(areaWithMoves(area, moves))).toBe(moves);
  expect(movesIn(areaWithMoves(area, 500))).toBe(99);
  expect(areaWithMoves(area, 500)).toHaveLength(40);
});

test("an offer from a wrong clock never wins over a real one", () => {
  const real = { area: "a", day: dayOf(1), lines: ["hello"], until: null, passed: [] };
  expect(acceptedOffer({ ...real, day: "2031-01-01" }, dayOf(1))).toBeUndefined();
  expect(acceptedOffer(real, dayOf(1))).toBe(real);
});

describe("several phrases in the Memory Bank", () => {
  const both = [
    { id: "hello", savedAt: "1", isRemoved: false },
    { id: "thanks", savedAt: "1", isRemoved: false },
  ];

  test("two phrases with one time get a save each", () => {
    let last = 0;
    const known = settleSaves([], both, () => String((last += 1)));
    expect(known.map(({ phraseId }) => phraseId)).toEqual(["hello", "thanks"]);
    expect(new Set(known.map(({ id }) => id)).size).toBe(2);
  });

  test("a phrase gets a save of its own beside a known one of the same time", () => {
    const known = settleSaves([], both.slice(0, 1), () => "a");
    const settled = settleSaves(known, both, () => "b");
    expect(settled.map(({ id, phraseId }) => [id, phraseId])).toEqual([
      ["a", "hello"],
      ["b", "thanks"],
    ]);
  });

  test("a save that arrived and was never on the screen outlives a removal", () => {
    const own = settleSaves([], both.slice(0, 1), () => "own");
    const other = { id: "other", phraseId: "hello", savedAt: "2", isRemoved: false };
    const beforeRemoval = settleSaves(receiveSaves(own, [other]), both.slice(0, 1), () => "new");
    const removed = both.slice(0, 1).map((phrase) => ({ ...phrase, isRemoved: true }));
    const after = settleSaves(beforeRemoval, removed, () => "new");
    expect(after.map(({ id, state }) => [id, state])).toEqual([
      ["own", "ended"],
      ["other", "arrived"],
    ]);
  });

  test("a new device shows each phrase, with the time of its last save", () => {
    const answer = ["1", "2", "3"].map((id) => ({
      id,
      phraseId: id === "3" ? "thanks" : "hello",
      savedAt: id,
      isRemoved: false,
    }));
    const known = receiveSaves([], answer);
    expect(toShow(known, [])).toEqual({
      save: [
        { id: "hello", savedAt: "2" },
        { id: "thanks", savedAt: "3" },
      ],
      remove: [],
    });
  });

  test("a browser that dropped the Memory Bank removes nothing, and shows all again", () => {
    const shown = markShown(settleSaves([], both, () => "a"));
    const settled = settleSaves(shown, [], () => "b");
    expect(settled.map(({ state }) => state)).toEqual(["arrived", "arrived"]);
    expect(toShow(settled, []).save.map(({ id }) => id)).toEqual(["hello", "thanks"]);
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

  test("a line that was met before days were kept counts one more than its days", () => {
    const before = new Map([["phone", daysBefore(1, null, dayOf(1))]]);
    expect(countMetDays({ days: [dayOf(1)], before })).toBe(2);
  });

  test("an old count with a last day in the future goes on counting", () => {
    const before = new Map([["phone", daysBefore(5, "2031-01-01", dayOf(1))]]);
    expect(countMetDays({ days: [dayOf(2), dayOf(3)], before })).toBe(7);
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

  test("a device that lost its counter can still choose on top of the newest version", () => {
    const held = decideChoice(undefined, change("krap", "phone", 3, 0));
    expect(decideChoice(held, change("ka", "phone", 1, held.version)).value).toBe("ka");
  });

  test("a repeated request that names a version which does not exist yet is taken once", () => {
    const held = decideChoice(undefined, change("krap", "phone", 1, 0));
    const once = decideChoice(held, change("krap", "phone", 2, 2));
    expect(decideChoice(once, change("krap", "phone", 2, 2))).toBe(once);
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

function passedInOrder(one: DayOffer): DayOffer {
  return { ...one, passed: one.passed.toSorted() };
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
