import { describe, expect, test } from "vitest";
import {
  momentNow,
  afterMove,
  parseTalkRecord,
  settleFacts,
  startEvening,
  type Minutes,
  type Moment,
  type Move,
} from "../index.ts";
import { street } from "../street.ts";
import { keepLines, seeded } from "./learners.ts";
import { mostMoments, movesOf } from "./moves.ts";
import { publishedLibrary, remembering, withCoreLines } from "./real-library.ts";
import { dayAfter, worldOf } from "./world.ts";

const library = remembering(withCoreLines(publishedLibrary()));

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
