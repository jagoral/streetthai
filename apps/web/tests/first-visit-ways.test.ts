import { describe, expect, test } from "vitest";
import {
  afterEvent,
  comeBack,
  newLinesOf,
  startAfterOldApp,
  startVisit,
  taughtLines,
  visitSteps,
  withWhatCameAlong,
  type FirstVisit,
  type TaughtLine,
  type VisitEvent,
  type VisitFact,
  type VisitNow,
  type VisitStep,
} from "../src/features/first-visit/visit-run.ts";

const day = "2027-01-02";
const silentDay: VisitNow = { day, voice: undefined, isHeard: false };
const firstDay: VisitNow = { day, voice: undefined, isHeard: true };

const go: VisitEvent = { type: "go" };
const said: VisitEvent = { type: "turn", how: "said", help: "none" };
const helped: VisitEvent = { type: "turn", how: "said", help: "whole" };
const unsaid: VisitEvent = { type: "turn", how: "unsaid", help: "none" };
const ka: VisitEvent = { type: "polite-word", voice: "female" };
const krap: VisitEvent = { type: "polite-word", voice: "male" };
const tap = (choice: string): VisitEvent => ({ type: "choose", choice });

type Way = readonly (readonly [VisitStep, VisitEvent])[];

const soups = (hers: string, his: string, yours: string): Way => [
  ["your-word", go],
  ["her-order", tap(hers)],
  ["his-order", tap(his)],
  ["written", go],
  ["she-asks", tap(yours)],
  ["you-answered", go],
  ["before-talk", go],
];
const desk: Way = [
  ["say-hello", said],
  ["say-hello", go],
  ["find-not-yet", tap("yang")],
  ["say-not-yet", said],
  ["say-not-yet", go],
];
const ask: Way = [
  ["say-and-you", said],
  ["say-and-you", go],
];
const talk: Way = [
  ["hello", said],
  ["answer-her", said],
  ["has-she-eaten", tap("yes")],
  ["she-has", go],
  ["banana", tap("thank-you")],
  ["say-thanks", said],
  ["whole-talk", go],
];
const stairs: Way = [
  ["stairs", said],
  ["whole-answer", said],
  ["her-word", tap("banana")],
  ["was-it-good", said],
  ["go-inside", go],
];

const red = soups("mild", "spicy", "spicy");
const pale = soups("spicy", "mild", "mild");

interface Row {
  readonly name: string;
  readonly start: FirstVisit;
  readonly way: Way;
  readonly now?: VisitNow;
}

const ways: readonly Row[] = [
  {
    name: "the red soup with kâ",
    start: startVisit("spicy", day),
    way: [
      ...red,
      ["polite-word", ka],
      ...desk,
      ["falls-or-rises", tap("rises")],
      ...ask,
      ...talk,
      ...stairs,
    ],
  },
  {
    name: "the pale soup with kráp, which never changes",
    start: startVisit("mild", day),
    way: [...pale, ["polite-word", krap], ...desk, ...ask, ...talk, ...stairs],
  },
  {
    name: "without sound nobody is asked whether a voice falls",
    start: startVisit("spicy", day),
    now: silentDay,
    way: [...red, ["polite-word", ka], ...desk, ...ask, ...talk, ...stairs],
  },
  {
    name: "every wrong tap once",
    start: startVisit("spicy", day),
    way: [
      ["your-word", go],
      ["her-order", tap("spicy")],
      ["her-order", tap("mild")],
      ["his-order", tap("mild")],
      ["his-order", tap("spicy")],
      ["written", go],
      ["she-asks", tap("mild")],
      ["she-asks", tap("spicy")],
      ["you-answered", go],
      ["before-talk", go],
      ["polite-word", ka],
      ["say-hello", said],
      ["say-hello", go],
      ["find-not-yet", tap("gin")],
      ["find-not-yet", tap("yang")],
      ["say-not-yet", said],
      ["say-not-yet", go],
      ["falls-or-rises", tap("falls")],
      ["falls-or-rises", tap("rises")],
      ...ask,
      ["hello", said],
      ["answer-her", said],
      ["has-she-eaten", tap("not-yet")],
      ["she-has", go],
      ["banana", tap("there-yet#1")],
      ["banana", tap("thank-you")],
      ["say-thanks", said],
      ["whole-talk", go],
      ["stairs", said],
      ["whole-answer", said],
      ["her-word", tap("soup")],
      ["her-word", go],
      ["was-it-good", said],
      ["go-inside", go],
    ],
  },
  {
    name: "the old app: only what is new",
    start: startAfterOldApp(knowing("hello", "there-yet#1", "thank-you"), day),
    now: { ...firstDay, voice: "female" },
    way: [
      ["before-talk", go],
      ["find-not-yet", tap("yang")],
      ["falls-or-rises", tap("rises")],
      ...ask,
      ["hello", said],
      ["answer-her", said],
      ["has-she-eaten", tap("yes")],
      ["she-has", go],
      ["thanks-from-memory", said],
      ["whole-talk", go],
      ["buy-soup", tap("mild")],
      ["stairs-by-ear", tap("mild")],
      ["whole-answer", said],
      ["her-word", tap("banana")],
      ["was-it-good", said],
      ["go-inside", go],
    ],
  },
  {
    name: "the old app: every line is known, and no polite word is stored",
    start: startAfterOldApp(() => true, day),
    way: [
      ["before-talk", go],
      ["polite-word", ka],
      ["hello", said],
      ["answer-her", said],
      ["has-she-eaten", tap("yes")],
      ["she-has", go],
      ["thanks-from-memory", said],
      ["whole-talk", go],
      ["buy-soup", tap("spicy")],
      ["stairs", said],
      ["her-word", tap("banana")],
      ["was-it-good", said],
      ["go-inside", go],
    ],
  },
  {
    name: "the old app: everything is new",
    start: startAfterOldApp(() => false, day),
    way: [
      ["before-talk", go],
      ["polite-word", krap],
      ...desk,
      ...ask,
      ...talk,
      ["buy-soup", tap("spicy")],
      ["stairs-by-ear", tap("spicy")],
      ["whole-answer", said],
      ["her-word", tap("banana")],
      ["was-it-good", said],
      ["go-inside", go],
    ],
  },
];

describe("every way through the first visit", () => {
  test.each(ways)("$name", ({ start, way, now = firstDay }) => {
    const { visit, steps, facts } = walk(start, way, now);

    expect(steps).toEqual(way.map(([step]) => step));
    expect(visit.step).toBe("done");
    expect(facts.filter(({ is }) => is === "talk-held")).toHaveLength(1);
    expect(facts.filter(({ is }) => is === "evening-done")).toHaveLength(1);
  });
});

describe("rules of the first visit", () => {
  test("rule 2: her order is never the Learner's, and his is never hers", () => {
    for (const [soup, hers] of [
      ["spicy", "mild"],
      ["mild", "spicy"],
    ] as const) {
      const her = { ...startVisit(soup, day), step: "her-order" } as const;
      expect(afterEvent(her, tap(hers), firstDay).visit.step).toBe("his-order");
      expect(afterEvent(her, tap(soup), firstDay).visit.step).toBe("her-order");
      const his = { ...her, step: "his-order" } as const;
      expect(afterEvent(his, tap(soup), firstDay).visit.step).toBe("written");
      expect(afterEvent(his, tap(hers), firstDay).visit.step).toBe("his-order");
    }
  });

  test("rule 4: one wrong tap is remembered until the words are shown", () => {
    const { visit } = walk(startVisit("spicy", day), red.slice(0, 1), firstDay);
    const missed = afterEvent(visit, tap("spicy"), firstDay).visit;
    const right = afterEvent(missed, tap("mild"), firstDay).visit;
    const written = afterEvent(right, tap("spicy"), firstDay).visit;

    expect(missed.wrong).toBe("spicy");
    expect(written).toMatchObject({ step: "written", wrong: null, hasMissed: true });
  });

  test("rule 5: who has a polite word is never asked for it", () => {
    for (const voice of ["female", "male"] as const) {
      const before = at("before-talk");
      expect(afterEvent(before, go, { ...firstDay, voice }).visit.step).toBe("say-hello");
      const old = startAfterOldApp(() => true, day);
      expect(afterEvent(old, go, { ...firstDay, voice }).visit.step).toBe("hello");
    }
  });

  test("rule 5: who signed in at that question has a word, and goes on", () => {
    expect(comeBack(at("polite-word"), { ...firstDay, voice: "male" }).step).toBe("say-hello");
    expect(comeBack(at("polite-word"), firstDay).step).toBe("polite-word");
  });

  test("rule 6: after Change it, the question about ká is there again", () => {
    const hello = afterEvent(at("polite-word"), krap, firstDay).visit;
    const change = afterEvent(hello, ka, { ...firstDay, voice: "male" });
    expect(change.facts).toEqual([{ is: "polite-word", voice: "female" }]);
    expect(change.visit.step).toBe("say-hello");

    const ready = { ...at("say-not-yet"), linesReady: ["hello", "there-yet#1"] } as const;
    const next = (voice: "male" | "female") =>
      afterEvent(ready, go, { ...firstDay, voice }).visit.step;
    expect(next("female")).toBe("falls-or-rises");
    expect(next("male")).toBe("say-and-you");
  });

  test("rule 9: a new line waits for Go on, and a talk does not", () => {
    for (const step of ["say-hello", "say-not-yet", "say-and-you"] as const) {
      expect(afterEvent(at(step), go, firstDay).visit.step).toBe(step);
      expect(afterEvent(at(step), said, firstDay).visit.step).toBe(step);
    }
    for (const step of ["hello", "answer-her", "say-thanks", "stairs", "whole-answer"] as const) {
      expect(afterEvent(at(step), said, firstDay).visit.step).not.toBe(step);
    }
  });

  test("rule 10: who can't talk here has said none of the six lines", () => {
    const quiet = ways[0]?.way.map(([step, event]) =>
      event.type === "turn" ? ([step, unsaid] as const) : ([step, event] as const),
    );
    const { visit, facts } = walk(startVisit("spicy", day), quiet ?? [], firstDay);

    expect(visit.said).toEqual([]);
    const lines = facts.flatMap((fact) => (fact.is === "line" ? [fact] : []));
    expect(new Set(lines.map(({ line }) => line))).toEqual(new Set(newLinesOf(visit)));
    expect(new Set(lines.map(({ result }) => result))).toEqual(new Set(["unsaid"]));
  });

  test("rule 11 and 21: the soup on the stairs leads to her question all the same", () => {
    const wrong = afterEvent(at("her-word"), tap("soup"), firstDay).visit;
    expect(wrong).toMatchObject({ step: "her-word", wrong: "soup" });
    expect(afterEvent(wrong, go, firstDay).visit.step).toBe("was-it-good");
  });

  test("rule 14: who left after Not yet goes on with And you", () => {
    const left = { ...at("say-not-yet"), linesReady: ["hello", "there-yet#1"] } as const;
    const now = { ...firstDay, voice: "female" } as const;
    expect(comeBack(left, now)).toMatchObject({ step: "falls-or-rises", hearsAgain: false });

    const later = { ...now, day: "2027-01-05" };
    const back = comeBack(left, later);
    expect(back).toMatchObject({ step: "falls-or-rises", hearsAgain: true, day: "2027-01-05" });
    expect(afterEvent(back, go, later).visit).toMatchObject({
      step: "falls-or-rises",
      hearsAgain: false,
    });
  });

  test("who left in the talk begins it again, and who left on the stairs stands there", () => {
    const now = { ...firstDay, voice: "female" } as const;
    const ready = ["hello", "there-yet#1", "and-you"] as const;
    const backFrom = (step: VisitStep) => comeBack({ ...at(step), linesReady: ready }, now).step;
    const inTalk = stepsFrom("hello", "thanks-from-memory");
    const onStairs = stepsFrom("stairs", "go-inside");
    const before = stepsFrom("your-word", "before-talk");
    expect(inTalk.map(backFrom)).toEqual(inTalk.map(() => "hello"));
    expect(onStairs.map(backFrom)).toEqual(onStairs.map(() => "stairs"));
    expect(before.map(backFrom)).toEqual(before);
    const asOld = {
      ...startAfterOldApp(() => false, day),
      soup: "mild",
      step: "her-word",
    } as const;
    expect(comeBack(asOld, now).step).toBe("stairs-by-ear");
  });

  test("who stored the end of a visit but not its evening gets its last button again", () => {
    const now = { ...firstDay, voice: "female" } as const;
    const back = comeBack(at("done"), now);
    expect(back.step).toBe("go-inside");
    expect(afterEvent(back, go, now)).toMatchObject({
      visit: { step: "done" },
      facts: [{ is: "evening-done" }],
    });
  });

  test("what came along with a sign-in is no longer new, and a line of this visit stays new", () => {
    const before = { hasLearned: true, knows: knowing("hello", "and-you") };
    const ready = { ...at("find-not-yet"), linesReady: ["hello"] } as const;
    const now = withWhatCameAlong(ready, before);
    expect(now?.fresh).toEqual(taughtLines.filter((line) => line !== "and-you"));
    const soups = stepsFrom("your-word", "before-talk");
    expect(soups.map((step) => withWhatCameAlong(at(step), before))).toEqual(
      soups.map(() => undefined),
    );
    const nobody = { hasLearned: false, knows: () => false };
    for (const step of visitSteps) expect(withWhatCameAlong(at(step), nobody)).toEqual(at(step));
  });

  test("rule 17: only who never met her question answers it by ear", () => {
    const bought = (knows: (line: TaughtLine) => boolean) =>
      afterEvent({ ...startAfterOldApp(knows, day), step: "buy-soup" }, tap("spicy"), firstDay)
        .visit.step;
    expect(bought(() => false)).toBe("stairs-by-ear");
    expect(bought(knowing("is-this-one-spicy"))).toBe("stairs");
    expect(afterEvent(at("whole-talk"), go, firstDay).visit.step).toBe("stairs");
  });

  test("rule 22: a line that is known is never taught, nor listed at the end", () => {
    for (const known of taughtLines) {
      const start = { ...startAfterOldApp(knowing(known), day), soup: "spicy" } as const;
      expect(newLinesOf(start)).not.toContain(known);
    }
    expect(afterHerAnswer(knowing("thank-you"))).toBe("thanks-from-memory");
    expect(afterHerAnswer(() => false)).toBe("banana");
  });

  test("what a turn counts as", () => {
    expect(results("say-hello", said)).toEqual(["hello unsure"]);
    expect(results("hello", said)).toEqual(["hello passed"]);
    expect(results("hello", helped)).toEqual(["hello failed"]);
    expect(results("hello", { type: "turn", how: "said", help: "meaning" })).toEqual([
      "hello unsure",
    ]);
    expect(results("hello", unsaid)).toEqual(["hello unsaid"]);
    expect(results("answer-her", said)).toEqual(["there-yet#1 passed", "and-you passed"]);
    expect(results("stairs", said)).toEqual([]);
    expect(results("was-it-good", helped)).toEqual(["delicious unsure"]);
    const tapped = (how: "right" | "wrong") =>
      results("hello", { type: "turn", how, help: "none" });
    expect(tapped("right")).toEqual(["hello passed"]);
    expect(tapped("wrong")).toEqual(["hello failed"]);
  });

  test("a tap that belongs to no answer of the screen changes nothing", () => {
    const steps = visitSteps.filter((step) => step !== "has-she-eaten");
    const after = steps.map((step) => afterEvent(at(step), tap("nothing"), firstDay));
    expect(after.map(({ visit }) => visit.step)).toEqual(steps);
    expect(after.flatMap(({ facts }) => facts)).toEqual([]);
  });
});

function stepsFrom(first: VisitStep, last: VisitStep): readonly VisitStep[] {
  return visitSteps.filter((step) => between(step, first, last));
}

function afterHerAnswer(knows: (line: TaughtLine) => boolean): VisitStep {
  return afterEvent({ ...startAfterOldApp(knows, day), step: "she-has" }, go, firstDay).visit.step;
}

function results(step: VisitStep, event: VisitEvent): readonly string[] {
  return afterEvent(at(step), event, firstDay).facts.flatMap((fact) =>
    fact.is === "line" ? [`${fact.line} ${fact.result}`] : [],
  );
}

function walk(start: FirstVisit, way: Way, begins: VisitNow) {
  let now = begins;
  let visit = start;
  const steps: VisitStep[] = [];
  const facts: VisitFact[] = [];
  for (const [, event] of way) {
    steps.push(visit.step);
    if (event.type === "polite-word") now = { ...now, voice: event.voice };
    const change = afterEvent(visit, event, now);
    ({ visit } = change);
    facts.push(...change.facts);
  }
  return { visit, steps, facts };
}

function at(step: VisitStep): FirstVisit {
  return { ...startVisit("spicy", day), step };
}

function knowing(...lines: readonly TaughtLine[]): (line: TaughtLine) => boolean {
  return (line) => lines.includes(line);
}

function between(step: VisitStep, from: VisitStep, to: VisitStep): boolean {
  const place = visitSteps.indexOf(step);
  return place >= visitSteps.indexOf(from) && place <= visitSteps.indexOf(to);
}
