import { describe, expect, test } from "vitest";
import type { Minutes, Moment, TalkRecord } from "../index.ts";
import { street } from "../street.ts";
import { walkCourse } from "./learners.ts";
import { publishedLibrary, remembering, withCoreLines } from "./real-library.ts";

const library = remembering(withCoreLines(publishedLibrary()));

const hungry = ["there-yet#1", "not-yet-hungry", "core-hungry-already", "lets-go-eat#1"];
const fed = ["ive-eaten", "eaten-already", "so-full", "delicious", "want-to-try-some#2"];
const opposites: readonly (readonly [readonly string[], readonly string[]])[] = [
  [hungry, fed],
  [
    ["not-spicy", "too-spicy"],
    ["word-spicy", "can-eat-spicy", "is-this-one-spicy"],
  ],
  [["are-you-tired#1", "im-sleepy", "worn-out"], ["are-you-tired#2"]],
  [["free-tonight#1"], ["core-not-free-today", "core-have-to-work"]],
  [
    ["its-raining", "core-raining-again"],
    ["so-hot-today", "weather-today#1"],
  ],
  [["not-married-yet"], ["im-married"]],
];

const dishes = new Set(
  library
    .answersIn("dishes")
    .flatMap(({ line, kinds = [] }) => [line, ...kinds.map((kind) => kind.line)])
    .filter((line) => line !== undefined),
);

function areOpposite(one: string, other: string): boolean {
  if (dishes.has(one) && dishes.has(other)) return one !== other;
  if (dishes.has(one) || dishes.has(other)) return [one, other].includes("eaten-already#1");
  return opposites.some(
    ([left, right]) =>
      (left.includes(one) && right.includes(other)) ||
      (left.includes(other) && right.includes(one)),
  );
}

interface Found {
  readonly is?: unknown;
  readonly line?: unknown;
  readonly who?: { readonly id: string };
}

const forOthers = new Set<string>(street.lookBack.ordersFor.reasons);

interface Practised {
  readonly where: string;
  readonly line: string;
  readonly reason: readonly string[];
  readonly isEarlier: boolean;
}

interface Planned {
  readonly story: readonly string[];
  readonly practised: readonly Practised[];
  readonly told: readonly string[];
}

type Turn = NonNullable<TalkRecord["visit"]>["rest"][number]["turns"][number];
type Exchange = Extract<Turn, { readonly is: "exchange" }>;

/** What a visit tells after its look backs. They are about another day. */
function planOf({ visit }: TalkRecord): Planned {
  const all = visit?.rest.flatMap((part) => part.turns) ?? [];
  const back = all.findIndex((turn) => JSON.stringify(turn).includes(street.lookBack.back));
  const turns = all.slice(back + 1);
  const others = turns.filter((turn) => turn.is !== "exchange" && !isAboutTomorrow(turn));
  const practisedOn = (day: readonly Turn[], isEarlier: boolean) =>
    day
      .filter((turn): turn is Exchange => turn.is === "exchange")
      .map((one) => ({ ...practisedIn(one, all), isEarlier }));
  return {
    story: others.flatMap(linesSaid),
    told: all.flatMap(sentencesOf),
    practised: [...practisedOn(all.slice(0, back + 1), true), ...practisedOn(turns, false)],
  };
}

function sentencesOf(turn: Turn): readonly string[] {
  if (turn.is === "exchange") return turn.turns.flatMap(sentencesOf);
  return turn.is === "story" ? [turn.sentence.text] : [];
}

function isAboutTomorrow(turn: Turn): boolean {
  return turn.is === "choice" && turn.options.some(({ id }) => id === "at-the-table");
}

function practisedIn(exchange: Exchange, turns: readonly Turn[]): Omit<Practised, "isEarlier"> {
  const at = exchange.turns.findIndex(({ is }) => is === "line");
  const before = exchange.turns.slice(0, at);
  const reason = before.flatMap((turn) =>
    turn.is === "story" ? [turn.sentence.text] : turn.is === "voice" ? [turn.line] : [],
  );
  const places = [...turns.slice(0, turns.indexOf(exchange)), ...before];
  const where = places.findLast((turn) => turn.is === "place");
  return {
    where: where?.place ?? "",
    line: exchange.line,
    reason,
  };
}

/** What the Learner can say in this turn, on each of its ways, and what somebody asks them. */
function linesSaid(turn: Turn): readonly string[] {
  const found: string[] = [];
  const look = (value: unknown) => {
    if (typeof value !== "object" || value === null) return;
    const { is, line }: Found = value;
    const isVoice = is === "voice" || is === "misheard";
    if (typeof line === "string" && (!isVoice || line === "eaten-already#1")) found.push(line);
    for (const [key, inside] of Object.entries(value)) {
      if (!["belief", "other", "hear", "clip", "served"].includes(key)) look(inside);
    }
  };
  look(turn);
  return found;
}

interface Walk {
  readonly minutes: Minutes;
  readonly seed: number;
}

const walks: readonly Walk[] = ([1, 3, 6] as const).flatMap((minutes) =>
  Array.from({ length: 6 }, (_, seed) => ({ minutes, seed })),
);

interface PlannedEvening extends Planned {
  readonly name: string;
  readonly evening: number;
}

const questions = { "ive-eaten#1": 1, "eaten-yet": 1, "are-you-tired": 1, "hows-it-going": 1 };
const plans: PlannedEvening[] = [];
const wordless: string[] = [];
const askedTwice: string[] = [];
const saidOn = new Map<string, Set<string>>();
const waits: number[] = [];

for (const { minutes, seed } of walks) {
  const voice = seed % 2 === 0 ? "female" : "male";
  const days = walkCourse(
    {
      scripts: street,
      library,
      minutes,
      voice,
      isSilent: seed % 3 === 0,
      days: street.evenings.length,
      comesOn: () => true,
      plan: (record, _day, evening) => {
        const name = `${evening}, ${minutes} min, ${voice}, ${seed}`;
        plans.push({ ...planOf(record), name, evening });
      },
      watch: (moment, _day, evening) => {
        const name = `${evening}, ${minutes} min, ${seed}`;
        if (isWordless(moment)) wordless.push(name);
        const said = saidOn.get(name) ?? new Set();
        if (moment.kind === "line" || moment.kind === "grow") said.add(moment.clip.line);
        if (moment.kind === "say-after" && moment.clip) said.add(moment.clip.line);
        saidOn.set(name, said);
        if (isAskedTwice(moment)) askedTwice.push(name);
      },
    },
    seed + 1,
  );
  waits.push(days.at(-1)?.due ?? 0);
}

function isWordless(moment: Moment): boolean {
  return moment.kind === "story" && moment.told.every((one) => one.is === "voice");
}

function beginningsOf(way: "comes" | "goes"): ReadonlySet<string> {
  return new Set(
    street.exchanges
      .filter(({ moves }) => moves === way)
      .flatMap(({ turns }) => turns.slice(0, 1).filter((turn) => typeof turn === "string")),
  );
}

function isAskedTwice(moment: Moment): boolean {
  if (moment.kind !== "speak") return false;
  const last = moment.told.at(-1);
  const asks = /(?:Ask|Tell|Answer) \w+[.:]$/;
  return last?.is === "sentence" && asks.test(last.text) && asks.test(moment.asks ?? "");
}

describe("a line that comes back for practice, in every Evening, length and voice", () => {
  test("never says something else than the story or another line of this visit", () => {
    const against = plans.flatMap(({ name, story, practised }) =>
      practised.flatMap(({ line, isEarlier }, index) =>
        [...(isEarlier ? [] : story), ...otherLines(practised, index)]
          .filter((other) => !isForOther(practised[index]) && areOpposite(line, other))
          .map((other) => `${name}: ${line} against ${other}`),
      ),
    );
    expect(against).toEqual([]);
  });

  test("never tells a dish on an Evening whose story is about what the Learner eats", () => {
    const about = street.evenings.filter((one) => "whole" in one && one.tellsOf?.includes("dish"));
    expect(about.length).toBeGreaterThan(5);
    const told = plans
      .filter(({ evening }) => about.some((one) => one.evening === evening))
      .flatMap(({ practised }) => practised.map(({ line }) => line));
    expect(told.length).toBeGreaterThan(20);
    expect(told.filter((line) => dishes.has(line))).toEqual([]);
  });

  test("looks back only before the story, and only to a place where the Learner has been", () => {
    const { to, from, back } = street.lookBack;
    const wrong = plans.flatMap(({ name, evening, told, practised }) => {
      const looks = told.flatMap((text, at) => (Object.values(to).includes(text) ? [at] : []));
      const isLate = told.filter((text) => text === back).length > 1;
      const isInStory = looks.some((at) => at > told.indexOf(back));
      const isUnknown = practised.some(
        ({ where, isEarlier }) =>
          isEarlier && Object.entries(from).some(([place, on]) => place === where && evening <= on),
      );
      return isLate || isInStory || isUnknown ? [name] : [];
    });
    expect(plans.filter(({ told }) => told.includes(back)).length).toBeGreaterThan(50);
    expect(wrong).toEqual([]);
  });

  test("answers what somebody did yesterday only in a look back, because the story has told it", () => {
    const yesterday = ["what-did-you-do-yesterday", "core-where-go-yesterday"];
    const asked = plans.flatMap(({ name, practised }) =>
      practised.flatMap(({ reason, isEarlier }) =>
        reason.some((text) => yesterday.includes(text)) ? [{ name, isEarlier }] : [],
      ),
    );
    expect(asked.length).toBeGreaterThan(5);
    expect(asked.filter(({ isEarlier }) => !isEarlier)).toEqual([]);
  });

  test("has nobody come in after another exchange at the same place, or stay after they went", () => {
    const [comes, goes] = [beginningsOf("comes"), beginningsOf("goes")];
    const wrong = plans.flatMap(({ name, practised }) =>
      practised.flatMap(({ where, reason, isEarlier }, index) => {
        const before = practised[index - 1];
        if (before?.where !== where || before.isEarlier !== isEarlier) return [];
        const isLate = comes.has(reason[0] ?? "") || goes.has(before.reason[0] ?? "");
        return isLate ? [`${name}: ${before.reason[0]} / ${reason[0]}`] : [];
      }),
    );
    expect(comes.size + goes.size).toBeGreaterThan(5);
    expect(wrong).toEqual([]);
  });

  test("never hears the same question twice in one visit", () => {
    const twice = plans.flatMap(({ name, practised }) => {
      const asked = practised.flatMap(({ reason }) => reason.filter((text) => text in questions));
      return asked.filter((one, index) => asked.indexOf(one) !== index).map((q) => `${name}: ${q}`);
    });
    expect(twice).toEqual([]);
  });

  test("always has a reason before it", () => {
    const without = plans.flatMap(({ name, practised }) =>
      practised.filter(({ reason }) => reason.length === 0).map(({ line }) => `${name}: ${line}`),
    );
    expect(without).toEqual([]);
  });

  test("is never about a meal on a ride or at the table, unless something there shows why", () => {
    const places = ["traffic", "rain-ride", "dinner", "lunch-two", "lunch-four"];
    const meal = new Set(["yes-i-have#1", "eaten-already#1", "want-to-try-some", "lets-go-eat"]);
    const plain = plans.flatMap(({ name, practised }) =>
      practised
        .filter(({ where, reason }) => places.includes(where) && meal.has(reason[0] ?? ""))
        .filter(({ line }) => !line.startsWith("order-"))
        .map(({ where, line }) => `${name}: ${line}, ${where}`),
    );
    expect(plain).toEqual([]);
  });

  test("waits for another Evening, and the lines that wait don't grow without end", () => {
    expect(Math.max(...waits)).toBeLessThan(25);
  });
});

/** What the Learner orders for somebody else says nothing about their own dinner. */
function isForOther(one: Practised | undefined): boolean {
  return one?.reason.some((text) => forOthers.has(text)) === true;
}

/** The other lines of the same time: of tonight, or of the look backs. */
function otherLines(practised: readonly Practised[], index: number): readonly string[] {
  return practised
    .slice(0, index)
    .filter((one) => one.isEarlier === practised[index]?.isEarlier && !isForOther(one))
    .map(({ line }) => line);
}

test("what tomorrow is for is what the Learner really says on that Evening", () => {
  const able = street.evenings.filter(({ ability }) => ability !== undefined);
  expect(able.length).toBeGreaterThan(5);
  const empty = able.flatMap(({ evening, ability }) =>
    [...saidOn]
      .filter(([name, said]) => name.startsWith(`${evening}, `) && !said.has(ability?.line ?? ""))
      .map(([name]) => `${name}: ${ability?.line}`),
  );
  expect(empty).toEqual([]);
});

test("no page tells the Learner twice whom to ask", () => {
  expect(askedTwice).toEqual([]);
});

test("nobody answers on a page without a word of story", () => {
  expect(wordless).toEqual([]);
});
