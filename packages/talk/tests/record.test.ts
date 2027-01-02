import { addCheck, type LineChecks } from "@streetthai/progress";
import { expect, test } from "vitest";
import leftVisits from "./left-visits.json";
import {
  afterMove,
  momentNow,
  parseTalkRecord,
  settleFacts,
  startEvening,
  startOneMore,
  talkToday,
  withSilence,
  type LineId,
  type Moment,
  type Move,
  type TalkRecord,
} from "../index.ts";
import {
  chanceOf,
  dayAfter,
  goodLearner,
  memoryOf,
  newRecord,
  play,
  recordBefore,
  shortWorld,
  textOf,
  turnsOf,
  visit,
  type Learner,
} from "./world.ts";

const world = shortWorld({
  memory: memoryOf({ hello: 1, "stop-here": 2 }, ["hello", "stop-here"]),
});
const start = (record: TalkRecord = recordBefore(5), changes: Partial<typeof world> = {}) =>
  startEvening({ record, world: { ...world, ...changes }, minutes: 3, random: chanceOf(0.5) });

function movesOf(record: TalkRecord): readonly Move[] {
  const moves: Move[] = [];
  play(record, (moment) => {
    const move = goodLearner(moment);
    if (move !== undefined) moves.push(move);
    return move;
  });
  return moves;
}

function writtenWith(crashes: (write: number) => boolean) {
  const lines = new Map<LineId, LineChecks>();
  const evenings = new Set<number>();
  let stored = JSON.stringify(start());
  let writes = 0;
  for (;;) {
    const record = parseTalkRecord(stored);
    for (const fact of record.owed) {
      if (fact.kind === "line") {
        lines.set(fact.line, addCheck(lines.get(fact.line), fact.result, fact.day));
      }
      if (fact.kind === "evening") evenings.add(fact.evening);
    }
    const settled = crashes(writes) ? record : settleFacts(record, record.owed);
    writes += 1;
    const moment = momentNow(settled);
    const move = moment && goodLearner(moment);
    if (move === undefined) return { lines, evenings, writes };
    stored = JSON.stringify(afterMove(settled, move, world.day));
  }
}

test("an empty phone and broken text give an empty record", () => {
  for (const text of [null, "", "{", "[]", "null", '{"version":2}', '{"version":1,"count":-1}']) {
    expect(parseTalkRecord(text)).toEqual(newRecord);
    expect(momentNow(parseTalkRecord(text))).toBeUndefined();
  }
});

test("a record survives the phone at every moment", () => {
  let record = start();
  for (const move of movesOf(record)) {
    expect(parseTalkRecord(JSON.stringify(record))).toEqual(record);
    record = afterMove(record, move, world.day);
  }
  expect(parseTalkRecord(JSON.stringify(record))).toEqual(record);
});

test("a crash between the two writes loses no fact, and counts none twice", () => {
  const calm = writtenWith(() => false);
  expect(calm.lines.size).toBeGreaterThan(2);
  expect(calm.evenings).toEqual(new Set([5]));
  for (let crash = 0; crash < calm.writes; crash += 1) {
    expect(writtenWith((write) => write === crash)).toEqual(calm);
  }
  expect(writtenWith((write) => write < calm.writes - 1)).toEqual(calm);
});

test("a visit that another version planned is dropped, and what is owed and told stays", () => {
  const { record } = visit({ world });
  const other = { ...record, visit: { ...record.visit, version: 99 } };
  expect(parseTalkRecord(JSON.stringify(other))).toEqual({ ...record, visit: null });
});

const kindsOfTurns = [
  "after-all",
  "choice",
  "closing",
  "day",
  "errand",
  "exchange",
  "go",
  "held",
  "line",
  "mark",
  "misheard",
  "once-more",
  "open",
  "own-word",
  "place",
  "plate",
  "remember",
  "story",
  "voice",
  "ways",
  "words",
];

test("every visit that waits on a phone plays to its end as before, or its version has to go up", () => {
  const left = leftVisits.map(({ stored, then }) => {
    const record = parseTalkRecord(stored);
    const played = play(record);
    expect([...textOf(played), ...turnsOf(played)]).toEqual(then);
    return momentNow(record);
  });
  expect(new Set(left.map((moment) => moment?.kind))).toEqual(
    new Set([
      "story",
      "grow",
      "say-after",
      "speak",
      "line",
      "choice",
      "your-day",
      "done",
    ] satisfies readonly Moment["kind"][]),
  );
  expect(left.some((moment) => moment?.kind === "speak" && moment.belief !== undefined)).toBe(true);
  const turns = leftVisits.flatMap(({ stored }) =>
    [...stored.matchAll(/"is":"([a-z-]+)"/g)].map(([, kind = ""]) => kind),
  );
  expect(kindsOfTurns.filter((kind) => !turns.includes(kind))).toEqual([]);
});

test("a visit that can't be shown any more is dropped, and never stops the app", () => {
  const { record } = visit({ world }, (moment) =>
    moment.kind === "speak" ? undefined : goodLearner(moment),
  );
  for (const now of [{ kind: "dance" }, { kind: "speak" }, { kind: "line", state: {} }]) {
    const broken = { ...record, visit: { ...record.visit, now } };
    expect(parseTalkRecord(JSON.stringify(broken))).toEqual({ ...record, visit: null });
  }
});

test("one broken field of what the street knows loses only itself, and one broken fact too", () => {
  const { record } = visit({ world });
  const broken = {
    ...record,
    owed: [{ kind: "line", id: "x" }, ...record.owed],
    street: { ...record.street, met: 5, lastDay: "yesterday" },
  };
  expect(parseTalkRecord(JSON.stringify(broken))).toEqual({
    ...record,
    street: { ...record.street, met: [], lastDay: null },
  });
});

test("a second tap and a move of another tab change nothing", () => {
  const record = start();
  const [first, second] = movesOf(record);
  if (first === undefined || second === undefined) throw new Error("The visit ended at once.");
  const next = afterMove(record, first, world.day);
  expect(afterMove(next, first, world.day)).toBe(next);
  expect(afterMove(record, second, world.day)).toBe(record);
  expect(afterMove(next, { at: second.at, does: "help-none" }, world.day)).toBe(next);
});

test("taking help keeps the turn, and a second tap on it changes nothing", () => {
  const { record, moments } = play(start(), (moment) =>
    moment.kind === "speak" && !moment.showsMeaning ? undefined : goodLearner(moment),
  );
  const moment = moments.at(-1);
  if (moment?.kind !== "speak" || moment.help === undefined) throw new Error("Nobody spoke.");
  const { help: first, cannotHear: _, toChoose, ...rest } = moment;
  const helped = afterMove(record, first, world.day);
  const second = { ...first, does: "help-whole" } as const;
  const asks = "Tell him:";
  expect(momentNow(helped)).toEqual({ ...moment, asks, helped: "meaning", help: second });
  expect(afterMove(helped, first, world.day)).toBe(helped);
  const told = afterMove(helped, second, world.day);
  expect(toChoose).toHaveLength(2);
  expect(momentNow(told)).toEqual({ ...rest, asks, helped: "whole" });
  expect(afterMove(told, second, world.day)).toBe(told);
});

test("starting twice, or coming back tomorrow, goes on where the Learner left", () => {
  const record = start();
  const [first] = movesOf(record);
  if (first === undefined) throw new Error("The visit ended at once.");
  const left = afterMove(record, first, world.day);
  expect(start(left)).toBe(left);
  expect(start(left, { day: dayAfter(6) })).toBe(left);
  expect(talkToday(left, { ...world, day: dayAfter(1) }).state).toBe("left");
});

test("whoever never wants to speak from now on does so in the same visit, and what they said stays", () => {
  const { record } = play(start(), (moment) =>
    moment.kind === "speak" ? undefined : goodLearner(moment),
  );
  const quiet = withSilence(record, true);
  expect(momentNow(record)).toMatchObject({ kind: "speak", isSilent: false });
  expect(momentNow(quiet)).toMatchObject({ kind: "speak", isSilent: true });
  expect({ ...quiet, visit: null }).toEqual({ ...record, visit: null });
  expect(withSilence(quiet, true)).toBe(quiet);
  expect(withSilence(quiet, false)).toEqual(record);
  expect(withSilence(newRecord, true)).toBe(newRecord);
});

test("the Learner can also begin an Evening again that they left, and what they said still counts", () => {
  let record = start();
  while (record.owed.length === 0) {
    const moment = momentNow(record);
    const move = moment && goodLearner(moment);
    if (move === undefined) throw new Error("The visit ended before anything counted.");
    record = afterMove(record, move, world.day);
  }
  const anew = startEvening({
    record,
    world,
    minutes: 3,
    random: chanceOf(0.5),
    isAnew: true,
  });
  expect(textOf(play(anew))[0]).toBe(textOf(play(start()))[0]);
  expect(anew.visit?.evening).toBe(5);
  expect(anew.owed).toEqual(record.owed);
});

test("after a week, or when another device has done the Evening, the visit is planned anew", () => {
  const left = start();
  expect(start(left, { day: dayAfter(7) })).not.toBe(left);
  expect(start(left, { evening: 6 })).not.toBe(left);
});

test("whoever changes their voice starts the Evening anew, and no line is said in the old one", () => {
  const left = start();
  const anew = start(left, { voice: "male" });
  expect(anew.visit?.voice).toBe("male");
  expect(talkToday(left, { ...world, voice: "male" }).state).toBe("ready");
  const more = { record: recordBefore(5), world, minutes: 3, random: chanceOf(0.5) } as const;
  const leftMore = startOneMore(more);
  expect(startOneMore({ ...more, record: leftMore })).toBe(leftMore);
  const other = startOneMore({ ...more, record: leftMore, world: { ...world, voice: "male" } });
  expect(other.visit?.voice).toBe("male");
});

const saysOneLine: Learner = (moment) => (moment.kind === "line" ? undefined : goodLearner(moment));

test("a line counts for the day on which it was said, also when the Learner left before they went on", () => {
  const { record: left, moments } = play(start(), saysOneLine);
  const said = moments.at(-1);
  if (said?.kind !== "line") throw new Error("Nobody said a line.");
  expect(left.owed.filter(({ kind }) => kind === "line")).toEqual([]);
  const fact = { kind: "line", line: said.clip.line, result: "unsure", day: world.day };
  const nextDays = { day: dayAfter(3) };
  const anew = startEvening({
    record: left,
    world: { ...world, ...nextDays },
    minutes: 3,
    random: chanceOf(0.5),
    isAnew: true,
  });
  for (const record of [
    afterMove(left, said.goOn, dayAfter(3)),
    anew,
    start(left, { day: dayAfter(8) }),
    start(left, { evening: 6 }),
  ]) {
    expect(record.owed).toContainEqual(expect.objectContaining(fact));
    expect(record.owed.filter((one) => one.kind === "line" && one.line === fact.line)).toHaveLength(
      1,
    );
  }
});

test("a world from before the Evening was written brings it no second time", () => {
  const { record } = visit({ world });
  const written = settleFacts(record, record.owed);
  expect(talkToday(written, world).open?.question).toBe("Question 5?");
  expect(textOf(play(start(written)))[0]).toBe("The answer of Evening 6.");
});

test("an Evening that waits in the record counts already, so nothing comes twice", () => {
  const { record } = visit({ world });
  const next = start(record, { day: dayAfter(1) });
  expect(textOf(play(next))[0]).toBe("The answer of Evening 6.");
  expect(talkToday(record, world).state).toBe("done");
});

test("the Evening counts as soon as its question shows, and nothing has to be tapped there", () => {
  const { record } = visit({ world });
  expect(momentNow(record)).toMatchObject({ kind: "done", question: "Question 5?" });
  expect(record.owed).toContainEqual(expect.objectContaining({ kind: "evening", evening: 5 }));
  expect(talkToday(record, world)).toMatchObject({
    state: "done",
    open: { question: "Question 5?" },
  });
});

test("a clock that goes back breaks nothing", () => {
  const { record } = visit({ world });
  const earlier = start({ ...record, owed: [] }, { day: dayAfter(-40), evening: 6 });
  const played = play(earlier, goodLearner, dayAfter(-40));
  expect(played.moments.at(-1)?.kind).toBe("done");
  expect(played.record.street.lastDay).toBe(world.day);
});
