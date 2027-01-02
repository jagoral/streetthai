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

interface Practised {
  readonly where: string;
  readonly line: string;
  readonly reason: readonly string[];
  readonly isEarlier: boolean;
}

interface Planned {
  readonly story: readonly string[];
  readonly practised: readonly Practised[];
}

type Turn = NonNullable<TalkRecord["visit"]>["rest"][number]["turns"][number];
type Exchange = Extract<Turn, { readonly is: "exchange" }>;

const earlier = new Set<string>(Object.values(street.lookBack.to));

function planOf({ visit }: TalkRecord): Planned {
  const turns = visit?.rest.flatMap((part) => part.turns) ?? [];
  const exchanges = turns.filter((turn): turn is Exchange => turn.is === "exchange");
  const others = turns.filter((turn) => turn.is !== "exchange" && !isAboutTomorrow(turn));
  return {
    story: others.flatMap(linesSaid),
    practised: exchanges.reduce<readonly Practised[]>((before, one) => {
      const next = practisedIn(one, turns);
      const last = before.at(-1);
      const isStillThere = last?.isEarlier === true && last.where === next.where;
      return [...before, { ...next, isEarlier: next.isEarlier || isStillThere }];
    }, []),
  };
}

function isAboutTomorrow(turn: Turn): boolean {
  return turn.is === "choice" && turn.options.some(({ id }) => id === "at-the-table");
}

function practisedIn(exchange: Exchange, turns: readonly Turn[]): Practised {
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
    isEarlier: reason.some((text) => earlier.has(text)),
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

const plans: (Planned & { readonly name: string })[] = [];
const wordless: string[] = [];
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
        plans.push({ ...planOf(record), name: `${evening}, ${minutes} min, ${voice}, ${seed}` });
      },
      watch: (moment, _day, evening) => {
        if (isWordless(moment)) wordless.push(`${evening}, ${minutes} min, ${seed}`);
      },
    },
    seed + 1,
  );
  waits.push(days.at(-1)?.due ?? 0);
}

function isWordless(moment: Moment): boolean {
  return moment.kind === "story" && moment.told.every((one) => one.is === "voice");
}

describe("a line that comes back for practice, in every Evening, length and voice", () => {
  test("never says something else than the story or another line of this visit", () => {
    const against = plans.flatMap(({ name, story, practised }) =>
      practised.flatMap(({ line, isEarlier }, index) =>
        [...(isEarlier ? [] : story), ...otherLines(practised, index)]
          .filter((other) => areOpposite(line, other))
          .map((other) => `${name}: ${line} against ${other}`),
      ),
    );
    expect(against).toEqual([]);
  });

  test("never tells a dish on Evening 7, where the whole street talks about what they had", () => {
    const told = plans
      .filter(({ name }) => name.startsWith("7, "))
      .flatMap(({ practised }) => practised.map(({ line }) => line));
    expect(told.length).toBeGreaterThan(20);
    expect(told.filter((line) => dishes.has(line))).toEqual([]);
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

/** The other lines of the same time: of tonight, or of the look backs. */
function otherLines(practised: readonly Practised[], index: number): readonly string[] {
  return practised
    .slice(0, index)
    .filter(({ isEarlier }) => isEarlier === practised[index]?.isEarlier)
    .map(({ line }) => line);
}

test("nobody answers on a page without a word of story", () => {
  expect(wordless).toEqual([]);
});
