import {
  array,
  assert,
  boolean,
  constantFrom,
  dictionary,
  integer,
  nat,
  property,
  record as recordOf,
  type Arbitrary,
} from "fast-check";
import { describe, expect, test } from "vitest";
import {
  afterMove,
  linesIn,
  momentNow,
  parseTalkRecord,
  settleFacts,
  startEvening,
  startOneMore,
  type LineId,
  type Minutes,
  type Moment,
  type Move,
  type TalkRecord,
  type TalkWorld,
} from "../index.ts";
import { street } from "../street.ts";
import type { Scripts } from "../write.ts";
import { keepLines, seeded } from "./learners.ts";
import { publishedLibrary, remembering, withCoreLines } from "./real-library.ts";
import {
  allLines,
  dayAfter,
  libraryOf,
  memoryOf,
  of,
  recordBefore,
  voicesOf,
  worldOf,
  type Played,
} from "./world.ts";

const sizes: readonly Minutes[] = [1, 3, 6];
const mostMoments = 200;
const library = remembering(withCoreLines(publishedLibrary()));

function movesOf(moment: Moment): readonly Move[] {
  const spoken = (times: readonly number[]) =>
    "said" in moment ? times.map((ms) => ({ ...moment.said, ms })) : [];
  const changes = "change" in moment && moment.change !== undefined ? [moment.change] : [];
  switch (moment.kind) {
    case "story":
      return [moment.goOn];
    case "grow":
    case "say-after":
      return [moment.cannotTalk, ...spoken([0, 100, 5000]), ...changes];
    case "speak":
      return [
        moment.cannotTalk,
        ...spoken([0, 5000]),
        ...(moment.letPass === undefined ? [] : [moment.letPass]),
        ...(moment.help === undefined ? [] : [moment.help]),
        ...(moment.toChoose ?? []).map(({ press }) => press),
        ...changes,
      ];
    case "line":
      return [
        moment.goOn,
        { ...moment.missed, word: 1 },
        ...(moment.tellAfterAll === undefined ? [] : [moment.tellAfterAll]),
      ];
    case "choice":
      return moment.options.map(({ press }) => press);
    case "your-day":
      return [
        ...[...moment.pictures, ...moment.sentences].flatMap(({ press, kinds = [] }) => [
          press,
          ...kinds.map((kind) => kind.press),
        ]),
        moment.dontSay,
        ...(moment.notThisTime === undefined ? [] : [moment.notThisTime]),
        ...["", " my own soup "].flatMap((words) =>
          moment.own === undefined ? [] : [{ ...moment.own, words }],
        ),
      ];
    case "done":
      return [];
  }
}

interface Walk extends Played {
  readonly records: readonly TalkRecord[];
}

function walk(start: TalkRecord, chance: () => number, day: string): Walk {
  const moments: Moment[] = [];
  const records: TalkRecord[] = [];
  let record = start;
  while (moments.length < mostMoments) {
    const moment = momentNow(record);
    if (moment === undefined) break;
    moments.push(moment);
    records.push(record);
    const moves = movesOf(moment);
    const move = moves[Math.floor(chance() * moves.length)];
    if (move === undefined) break;
    record = afterMove(record, move, day);
  }
  return { record, moments, records };
}

const visits = recordOf({
  evening: integer({ min: 1, max: 19 }),
  minutes: constantFrom(...sizes),
  seed: nat(),
  known: dictionary(constantFrom(...allLines), integer({ min: 0, max: 5 }), {
    maxKeys: 60,
  }),
  due: array(constantFrom(...allLines), { maxLength: 20 }),
  silent: array(constantFrom(...allLines), { maxLength: 80 }),
  away: constantFrom(1, 2, 7, 21, 300),
  more: boolean(),
});
type Visit = typeof visits extends Arbitrary<infer One> ? One : never;

const teachesItsOwn = (evening: number) =>
  street.evenings.some(
    (one) =>
      one.evening === evening &&
      ("whole" in one ||
        "afterAway" in one ||
        one.firstTalk !== undefined ||
        one.teaches !== undefined),
  );

const linesOfStory = (evening: number): readonly LineId[] => {
  const onlyThis: Scripts = {
    ...street,
    evenings: street.evenings.filter((one) => one.evening === evening),
    between: [],
    bigTalks: [],
    smallTalks: [],
    dayQuestions: [],
    exchanges: [],
    errands: [],
    comebacks: [],
    beliefs: {},
    anywhere: {},
  };
  return linesIn(onlyThis).flatMap(({ line, by }) => (by === "learner" ? [line] : []));
};

const plays = (one: Visit) => {
  const missing = new Set(one.silent);
  return (line: LineId) => !missing.has(line);
};

function worldFor(one: Visit): TalkWorld {
  return worldOf({
    evening: one.evening,
    day: dayAfter(one.away - 1),
    memory: memoryOf(one.known, [...new Set(one.due)]),
    library: libraryOf(plays(one)),
  });
}

const started = new Map<string, TalkRecord>();

/** The properties of one seed get the same visits, and the same visit always starts alike. */
function startOf(one: Visit, world: TalkWorld): TalkRecord {
  const key = JSON.stringify(one);
  const start = one.more ? startOneMore : startEvening;
  const record =
    started.get(key) ??
    start({
      record: recordBefore(one.evening),
      world,
      minutes: one.minutes,
      random: seeded(one.seed),
    });
  started.set(key, record);
  return record;
}

const runs = { seed: 20_270_102, numRuns: 300 } as const;
const old = (line: LineId): LineId => line.replace(/-\d$/, "");

function kept({ moments }: Played): readonly Moment[] {
  return moments.reduce<readonly Moment[]>((before, moment) => {
    const first = before.findIndex(
      (one) =>
        one.kind === "your-day" &&
        moment.kind === "your-day" &&
        one.questionId === moment.questionId,
    );
    return [...(first === -1 ? before : before.slice(0, first)), moment];
  }, []);
}

function turnsOf(moments: readonly Moment[]): readonly string[] {
  return moments.flatMap((moment) => {
    if (moment.kind === "line") return [];
    if (!("isSecondTry" in moment)) return [`(${moment.kind})`];
    if (moment.isSecondTry) return [];
    if (moment.kind === "speak") return moment.helped === "none" ? [moment.line] : [];
    if (moment.kind === "grow") return [moment.clip.line];
    return moment.missedWord === undefined ? [moment.clip?.line ?? "(own word)"] : [];
  });
}

describe("a random visit", () => {
  test("always ends, and no new line comes twice, or right after itself", () => {
    assert(
      property(visits, (one) => {
        const world = worldFor(one);
        const played = walk(startOf(one, world), seeded(one.seed), world.day);
        const last = played.moments.at(-1);
        const moments = kept(played);
        const turns = turnsOf(moments);
        const grown = of({ moments }, "grow").flatMap(({ clip, isSecondTry }) =>
          isSecondTry ? [] : [clip.line],
        );
        const ofStory = one.more ? [] : linesOfStory(one.evening);
        const atOnce = turns.filter(
          (line, index) => line === turns[index - 1] && !ofStory.includes(line),
        );
        expect(last?.kind).toBe("done");
        expect(new Set(grown).size).toBe(grown.length);
        expect(grown.filter((line) => atOnce.includes(line))).toEqual([]);
      }),
      runs,
    );
  });

  test("keeps its length, and names only lines that can be played", () => {
    assert(
      property(visits, (one) => {
        const world = worldFor(one);
        const played = walk(startOf(one, world), seeded(one.seed), world.day);
        const beliefs = of(played, "speak").filter(
          ({ belief, letPass, isSecondTry, helped }) =>
            belief !== undefined && letPass !== undefined && !isSecondTry && helped === "none",
        );
        const grown = new Set(of({ moments: kept(played) }, "grow").map(({ clip }) => clip.line));
        const isFree = !one.more && teachesItsOwn(one.evening);
        expect(beliefs.length).toBeLessThanOrEqual({ 1: 1, 3: 2, 6: 3 }[one.minutes]);
        expect(isFree || grown.size <= { 1: 1, 3: 1, 6: 2 }[one.minutes]).toBe(true);
        const heard = played.moments.flatMap((moment) => [
          ...moment.told.flatMap((told) => (told.is === "voice" ? [told.clip.line] : [])),
          ...("clip" in moment && moment.clip !== undefined ? [moment.clip.line] : []),
          ...("belief" in moment && moment.belief !== undefined ? [moment.belief.clip.line] : []),
          ...(moment.kind === "speak"
            ? [moment.line, ...(moment.toChoose ?? []).map(({ clip }) => clip.line)]
            : []),
        ]);
        expect(heard.filter((line) => one.silent.includes(old(line)))).toEqual([]);
      }),
      runs,
    );
  });

  test("gives the same rest when it goes on from any moment, also out of the store", () => {
    assert(
      property(visits, nat(), (one, cut) => {
        const world = worldFor(one);
        const whole = walk(startOf(one, world), seeded(one.seed), world.day);
        const at = cut % whole.records.length;
        const stored = parseTalkRecord(JSON.stringify(whole.records[at]));
        const chance = seeded(one.seed);
        for (let skipped = 0; skipped < at; skipped += 1) chance();
        const rest = walk(stored, chance, world.day);
        expect(rest.moments).toEqual(whole.moments.slice(at));
        expect(rest.record).toEqual(whole.record);
      }),
      runs,
    );
  });

  test("takes each move once: a second tap, or one from another tab, changes nothing", () => {
    assert(
      property(visits, (one) => {
        const world = worldFor(one);
        const { records, moments } = walk(startOf(one, world), seeded(one.seed), world.day);
        for (const [index, record] of records.entries()) {
          const late = moments[index - 1];
          const stale = late === undefined || late.at === moments[index]?.at ? [] : movesOf(late);
          for (const move of stale) expect(afterMove(record, move, world.day)).toBe(record);
        }
      }),
      { ...runs, numRuns: 60 },
    );
  });

  test("gives every line fact a day, an id of its own and a line that the Learner had", () => {
    assert(
      property(visits, (one) => {
        const world = worldFor(one);
        const { record, moments } = walk(startOf(one, world), seeded(one.seed), world.day);
        const shown = new Set([
          ...voicesOf({ moments }).map(({ clip }) => clip.line),
          ...of({ moments }, "grow").map(({ clip }) => clip.line),
          ...of({ moments }, "line").map(({ clip }) => clip.line),
          ...of({ moments }, "say-after").flatMap(({ clip }) => clip?.line ?? []),
        ]);
        const facts = record.owed;
        const unknown = facts.flatMap((fact) =>
          fact.kind === "line" && !shown.has(fact.line) ? [fact.line] : [],
        );
        expect(new Set(facts.map(({ id }) => id)).size).toBe(facts.length);
        expect(facts.every(({ day }) => day === world.day)).toBe(true);
        expect(unknown).toEqual([]);
      }),
      runs,
    );
  });
});

interface Habit {
  readonly minutes: Minutes;
  readonly day: (visit: number) => number;
  readonly move: (moment: Moment, chance: () => number) => Move | undefined;
}

const any = (moment: Moment, chance: () => number): Move | undefined => {
  const moves = movesOf(moment);
  return moves[Math.floor(chance() * moves.length)];
};
const wayOn = (moment: Moment): Move | undefined => movesOf(moment).at(0);
const daily = (visit: number) => visit;

const habits: Readonly<Record<string, Habit>> = {
  "can never talk": { minutes: 3, day: daily, move: wayOn },
  "takes one minute each time": { minutes: 1, day: daily, move: any },
  "takes six minutes each time": { minutes: 6, day: daily, move: any },
  "comes once in ten days": { minutes: 3, day: (visit) => visit * 10, move: any },
  "comes three times a day": { minutes: 3, day: (visit) => Math.floor(visit / 3), move: any },
  "has a clock that jumps": { minutes: 3, day: (visit) => visit + (visit % 7) * 40, move: any },
};

describe("a hundred visits", () => {
  test.each(Object.entries(habits))("of somebody who %s", (_name, habit) => {
    const chance = seeded(7);
    const memory = keepLines();
    const held = new Set<string>();
    let record = parseTalkRecord(null);
    let evening = 1;
    for (let visit = 0; visit < 100; visit += 1) {
      const on = habit.day(visit);
      const day = dayAfter(on);
      const world = { ...worldOf({ evening, day, held, library }), memory: memory.on(on) };
      record = startEvening({ record, world, minutes: habit.minutes, random: chance });
      let moment = momentNow(record);
      for (let count = 0; moment !== undefined && moment.kind !== "done"; count += 1) {
        expect(count).toBeLessThan(mostMoments);
        const move = habit.move(moment, chance);
        if (move === undefined) break;
        record = afterMove(record, move, day);
        moment = momentNow(record);
      }
      expect(moment?.kind).toBe("done");
      for (const fact of record.owed) {
        if (fact.kind === "line") memory.record(fact.line, fact.result, on);
        if (fact.kind === "evening") evening = fact.evening + 1;
        if (fact.kind === "big-talk") held.add(fact.talk);
      }
      record = settleFacts(parseTalkRecord(JSON.stringify(record)), record.owed);
      expect(record.owed).toEqual([]);
    }
    expect(evening).toBe(street.evenings.length + 1);
    expect(JSON.stringify(record).length).toBeLessThan(120_000);
  });
});
