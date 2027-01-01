import { array, assert, constantFrom, integer, property, record, type Arbitrary } from "fast-check";
import { describe, expect, test } from "vitest";
import {
  addCheck,
  checkResults,
  inOrderOfReturn,
  joinChecks,
  joinMetLines,
  maxKeptChecks,
  standingOf,
  withDaysMet,
  type CheckResult,
  type LineChecks,
  type MetLine,
} from "@streetthai/progress";

const sampled = { seed: 20270102, numRuns: 1_000 } as const;

type Made = readonly (readonly [dayOfJanuary: number, result: CheckResult])[];

const dayOf = (day: number) => new Date(Date.UTC(2027, 0, day)).toISOString().slice(0, 10);

const checked = (made: Made, before?: LineChecks) =>
  made.reduce<LineChecks | undefined>(
    (checks, [day, result]) => addCheck(checks, result, dayOf(day)),
    before,
  );

const metOn = (count: number, last: number): MetLine => ({
  days: [],
  before: new Map([["phone", { count, last: dayOf(last) }]]),
});

const metEach = (...days: readonly number[]): MetLine => ({
  days: days.map(dayOf),
  before: new Map(),
});

const muchLater = dayOf(1_000);

const passedDaily = (days: number): Made =>
  Array.from({ length: days }, (_, day) => [day + 1, "passed"]);

const knownFrom = (days: number, last = 10) => withDaysMet(undefined, metOn(days, last));

const returning = (id: string, steps: number, dueOn: number, isChecked = true) => ({
  id,
  steps: ([0, 1, 2, 3, 4, 5] as const)[steps] ?? 0,
  dueOn: dayOf(dueOn),
  isChecked,
});

const standingAfter = (made: Made, before?: LineChecks) => {
  const standing = standingOf(checked(made, before), muchLater);
  return standing && [standing.steps, Number(standing.dueOn.slice(8)) + monthsOf(standing.dueOn)];
};
const monthsOf = (day: string) => {
  const first = Date.parse(`${day.slice(0, 7)}-01T00:00:00Z`);
  return (first - Date.UTC(2027, 0, 1)) / 86_400_000;
};

describe("when a line comes back", () => {
  test("new on Monday, passed on Tuesday and on Friday: step 2, and back after 8 days", () => {
    expect(standingAfter([[4, "passed"]])).toEqual([0, 5]);
    expect(
      standingAfter([
        [4, "passed"],
        [5, "passed"],
      ]),
    ).toEqual([1, 8]);
    expect(
      standingAfter([
        [4, "passed"],
        [5, "passed"],
        [8, "passed"],
      ]),
    ).toEqual([2, 16]);
  });

  test("the returns are 1, 3, 8, 21 and 55 days apart, and 55 days after that", () => {
    const made: Made = [1, 2, 5, 13, 34, 89, 144].map((day) => [day, "passed"]);

    expect(made.map((_, index) => standingAfter(made.slice(0, index + 1)))).toEqual([
      [0, 2],
      [1, 5],
      [2, 13],
      [3, 34],
      [4, 89],
      [5, 144],
      [5, 199],
    ]);
  });

  test("whatever the first check is, the line is new that day and comes again on the next", () => {
    for (const result of ["passed", "unsure", "failed"] as const)
      expect(standingAfter([[4, result]])).toEqual([0, 5]);
  });

  test("a check that fails leads back to step 1, and to the next day", () => {
    const upToFour: Made = [1, 2, 5, 13, 34].map((day) => [day, "passed"]);

    expect(standingAfter([...upToFour, [89, "failed"]])).toEqual([1, 90]);
    expect(standingAfter([...upToFour, [89, "failed"], [90, "passed"]])).toEqual([2, 98]);
  });

  test("one that fails at step 0 or 1 stays there", () => {
    expect(
      standingAfter([
        [1, "passed"],
        [2, "failed"],
      ]),
    ).toEqual([0, 3]);
    expect(
      standingAfter([
        [1, "passed"],
        [2, "passed"],
        [5, "failed"],
      ]),
    ).toEqual([1, 6]);
  });

  test("only one of the two signs keeps the step, and the line comes again on the next day", () => {
    const upToTwo: Made = [1, 2, 5].map((day) => [day, "passed"]);

    expect(standingAfter([...upToTwo, [13, "unsure"]])).toEqual([2, 14]);
    expect(standingAfter([...upToTwo, [13, "unsure"], [14, "unsure"]])).toEqual([2, 15]);
    expect(standingAfter([...upToTwo, [13, "unsure"], [14, "passed"]])).toEqual([3, 35]);
  });

  test("a better check on the same day changes nothing", () => {
    const line = checked([[4, "failed"]]);

    expect(addCheck(line, "unsure", dayOf(4))).toBe(line);
    expect(addCheck(line, "passed", dayOf(4))).toBe(line);
  });

  test("a second check on the same day never moves a line up twice", () => {
    expect(
      standingAfter([
        [1, "passed"],
        [2, "passed"],
        [2, "passed"],
        [2, "passed"],
      ]),
    ).toEqual([1, 5]);
  });

  test("the worst check of a day counts, whichever came first", () => {
    const upToTwo: Made = [1, 2, 5].map((day) => [day, "passed"]);

    for (const [one, other, standing] of [
      ["passed", "failed", [1, 14]],
      ["passed", "unsure", [2, 14]],
      ["unsure", "failed", [1, 14]],
    ] as const) {
      expect(standingAfter([...upToTwo, [13, one], [13, other]])).toEqual(standing);
      expect(standingAfter([...upToTwo, [13, other], [13, one]])).toEqual(standing);
    }
  });

  test("a line that is passed before its day keeps its step and its day", () => {
    const upToTwo: Made = [1, 2, 5].map((day) => [day, "passed"]);

    expect(standingAfter([...upToTwo, [7, "passed"], [12, "passed"]])).toEqual([2, 13]);
    expect(standingAfter([...upToTwo, [7, "passed"], [13, "passed"]])).toEqual([3, 34]);
  });

  test("one that was unsure before its day comes again on the next, and then on its day", () => {
    const upToTwo: Made = [1, 2, 5].map((day) => [day, "passed"]);

    expect(standingAfter([...upToTwo, [7, "unsure"]])).toEqual([2, 8]);
    expect(standingAfter([...upToTwo, [7, "unsure"], [8, "passed"]])).toEqual([2, 13]);
  });

  test("one that is said every day still grows, and keeps what it reached for good", () => {
    expect(standingAfter(passedDaily(5))?.[0]).toBe(2);
    expect(standingAfter(passedDaily(89))?.[0]).toBe(5);
    for (const days of [maxKeptChecks + 1, 365]) {
      expect(checked(passedDaily(days))?.passed).toHaveLength(maxKeptChecks);
      expect(standingAfter(passedDaily(days))?.[0]).toBe(5);
    }
  });
});

describe("a line that could not be said aloud", () => {
  const upToTwo: Made = [1, 2, 5].map((day) => [day, "passed"]);

  test("keeps its steps and waits on, also for a second visit on the same day", () => {
    expect(standingAfter([...upToTwo, [13, "unsaid"]])).toEqual([2, 13]);
    expect(standingAfter([...upToTwo, [15, "unsaid"], [16, "unsaid"]])).toEqual([2, 13]);
    expect(standingAfter([...upToTwo, [13, "unsaid"], [14, "passed"]])).toEqual([3, 35]);
  });

  test("counts as it was checked when it is said later that day", () => {
    for (const [result, standing] of [
      ["passed", [3, 34]],
      ["unsure", [2, 14]],
      ["failed", [1, 14]],
    ] as const) {
      const line = checked([...upToTwo, [13, result]]);

      expect(standingAfter([...upToTwo, [13, "unsaid"], [13, result]])).toEqual(standing);
      expect(addCheck(line, "unsaid", dayOf(13))).toBe(line);
    }
  });

  test("is no longer new, and comes back at once when it was", () => {
    expect(standingAfter([[4, "unsaid"]])).toEqual([0, 4]);
    expect(
      standingAfter([
        [4, "unsaid"],
        [4, "passed"],
      ]),
    ).toEqual([0, 5]);
    expect(
      standingAfter([
        [4, "unsaid"],
        [5, "passed"],
      ]),
    ).toEqual([1, 8]);
  });

  test("comes back before its day, and then on its day", () => {
    expect(standingAfter([...upToTwo, [7, "unsaid"]])).toEqual([2, 7]);
    expect(standingAfter([...upToTwo, [7, "unsaid"], [8, "passed"]])).toEqual([2, 13]);
  });
});

describe("a line that the app knows from before", () => {
  test("counts as step 1 from two days on, as step 2 from four, and never higher", () => {
    expect([1, 2, 3, 4, 5, 40].map((days) => standingAfter([], knownFrom(days))?.[0])).toEqual([
      undefined,
      1,
      1,
      2,
      2,
      2,
    ]);
  });

  test("comes back as long after its last day as one of that step", () => {
    expect(standingAfter([], knownFrom(2))).toEqual([1, 13]);
    expect(standingAfter([], knownFrom(4))).toEqual([2, 18]);
  });

  test("goes on from there with its first check", () => {
    expect(standingAfter([[20, "passed"]], knownFrom(4))).toEqual([3, 41]);
    expect(standingAfter([[20, "unsure"]], knownFrom(4))).toEqual([2, 21]);
    expect(standingAfter([[20, "failed"]], knownFrom(4))).toEqual([1, 21]);
    expect(standingAfter([[12, "passed"]], knownFrom(4))).toEqual([2, 18]);
  });

  test("does not fall when another device checked it as a new line", () => {
    const elsewhere = checked([[12, "passed"]]);
    const here = withDaysMet(elsewhere, metOn(4, 10));

    expect(standingAfter([], elsewhere)).toEqual([0, 13]);
    expect(standingAfter([], here)).toEqual([2, 18]);
    expect(standingAfter([[18, "passed"]], here)).toEqual([3, 39]);
  });

  test("only the days before the day of its first check count", () => {
    const line = checked([[12, "passed"]]);

    expect(standingAfter([], withDaysMet(line, metEach(8, 9, 10, 11, 12, 13)))).toEqual([2, 19]);
    expect(standingAfter([], withDaysMet(line, metEach(9, 11, 12, 13, 14)))).toEqual([1, 14]);
    expect(withDaysMet(line, metEach(11, 12, 13, 14, 15))).toBe(line);
    expect(standingAfter([], withDaysMet(line, metOn(5, 12)))?.[0]).toBe(2);
    expect(withDaysMet(line, metOn(2, 12))).toBe(line);
  });

  test("the first check is the earliest one, whatever it said", () => {
    const line = checked([
      [10, "failed"],
      [11, "passed"],
    ]);

    expect(withDaysMet(line, metEach(9, 10))).toBe(line);
  });

  test("an old count that goes on after the first check still says how many days came before at least", () => {
    const line = checked([[13, "passed"]]);

    expect(standingAfter([], withDaysMet(line, metOn(14, 14)))?.[0]).toBe(2);
    expect(standingAfter([], withDaysMet(line, metOn(4, 14)))?.[0]).toBe(1);
    expect(withDaysMet(line, metOn(3, 14))).toBe(line);
  });

  test("an old count of which nobody knows when it was says nothing about the days before a check", () => {
    const line = checked([[13, "passed"]]);

    expect(
      withDaysMet(line, { days: [], before: new Map([["phone", { count: 5, last: null }]]) }),
    ).toBe(line);
  });

  test("what another device counted later does not hide what was known at the first check", () => {
    const line = checked([[3, "failed"]]);
    const later = withDaysMet(undefined, metOn(4, 6));
    if (line === undefined || later === undefined) throw new RangeError("nothing was checked");

    const both = withDaysMet(joinChecks(line, later), metEach(1, 2, 4, 5, 6));

    expect(standingAfter([[4, "passed"]], both)?.[0]).toBe(2);
  });

  test("an old count that ends on that day adds no day to those that are known", () => {
    const line = checked([[12, "passed"]]);
    const both = (one: MetLine, other: MetLine) => withDaysMet(line, joinMetLines(one, other));

    expect(both(metEach(11, 12), metOn(1, 12))).toBe(line);
    expect(standingAfter([], both(metEach(9, 10, 11, 12), metOn(4, 12)))).toEqual([1, 14]);
    expect(standingAfter([], both(metEach(9, 10, 11, 12), metOn(5, 12)))).toEqual([2, 19]);
  });

  test("what it counted as at its first check stays", () => {
    const line = checked([[12, "passed"]], withDaysMet(undefined, metEach(2, 12)));

    expect(standingAfter([], line)).toEqual([1, 15]);
    expect(withDaysMet(line, metEach(1, 2, 3, 12, 13))).toBe(line);
    expect(standingAfter([], withDaysMet(line, metEach(1, 2, 3, 4, 12)))).toEqual([3, 33]);
  });

  test("days on which it was met after its first check say nothing more", () => {
    const line = checked([[12, "passed"]]);

    expect(withDaysMet(line, metOn(3, 13))).toBe(line);
    expect(withDaysMet(line, metOn(1, 10))).toBe(line);
    expect(withDaysMet(line, undefined)).toBe(line);
  });
});

describe("two devices", () => {
  const upToTwo: Made = [1, 2, 5].map((day) => [day, "passed"]);
  const shared = checked(upToTwo);
  const joined = (phone: Made, laptop: Made) => {
    const [one, other] = [checked(phone, shared), checked(laptop, shared)];
    if (one === undefined || other === undefined) throw new RangeError("nothing was checked");
    expect(joinChecks(other, one)).toEqual(joinChecks(one, other));
    return standingAfter([], joinChecks(one, other));
  };

  test("failed on one and passed on the other the next day: as if it had been one device", () => {
    expect(joined([[13, "failed"]], [[14, "passed"]])).toEqual([2, 22]);
    expect(joined([[13, "passed"]], [[14, "failed"]])).toEqual([1, 15]);
  });

  test("the lower step wins when both checked it on the same day", () => {
    expect(joined([[13, "passed"]], [[13, "failed"]])).toEqual([1, 14]);
    expect(joined([[13, "passed"]], [[13, "unsure"]])).toEqual([2, 14]);
    expect(joined([[13, "passed"]], [[13, "passed"]])).toEqual([3, 34]);
  });

  test("what each of them knew from before counts from its own day", () => {
    const [phone, laptop] = [
      withDaysMet(undefined, metOn(2, 2)),
      withDaysMet(undefined, metOn(4, 30)),
    ];
    if (phone === undefined || laptop === undefined) throw new RangeError("nothing was known");
    const both = joinChecks(phone, laptop);

    expect(joinChecks(laptop, phone)).toEqual(both);
    expect(standingAfter([[31, "passed"]], both)).toEqual([2, 38]);
    expect(
      standingAfter(
        [
          [5, "passed"],
          [13, "passed"],
        ],
        both,
      ),
    ).toEqual([3, 34]);
  });

  test("one that was away for weeks takes back nothing that the other one learned", () => {
    expect(
      joined(
        [
          [13, "passed"],
          [34, "passed"],
        ],
        [[35, "passed"]],
      ),
    ).toEqual([4, 89]);
  });
});

const result = constantFrom(...checkResults);
const made = array(record({ day: integer({ min: 1, max: 40 }), result }), { maxLength: 12 });
const metBefore = array(
  record({ days: integer({ min: 2, max: 5 }), last: integer({ min: 1, max: 40 }) }),
  {
    maxLength: 2,
  },
);
const checksOf = (results: Arbitrary<CheckResult>): Arbitrary<LineChecks> =>
  record({
    met: metBefore,
    all: array(record({ day: integer({ min: 1, max: 40 }), result: results }), { maxLength: 12 }),
  }).map(({ met, all }) => {
    const on = (wanted: CheckResult) =>
      [...new Set(all.flatMap((one) => (one.result === wanted ? dayOf(one.day) : [])))].toSorted();
    const days = {
      unsaid: on("unsaid"),
      passed: on("passed"),
      unsure: on("unsure"),
      failed: on("failed"),
    };
    return met
      .map(({ days: count, last }) => withDaysMet(undefined, metOn(count, last)))
      .reduce<LineChecks>((line, one) => (one ? joinChecks(line, one) : line), {
        before: [],
        ...days,
      });
  });

describe("whatever two devices checked", () => {
  test("both stand where one device would stand that had made every check, day by day", () => {
    assert(
      property(made, array(constantFrom("phone", "laptop"), { maxLength: 12 }), (all, owners) => {
        const inOrder = all.toSorted((one, other) => one.day - other.day);
        const on = (device: string): Made =>
          inOrder.flatMap(({ day, result: how }, index) =>
            (owners[index] ?? "phone") === device ? [[day, how] as const] : [],
          );
        const [phone, laptop] = [checked(on("phone")), checked(on("laptop"))];
        const together =
          phone && laptop ? joinChecks(phone, laptop) : (phone ?? laptop ?? undefined);

        expect(standingOf(together, muchLater)).toEqual(
          workedOutByHand(inOrder.map(({ day, result: how }) => [day, how] as const)),
        );
      }),
      sampled,
    );
  });

  test("nobody stands lower after a join with a device on which nothing went wrong", () => {
    assert(
      property(checksOf(result), checksOf(constantFrom("unsaid", "passed")), (phone, laptop) => {
        const [before, after] = [phone, joinChecks(phone, laptop)].map((line) =>
          standingOf(line, muchLater),
        );
        expect(after?.steps ?? 0).toBeGreaterThanOrEqual(before?.steps ?? 0);
      }),
      sampled,
    );
  });

  test("one day moves a line up by one step at most, and a wrong one never up", () => {
    assert(
      property(checksOf(result), result, integer({ min: 41, max: 80 }), (checks, how, day) => {
        const before = standingOf(checks, muchLater)?.steps ?? 0;
        const once = addCheck(checks, how, dayOf(day));

        expect(addCheck(once, how, dayOf(day))).toBe(once);
        const after = standingOf(once, muchLater)?.steps ?? 0;
        expect(after - before).toBeLessThanOrEqual(how === "passed" ? 1 : 0);
      }),
      sampled,
    );
  });
});

function workedOutByHand(all: Made) {
  const rests = [1, 3, 8, 21, 55, 55] as const;
  let isKnown = false;
  let steps = 0;
  let planned = 0;
  let due = 0;
  for (const day of new Set(all.map(([on]) => on))) {
    const results = new Set(all.flatMap(([on, how]) => (on === day ? how : [])));
    if (results.size === 1 && results.has("unsaid")) {
      planned = isKnown ? planned : day + 1;
      due = isKnown ? Math.min(due, day) : day;
    } else if (!isKnown || results.has("failed")) {
      steps = Math.min(steps, 1);
      planned = day + 1;
      due = planned;
    } else if (results.has("unsure")) {
      due = day + 1;
    } else {
      if (day >= planned) {
        steps = Math.min(steps + 1, 5);
        planned = day + (rests[steps] ?? 55);
      }
      due = planned;
    }
    isKnown = true;
  }
  return isKnown ? { steps, dueOn: dayOf(due) } : undefined;
}

describe("a clock that is wrong", () => {
  const upToTwo: Made = [1, 2, 5].map((day) => [day, "passed"]);

  test("a check from a clock that ran ahead does not count, and the others stay", () => {
    const line = checked([...upToTwo, [400, "failed"]]);

    expect(standingOf(line, dayOf(6))).toEqual({ steps: 2, dueOn: dayOf(13) });
  });

  test("a day from such a clock on which a phrase was met before its first check does not count either", () => {
    const line = checked(upToTwo.slice(0, 2), withDaysMet(undefined, metOn(4, 400)));

    expect(standingOf(line, dayOf(3))).toEqual({ steps: 1, dueOn: dayOf(5) });
  });

  test("a check under a clock that is slow takes no other check away", () => {
    for (const how of ["unsaid", "passed", "unsure"] as const) {
      const slow = addCheck(checked(upToTwo), how, "2026-11-01");

      expect(standingOf(slow, dayOf(6))?.steps).toBe(2);
      expect(standingAfter([[13, "passed"]], slow)?.[0]).toBe(3);
    }
  });

  test("after a flight to the west a check counts for the day that the Learner has already seen", () => {
    const inBangkok = checked([
      [1, "passed"],
      [3, "failed"],
    ]);

    expect(standingOf(addCheck(inBangkok, "passed", dayOf(2)), dayOf(2))).toEqual({
      steps: 0,
      dueOn: dayOf(4),
    });
  });
});

describe("the order in which lines come back", () => {
  const lines = [
    returning("strong", 4, 18),
    returning("not-yet", 1, 21),
    returning("longest", 0, 12),
    returning("today", 2, 20),
    returning("also-longest", 3, 12),
  ];
  const ids = (daysAway: number) => inOrderOfReturn(lines, dayOf(20), daysAway).map(({ id }) => id);

  test("who waits longest comes first", () => {
    expect(ids(1)).toEqual(["also-longest", "longest", "strong", "today"]);
    expect(ids(6)).toEqual(ids(1));
  });

  test("after seven days away or more, the strongest comes first", () => {
    expect(ids(7)).toEqual(["strong", "also-longest", "today", "longest"]);
  });

  test("a line that was never checked stands behind those with a day of their own", () => {
    const old = returning("met-in-spring", 2, 1, false);

    expect(
      inOrderOfReturn([old, returning("new-yesterday", 0, 20)], dayOf(20), 1).map(({ id }) => id),
    ).toEqual(["new-yesterday", "met-in-spring"]);
  });
});
