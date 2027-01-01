/** A day of the Learner by the clock and the time zone of the device, such as `2026-12-26`. */
export type Day = string;

/** What an area of a browser had counted before it kept each day. It is written once and never changes. */
export interface DaysBefore {
  readonly count: number;
  /** `null` when the line was met before anybody kept days. */
  readonly last: Day | null;
}

/** On which days the Learner met one line. */
export interface MetLine {
  /** Each day once, the earliest first, and at most the latest `maxKeptDays`. */
  readonly days: readonly Day[];
  /** By the random name of the area. Two of them can hold the same days, so they are never added up. */
  readonly before: ReadonlyMap<string, DaysBefore>;
}

/** So many days of a line are kept. `oldLines` asks only which lines were met on the fewest. */
export const maxKeptDays = 30;

/** All days of both sides. A day that both have counts once. */
export function joinMetLines(one: MetLine, other: MetLine): MetLine {
  const before = new Map(one.before);
  for (const [area, days] of other.before) {
    const known = before.get(area);
    before.set(area, known === undefined ? days : largerOf(known, days));
  }
  return { days: latest([...one.days, ...other.days]), before };
}

/** What an area writes once for a line that it counted before. A last day from a wrong clock becomes `today`. */
export function daysBefore(count: number, last: Day | null, today: Day): DaysBefore {
  return { count, last: last === null || isAcceptedDay(last, today) ? last : today };
}

/**
 * On how many days a line was met. An old count knows only its last day, so of several counts the one that
 * gives the most wins, together with each kept day after it. Days on two devices before that can count too few.
 */
export function countMetDays({ days, before }: MetLine): number {
  const olds = [...before.values()];
  const known = [...new Set([...days, ...olds.flatMap(({ last }) => last ?? [])])];
  const totals = olds.map(
    ({ count, last }) => count + known.filter((day) => day > (last ?? "")).length,
  );
  return Math.max(known.length, ...totals);
}

/**
 * What of it was met before a day. Of an old count nobody knows the single days. When it goes on after that day, as many
 * are left as must have come before, and without its last day nobody can say.
 */
export function metBefore({ days, before }: MetLine, day: Day): MetLine {
  const known = [...days, ...[...before.values()].flatMap(({ last }) => last ?? [])];
  const lastKnown =
    known
      .filter((one) => one < day)
      .toSorted()
      .at(-1) ?? null;
  return {
    days: days.filter((one) => one < day),
    before: new Map(
      [...before].flatMap(([area, { count, last }]): readonly (readonly [string, DaysBefore])[] => {
        if (last === null) return [];
        if (last < day) return [[area, { count, last }]];
        return [[area, { count: count - daysFrom(day, last) - 1, last: lastKnown }]];
      }),
    ),
  };
}

/** The last day on which a line was met, or `undefined` when nobody kept one. */
export function lastMetDay({ days, before }: MetLine): Day | undefined {
  return [...days, ...[...before.values()].flatMap(({ last }) => last ?? [])].toSorted().at(-1);
}

/** The days that a clock can be right about. The others go before anything is joined, so that none pushes a real one out. */
export function acceptedDays(days: readonly Day[], today: Day): readonly Day[] {
  return latest(days.filter((day) => isAcceptedDay(day, today)));
}

/** Whether a day is not after tomorrow. After a flight to the west, tomorrow is a day that the Learner has seen. */
export function isAcceptedDay(day: Day, today: Day): boolean {
  return day <= today || day <= dayAfter(today);
}

function latest(days: readonly Day[]): readonly Day[] {
  return [...new Set(days)].toSorted().slice(-maxKeptDays);
}

function largerOf(one: DaysBefore, other: DaysBefore): DaysBefore {
  if (one.count !== other.count) return one.count > other.count ? one : other;
  return (one.last ?? "") >= (other.last ?? "") ? one : other;
}

function daysFrom(one: Day, other: Day): number {
  return (Date.parse(other) - Date.parse(one)) / dayLength;
}

function dayAfter(day: Day): Day {
  return new Date(Date.parse(`${day}T00:00:00Z`) + dayLength).toISOString().slice(0, 10);
}

const dayLength = 86_400_000;
