import {
  countMetDays,
  isAcceptedDay,
  lastMetDay,
  metBefore,
  type Day,
  type MetLine,
} from "./met-lines.ts";

export const lineSteps = [0, 1, 2, 3, 4, 5] as const;

/** How many planned returns of a line the Learner has passed. */
export type LineSteps = (typeof lineSteps)[number];

/** From the lightest result to the heaviest. The heaviest one of a day counts, whenever on that day it was noted. */
export const checkResults = ["unsaid", "passed", "unsure", "failed"] as const;

/**
 * Two signs decide together: that the Learner said it without help, and that they found it
 * by ear. `passed` is both of them, `unsure` is one, and `failed` is none. `unsaid` is for a Learner who could not speak
 * where they were, whatever they found by ear. It is no mistake.
 */
export type CheckResult = (typeof checkResults)[number];

/**
 * On which days the Learner was checked on one line, and how it went. Where the line stands follows from the days:
 * `standingOf`. Each list has a day once, the earliest first. A day may stand in several of them: `checkResults` says
 * which one counts.
 */
export interface LineChecks extends Readonly<Record<CheckResult, readonly Day[]>> {
  /** What the line counted as before its first check. Empty when it was new then. */
  readonly before: readonly KnownBefore[];
}

/** From this day on a line that nobody had checked counted as known, with so many steps. */
export interface KnownBefore {
  readonly steps: LineSteps;
  readonly day: Day;
}

export interface Standing {
  readonly steps: LineSteps;
  readonly dueOn: Day;
}

export interface ReturningLine extends Standing {
  readonly id: string;
  readonly isChecked: boolean;
}

/** So many days of each result are kept, the latest ones. */
export const maxKeptChecks = 100;

/**
 * The line with what it counts as because it was met before: step 1 from two days on, and step 2 from four. Once it was
 * checked, only the days before the day of its first check count, because after that the checks decide. Call it before
 * every other question about a line that the Learner may have met. The same object when nothing is added.
 */
export function withDaysMet(
  checks: LineChecks | undefined,
  met: MetLine | undefined,
): LineChecks | undefined {
  if (met === undefined) return checks;
  const [first] = checks === undefined ? [] : checkDays(checks).toSorted();
  const known = first === undefined ? met : metBefore(met, first);
  const days = countMetDays(known);
  const day = lastMetDay(known) ?? first;
  if (days < 2 || day === undefined) return checks;
  const steps = days < 4 ? 1 : 2;
  const isKnown =
    first !== undefined &&
    checks?.before.some((one) => one.steps >= steps && one.day <= first) === true;
  if (isKnown) return checks;
  return joinChecks(checks ?? noChecks, { ...noChecks, before: [{ steps, day }] });
}

/**
 * The same object when the day has a check that counts as much or more. After a flight to the west the last check can be
 * from tomorrow, and then the new one counts for that day too.
 */
export function addCheck(
  checks: LineChecks = noChecks,
  result: CheckResult,
  today: Day,
): LineChecks {
  const seen = checkDays(checks).filter((day) => isAcceptedDay(day, today));
  const day = [today, ...seen].toSorted().at(-1) ?? today;
  const asMuch = checkResults.slice(checkResults.indexOf(result));
  if (asMuch.some((one) => checks[one].includes(day))) return checks;
  return { ...checks, [result]: latest([...checks[result], day]) };
}

/** Every check of both sides. So both devices stand where one would stand that had made all of them. */
export function joinChecks(one: LineChecks, other: LineChecks): LineChecks {
  return {
    before: earliestOfEachStep(one.before, other.before),
    ...daysByResult((result) => latest([...one[result], ...other[result]])),
  };
}

/** One list for each result, so that whoever takes a line apart forgets none. */
export function daysByResult(
  daysOf: (result: CheckResult) => readonly Day[],
): Readonly<Record<CheckResult, readonly Day[]>> {
  return {
    unsaid: daysOf("unsaid"),
    passed: daysOf("passed"),
    unsure: daysOf("unsure"),
    failed: daysOf("failed"),
  };
}

/**
 * Where the line stands today, or `undefined` when nothing is known of it. Each day counts by its heaviest check. The first
 * check of a new line leaves it at 0, whatever it says, and plans its return for the next day. A line that counted as
 * known `before` goes on from there.
 *
 * - `passed` moves the line up by one from its planned day on. Reaching step 1, 2, 3 or 4 plans the next return 3, 8, 21
 *   or 55 days later, and step 5 always 55. Before the planned day it changes neither the step nor that day.
 * - `unsure` keeps the step, and the line is due on the next day.
 * - `failed` leads back to step 1, or stays below it, and the line is due on the next day.
 * - `unsaid` changes neither the step nor the planned day, but the line is due at once, because the next visit can be on
 *   the same day. So is a new line, and one that was not due yet.
 *
 * A check that is dated later than tomorrow was made under a wrong clock, and does not count yet.
 */
export function standingOf(checks: LineChecks | undefined, today: Day): Standing | undefined {
  if (checks === undefined) return undefined;
  const known = acceptedChecks(checks, today);
  const results = new Map<Day, CheckResult>(
    checkResults.flatMap((result) => known[result].map((day) => [day, result] as const)),
  );
  let plan: Plan | undefined;
  let hasFailed = false;
  for (const day of new Set(
    [...known.before.map((one) => one.day), ...results.keys()].toSorted(),
  )) {
    for (const before of known.before) {
      const counts = before.day === day && !hasFailed && before.steps > (plan?.steps ?? -1);
      if (counts) plan = planFrom(before.steps, numberOf(day));
    }
    const result = results.get(day);
    if (result === undefined) continue;
    hasFailed ||= result === "failed";
    plan = planAfter(plan, result, numberOf(day));
  }
  return plan && { steps: plan.steps, dueOn: dayOf(plan.dueOn) };
}

/**
 * The lines that are due. Who waits longest comes first, and those that were only met come behind all that were checked,
 * because nobody planned their return. After seven days away or more the strongest lines come first.
 */
export function inOrderOfReturn<Line extends ReturningLine>(
  lines: readonly Line[],
  today: Day,
  daysAway: number,
): readonly Line[] {
  const isLongAway = daysAway >= 7;
  return lines
    .filter(({ dueOn }) => dueOn <= today)
    .toSorted(
      (one, other) =>
        (isLongAway ? other.steps - one.steps : 0) ||
        Number(other.isChecked) - Number(one.isChecked) ||
        compare(one.dueOn, other.dueOn) ||
        compare(one.id, other.id),
    );
}

interface Plan {
  readonly steps: LineSteps;
  readonly risesFrom: number;
  readonly dueOn: number;
}

const noChecks: LineChecks = { before: [], ...daysByResult(() => []) };

const daysToNextReturn = { 0: 1, 1: 3, 2: 8, 3: 21, 4: 55, 5: 55 } as const satisfies Record<
  LineSteps,
  number
>;
const stepAfter = { 0: 1, 1: 2, 2: 3, 3: 4, 4: 5, 5: 5 } as const satisfies Record<
  LineSteps,
  LineSteps
>;

function planFrom(steps: LineSteps, day: number): Plan {
  const risesFrom = day + daysToNextReturn[steps];
  return { steps, risesFrom, dueOn: risesFrom };
}

function planAfter(plan: Plan | undefined, result: CheckResult, day: number): Plan {
  const known = plan ?? planFrom(0, day);
  if (result === "unsaid") return { ...known, dueOn: Math.min(known.dueOn, day) };
  if (plan === undefined) return known;
  switch (result) {
    case "failed":
      return { steps: plan.steps === 0 ? 0 : 1, risesFrom: day + 1, dueOn: day + 1 };
    case "unsure":
      return { ...plan, dueOn: day + 1 };
    case "passed":
      return day < plan.risesFrom
        ? { ...plan, dueOn: plan.risesFrom }
        : planFrom(stepAfter[plan.steps], day);
  }
}

function acceptedChecks(checks: LineChecks, today: Day): LineChecks {
  const isAccepted = (day: Day) => isAcceptedDay(day, today);
  return {
    before: checks.before.filter(({ day }) => isAccepted(day)),
    ...daysByResult((result) => checks[result].filter(isAccepted)),
  };
}

function earliestOfEachStep(
  one: readonly KnownBefore[],
  other: readonly KnownBefore[],
): readonly KnownBefore[] {
  const inOrder = [...one, ...other].toSorted((a, b) => a.steps - b.steps || compare(a.day, b.day));
  return inOrder.filter(({ steps }, index) => steps !== inOrder[index - 1]?.steps);
}

function checkDays(checks: LineChecks): readonly Day[] {
  return checkResults.flatMap((result) => checks[result]);
}

function latest(days: readonly Day[]): readonly Day[] {
  return [...new Set(days)].toSorted().slice(-maxKeptChecks);
}

function numberOf(day: Day): number {
  return Date.parse(day) / dayLength;
}

function dayOf(number: number): Day {
  return new Date(number * dayLength).toISOString().slice(0, 10);
}

function compare(one: string, other: string): number {
  if (one === other) return 0;
  return one < other ? -1 : 1;
}

const dayLength = 86_400_000;
