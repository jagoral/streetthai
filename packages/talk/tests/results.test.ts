import type { CheckResult } from "@streetthai/progress";
import { describe, expect, test } from "vitest";
import {
  afterMissedInTalk,
  afterMove,
  momentNow,
  settleFacts,
  startEvening,
  startOneMore,
  type Move,
  type SpeakMoment,
} from "../index.ts";
import {
  chanceOf,
  day,
  goodLearner,
  memoryOf,
  of,
  recordBefore,
  shortWorld,
  visit,
  type Learner,
} from "./world.ts";

interface Way {
  readonly helps?: 1 | 2;
  readonly reads?: "because no sound played";
  readonly misses?: "a word";
  readonly says?: "nothing" | "too little, twice";
  readonly nods?: "once" | "and then tells them after all";
}

interface Where {
  readonly line?: string;
  readonly chance?: number;
  readonly isSilent?: boolean;
  readonly isNew?: boolean;
}

const englishStandsThere = "no-bag";
const onlyTheSituation = "stop-here";
const nearlyRight = "have-this-one";
const isWrong = 0.5;
const isRight = 0.1;

function turnTo(way: Way, { line = onlyTheSituation, isSilent = false }: Where): Learner {
  let helps = 0;
  let hasNodded = false;
  return (moment) => {
    if (moment.kind === "speak" && moment.line === line) {
      if (way.reads !== undefined && moment.cannotHear) return moment.cannotHear;
      if (moment.help && helps < (way.helps ?? 0)) {
        helps += 1;
        return moment.help;
      }
      if (way.nods !== undefined && !hasNodded) {
        hasNodded = true;
        return moment.letPass;
      }
      return spoken(moment, way, isSilent);
    }
    if (moment.kind === "line" && moment.clip.line === line) {
      if (way.misses !== undefined) return { ...moment.missed, word: 0 };
      if (way.nods === "and then tells them after all" && moment.tellAfterAll) {
        return moment.tellAfterAll;
      }
    }
    return isSilent && "cannotTalk" in moment ? moment.cannotTalk : goodLearner(moment);
  };
}

function spoken(moment: SpeakMoment, { says }: Way, isSilent: boolean): Move {
  if (isSilent || says === "nothing") return moment.cannotTalk;
  return { ...moment.said, ms: says === undefined ? 1200 : 100 };
}

function resultsOf(way: Way, where: Where = {}): readonly CheckResult[] {
  const { line = onlyTheSituation, chance = isWrong, isSilent = false } = where;
  const world = shortWorld({ memory: memoryOf({ [line]: 2 }, [line]) });
  const played = visit({ world, random: chanceOf(chance), isSilent }, turnTo(way, where));
  return played.record.owed.flatMap((fact) =>
    fact.kind === "line" && fact.line === line ? [fact.result] : [],
  );
}

describe("one turn gives one result", () => {
  test("passed without help and without a missed word", () => {
    for (const line of [englishStandsThere, onlyTheSituation, nearlyRight]) {
      expect(resultsOf({}, { line })).toEqual(["passed"]);
    }
  });

  test("the English is the first help, and the whole line is as much as not knowing it", () => {
    expect(resultsOf({ helps: 1 })).toEqual(["unsure"]);
    expect(resultsOf({ helps: 2 })).toEqual(["failed"]);
    expect(resultsOf({ helps: 1 }, { line: englishStandsThere })).toEqual(["failed"]);
  });

  test("a line that stood there because no sound played is unsure at best, and nobody asked for help", () => {
    const reads = "because no sound played";
    expect(resultsOf({ reads })).toEqual(["unsure"]);
    expect(resultsOf({ reads, helps: 1 })).toEqual(["unsure"]);
    expect(resultsOf({ reads, misses: "a word" })).toEqual(["unsure"]);
    expect(resultsOf({ reads, says: "nothing" })).toEqual(["unsaid"]);
    expect(resultsOf({ reads }, { isSilent: true })).toEqual(["unsure"]);
  });

  test("a missed word alone is unsure, and with help it is failed", () => {
    expect(resultsOf({ misses: "a word" })).toEqual(["unsure"]);
    expect(resultsOf({ misses: "a word", helps: 1 })).toEqual(["failed"]);
  });

  test("a line that wasn't said is no mistake, unless the whole line stood there", () => {
    for (const says of ["nothing", "too little, twice"] as const) {
      expect(resultsOf({ says })).toEqual(["unsaid"]);
      expect(resultsOf({ says, helps: 1 })).toEqual(["unsaid"]);
      expect(resultsOf({ says, helps: 2 })).toEqual(["failed"]);
    }
  });

  test("whoever lets a mistake pass didn't know the line, and telling them after all is unsure", () => {
    expect(resultsOf({ nods: "once" })).toEqual(["failed"]);
    expect(resultsOf({ nods: "once" }, { line: nearlyRight })).toEqual(["failed"]);
    expect(resultsOf({ nods: "and then tells them after all" }, { line: nearlyRight })).toEqual([
      "unsure",
    ]);
  });

  test("where they had it right, nodding is the answer, and nobody said the line", () => {
    const where = { line: nearlyRight, chance: isRight };
    expect(resultsOf({ nods: "once" }, where)).toEqual(["unsaid"]);
    expect(resultsOf({}, where)).toEqual(["passed"]);
  });
});

describe("whoever is never asked to speak", () => {
  const isSilent = true;
  test("passes without help, and is unsure after it", () => {
    expect(resultsOf({}, { isSilent })).toEqual(["passed"]);
    expect(resultsOf({}, { isSilent, line: englishStandsThere })).toEqual(["passed"]);
    expect(resultsOf({ helps: 1 }, { isSilent })).toEqual(["unsure"]);
    const isRightThere = { isSilent, line: nearlyRight, chance: isRight };
    expect(resultsOf({ nods: "once" }, isRightThere)).toEqual(["passed"]);
    expect(resultsOf({ nods: "once", helps: 1 }, isRightThere)).toEqual(["unsure"]);
  });

  test("never has a line that wasn't said, because then every line would come every day", () => {
    const world = shortWorld({ memory: memoryOf({ hello: 1, "no-bag": 0 }, ["hello", "no-bag"]) });
    const played = visit({ world, isSilent, minutes: 6 }, turnTo({}, { isSilent }));
    const results = played.record.owed.flatMap((one) => (one.kind === "line" ? [one.result] : []));
    expect(results.length).toBeGreaterThan(3);
    expect(results).not.toContain("unsaid");
    expect(of(played, "speak").every((moment) => moment.isSilent)).toBe(true);
  });
});

const firstFactOfNewLine = (learner: Learner) => {
  const played = visit({ world: shortWorld() }, learner);
  const line = of(played, "grow")[0]?.clip.line;
  return played.record.owed.find((fact) => fact.kind === "line" && fact.line === line);
};

test("the first time of a new line is never passed, because the line stood there", () => {
  expect(firstFactOfNewLine(goodLearner)).toMatchObject({ result: "unsure" });
  expect(
    firstFactOfNewLine((moment) =>
      moment.kind === "grow" ? moment.cannotTalk : goodLearner(moment),
    ),
  ).toMatchObject({ result: "unsure" });
});

const speaks = (steps: number, learner: Learner = goodLearner) => {
  const world = shortWorld({ memory: memoryOf({ [onlyTheSituation]: steps }, [onlyTheSituation]) });
  return of(visit({ world }, learner), "line").find(({ clip }) => clip.line === onlyTheSituation);
};

test("only a weak line or one that went badly shows its page with the tones", () => {
  const withHelp = turnTo({ helps: 1 }, {});
  expect([speaks(1), speaks(2), speaks(2, withHelp)].map((one) => one?.asksForMissed)).toEqual([
    true,
    false,
    true,
  ]);
});

const afterWay = (way: Way) => {
  const line = speaks(1, turnTo(way, {}));
  return [line?.turned, line?.wentWell, line?.asksForMissed];
};

test("the page knows whether the line was said, and nobody is asked about the words of one that wasn't", () => {
  expect(afterWay({})).toEqual(["said", true, true]);
  expect(afterWay({ says: "nothing" })).toEqual(["unsaid", false, false]);
  expect(afterWay({ nods: "once" })).toEqual(["nodded", false, false]);
});

test("a word missed in “Hear it all once more” makes its line unsure", () => {
  const record = afterMissedInTalk(recordBefore(9), "delicious", day);
  expect(record.owed).toEqual([
    { kind: "line", line: "delicious", result: "unsure", id: 101, day },
  ]);
});

test("a fact stays owed until it is written, and has the day of its move", () => {
  const world = shortWorld({ memory: memoryOf({ "no-bag": 1 }, ["no-bag"]) });
  let record = startEvening({ record: recordBefore(5), world, minutes: 3, random: chanceOf(0.5) });
  while (!record.owed.some((fact) => fact.kind === "line" && fact.line === "no-bag")) {
    const moment = momentNow(record);
    const move = moment && goodLearner(moment);
    if (move === undefined) break;
    record = afterMove(record, move, "2027-03-02");
  }
  expect(record.owed).toContainEqual({
    kind: "line",
    line: "no-bag",
    result: "passed",
    id: expect.any(Number),
    day: "2027-03-02",
  });
  const { owed } = record;
  const evening = { kind: "evening", evening: 5, id: 999, day } as const;
  expect(settleFacts({ ...record, owed: [...owed, evening] }, owed).owed).toEqual([evening]);
});

test("each moment of an Evening names it, and one more talk has none", () => {
  const world = shortWorld();
  const random = chanceOf(isWrong);
  const options = { record: recordBefore(world.evening), world, minutes: 3, random } as const;
  expect(momentNow(startEvening(options))?.evening).toBe(world.evening);
  expect(momentNow(startOneMore(options))?.evening).toBeUndefined();
});
