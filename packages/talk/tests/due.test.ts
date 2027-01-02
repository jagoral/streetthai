import { describe, expect, test } from "vitest";
import { linesIn, type LineMemory, type Minutes } from "../index.ts";
import {
  answer,
  at,
  bigTalkHere,
  go,
  lengths,
  mistaken,
  needed,
  returnsHere,
  returnsWith,
  says,
  you,
  type Exchange,
  type Scripts,
  type Written,
} from "../write.ts";
import {
  dayAfter,
  memoryOf,
  of,
  shortStreet,
  tell,
  textOf,
  textOfTold,
  tonight,
  turnsOf,
  wholeEvening,
  type Telling,
} from "./world.ts";

describe("two places for the lines that are due", () => {
  const due = ["im-good", "are-you-tired#1", "at-the-weekend#1", "slept-well#1", "learning-thai"];
  const steps = Object.fromEntries(due.map((line) => [line, 4]));
  const script = [
    at("desk"),
    says.ploy("hello#1"),
    returnsHere,
    at("door"),
    says.golf("hello#1"),
    returnsHere,
  ];
  const placesOf = (minutes: 1 | 3 | 6) =>
    of(tell(script, { minutes, memory: memoryOf(steps, due) }), "speak").map(({ place }) => place);

  test("share them, each line once, and one line goes to the first", () => {
    expect(placesOf(6)).toEqual(["desk", "desk", "desk", "door", "door"]);
    expect(placesOf(3)).toEqual(["desk", "desk", "door", "door"]);
    expect(placesOf(1)).toEqual(["desk"]);
  });

  test("never both plan the same one, so the second has room for others, also where nobody asks", () => {
    const memory = dueWith(4, "saved-1", "saved-2", "saved-3", "saved-4", "saved-5");
    const said = turnsOf(tell(script, { minutes: 3, memory, scripts: onlyThese({}) }));
    expect(new Set(said).size).toBe(4);
  });

  test("a due line that the story itself needs takes the place of another one", () => {
    const withStory = [...script, you("at-the-weekend#1")];
    const played = tell(withStory, { minutes: 3, memory: memoryOf(steps, due) });
    const said = of(played, "speak").map(({ line }) => line);
    expect(said).toHaveLength(4);
    expect(said.at(-1)).toBe("at-the-weekend#1");
  });
});

const dueAt = (line: string, ...more: readonly string[]) => {
  const lines = [line, ...more];
  const memory = memoryOf(Object.fromEntries(lines.map((one) => [one, 4])), lines);
  const script = [
    at("door", "suitcase"),
    says.golf("hello#1"),
    go("Sit down"),
    returnsHere,
    "The story goes on.",
  ];
  const played = tell(script, { minutes: 6, memory });
  const shown = of(played, "speak").filter((one) => lines.includes(one.line));
  return {
    turns: shown.map((one) => [one.line, one.place, one.to?.id, ...one.told.map(textOfTold)]),
    last: of(played, "story").at(-1),
  };
};

test("a Big Talk leaves no place for a due line, and the short form that comes in its place has one", () => {
  const talk = {
    id: "a-talk",
    title: "A talk",
    soon: "you can have this talk",
    done: "It is in My days.",
    evening: tonight,
    place: "dinner" as const,
    turns: [says.ploy("hello#1"), you("hello")],
  };
  const script: Written = [
    bigTalkHere([says.cook("eat-here#2"), returnsHere, "You eat alone."]),
    "Then you go home.",
  ];
  const on = (known: Readonly<Record<string, number>>) =>
    tell(script, {
      memory: memoryOf({ "im-good": 4, ...known }, ["im-good"]),
      scripts: { bigTalks: [talk] },
    });
  expect(turnsOf(on({ hello: 2 }))).toEqual(["hello"]);
  expect(turnsOf(on({}))).toEqual(["new hello", "im-good"]);
  expect(textOf(on({}))).toEqual(expect.arrayContaining(["You eat alone.", "Then you go home."]));
});

describe("the reason for a line that is due", () => {
  test("is a question of whoever is there, wherever the line has its own place", () => {
    expect(dueAt("im-sleepy").turns).toEqual([
      ["im-sleepy", "door", "golf", "It was a long day.", "Golf: are-you-tired"],
    ]);
    expect(dueAt("order-khao-pad").turns).toEqual([
      ["order-khao-pad", "door", "golf", "There is sauce on your shirt.", "Golf: eaten-already#1"],
    ]);
  });

  test("is at its own place when nobody here can ask for it, on another day, before the story begins", () => {
    const { turns, last } = dueAt("stop-here", "no-bag", "im-sleepy");
    expect(turns).toEqual([
      ["no-bag", "market", "seller", "One day, at the market.", "She reaches for a plastic bag."],
      ["stop-here", "motorbike", "driver", "One day, with the driver.", "You see your door."],
      ["im-sleepy", "door", "golf", "It was a long day.", "Golf: are-you-tired"],
    ]);
    expect(last).toMatchObject({ place: "door", things: ["suitcase"] });
  });

  test("is never the same question twice, so the second line waits for the next visit", () => {
    const { turns } = dueAt("im-sleepy", "worn-out", "im-good");
    expect(turns.map(([line]) => line)).toEqual(["im-sleepy", "im-good"]);
  });

  test("is never a question of an earlier place of this visit, here or somewhere else", () => {
    const tired = ["im-sleepy", "worn-out"];
    const twoPlaces = [at("desk"), says.ploy("hello#1"), returnsHere, ...golfIsHere];
    const memory = dueWith(4, ...tired);
    expect(turnsOf(tell(twoPlaces, { minutes: 6, memory }))).toEqual(["im-sleepy"]);
    const exchanges = tired.map((line): Exchange => ({
      place: "stall",
      turns: [says.cook("are-you-tired"), you(line)],
    }));
    const scripts = onlyThese({ exchanges });
    expect(turnsOf(tell(golfIsHere, { minutes: 6, memory, scripts }))).toEqual(["im-sleepy"]);
  });

  test("is never made up: a line that nobody has a question for waits", () => {
    const scripts = onlyThese({});
    const script = [at("desk"), says.ploy("hello#1"), returnsHere];
    expect(turnsOf(tell(script, { memory: dueWith(4, "congratulations"), scripts }))).toEqual([]);
    expect(dueAt("congratulations").turns).toHaveLength(1);
  });
});

describe("a line that waits for its Evening", () => {
  test("is no due line before it, and never one that holds up a new one", () => {
    const rests = { "not-married-yet": 25 };
    const memory = memoryOf({ "not-married-yet": 1, hello: 2 }, ["not-married-yet"]);
    const script = [at("desk"), says.ploy("hello#1"), returnsHere];
    const linesOn = (waits: Readonly<Record<string, number>>) =>
      turnsOf(tell(script, { memory, scripts: { rests: waits } }));
    expect(linesOn(rests)).toEqual([]);
    expect(linesOn({ "not-married-yet": 5 })).toEqual(["not-married-yet"]);
  });
});

const onlyThese = (scripts: Partial<Scripts>): Partial<Scripts> => ({
  exchanges: [],
  anywhere: {},
  ...scripts,
});

const dueWith = (steps: number, ...lines: readonly string[]) =>
  memoryOf(Object.fromEntries(["hello", ...lines].map((line) => [line, steps])), lines);

const spokenIn = (script: Written, telling: Telling) =>
  of(tell(script, { minutes: 6, ...telling }), "speak");

const golfIsHere = [at("door"), says.golf("hello#1"), returnsHere];

const yawnsAt = (place: Exchange["place"], who: "golf" | "landlady"): Exchange => ({
  place,
  turns: ["Somebody yawns.", you("im-sleepy"), says[who]("great")],
});

const asksAnybody: Scripts["anywhere"] = {
  "no-bag": (they) => [they("how-much#2"), you("no-bag")],
};

const listenersIn = (...script: Written) => {
  const scripts = onlyThese({ anywhere: asksAnybody });
  return spokenIn(script, { memory: dueWith(4, "no-bag"), scripts }).map(({ to }) => to?.id);
};

describe("whoever could ask for a line that is due", () => {
  const memory = dueWith(4, "im-sleepy");

  test("has an exchange of their own there before one that fits anywhere", () => {
    const anywhere = { "im-sleepy": () => ["He yawns.", you("im-sleepy")] } as const;
    const told = [yawnsAt("door", "golf"), yawnsAt("boxing", "golf"), yawnsAt("door", "landlady")]
      .map((exchange) => onlyThese({ anywhere, exchanges: [exchange] }))
      .flatMap((scripts) => spokenIn(golfIsHere, { memory, scripts }))
      .map((one) => [one.place, ...one.told.map(textOfTold)]);
    expect(told).toEqual([
      ["door", "Golf: hello#1", "Somebody yawns."],
      ["door", "Golf: hello#1", "He yawns."],
      ["door", "Golf: hello#1", "He yawns."],
    ]);
  });

  test("waits for the next visit when somebody else has to be at this place", () => {
    const scripts = onlyThese({ exchanges: [yawnsAt("door", "landlady")] });
    expect(spokenIn(golfIsHere, { memory, scripts })).toEqual([]);
  });

  test("never asks what the story has asked just now", () => {
    const script = [at("door"), says.golf("are-you-tired"), returnsHere];
    expect(spokenIn(script, { memory })).toEqual([]);
    expect(spokenIn(golfIsHere, { memory })).toHaveLength(1);
  });

  test("asks for a meal only when no place of the street does", () => {
    const meal = dueWith(4, "order-khao-pad");
    const exchanges = [{ place: "stall", turns: ["She waits.", you("order-khao-pad")] }] as const;
    const placesOf = (scripts: Partial<Scripts>) =>
      spokenIn(golfIsHere, { memory: meal, scripts: onlyThese(scripts) }).map(({ place }) => place);
    expect(placesOf({})).toEqual(["door"]);
    expect(placesOf({ exchanges })).toEqual(["stall"]);
  });

  test("is the one that the script names, or who spoke last here, or who speaks next here", () => {
    const golf = says.golf("hello#1");
    const landlady = says.landlady("hello#1");
    expect(listenersIn(at("door"), golf, returnsWith("landlady"))).toEqual(["landlady"]);
    expect(listenersIn(at("door"), golf, returnsHere, landlady)).toEqual(["golf"]);
    expect(listenersIn(at("door"), "You wait.", returnsHere, landlady)).toEqual(["landlady"]);
  });

  test("is nobody of the next place, so the line comes at its own", () => {
    const script = [at("door"), "You come home.", returnsHere, at("stall"), says.cook("hello#1")];
    const [said] = spokenIn(script, { memory: dueWith(4, "no-bag") });
    expect(said?.told.map(textOfTold)).toEqual(["She reaches for a plastic bag."]);
  });

  test("begins a new screen after somebody else, and what stands at the door stays", () => {
    const exchanges = [yawnsAt("door", "landlady")];
    const script = [at("door", "suitcase"), says.golf("hello#1"), returnsWith("landlady")];
    const [said] = spokenIn(script, { memory, scripts: onlyThese({ exchanges }) });
    expect(said).toMatchObject({ things: ["suitcase"], told: [{ text: "Somebody yawns." }] });
    expect(said?.told).toHaveLength(1);
  });
});

describe("the order of the lines that are due", () => {
  test("leaves out those without a reason here first, but never the new one of last time", () => {
    const lines = ["no-bag", "im-sleepy", "im-good", "are-you-tired", "learning-thai", "stop-here"];
    const saidAfter = (newest: string) =>
      spokenIn(golfIsHere, {
        minutes: 3,
        memory: dueWith(4, ...lines),
        street: { today: { day: dayAfter(-1), lines: [{ line: newest, returns: 0 }] } },
      }).map(({ line }) => line);
    expect(saidAfter("hello")).toEqual(["learning-thai", "are-you-tired", "im-good", "im-sleepy"]);
    expect(saidAfter("stop-here")).toEqual([
      "stop-here",
      "learning-thai",
      "are-you-tired",
      "im-good",
    ]);
  });
});

describe("what somebody has wrong about a line that is due", () => {
  const lines = ["im-good", "im-sleepy", "no-bag", "so-full", "stop-here"];
  const wrong = { who: ["golf"], line: "eaten-already#1", believes: "You have eaten." } as const;
  const beliefs = Object.fromEntries(
    lines.map((line, index) => [line, [{ ...wrong, line: `eaten-already#${index}` }]]),
  );
  const memory = memoryOf(
    Object.fromEntries(["hello", "delicious", ...lines].map((line) => [line, 1])),
    lines,
  );
  const inStory = mistaken(says.golf("wasnt-it-good"), {
    believes: "It wasn't good.",
    situation: [],
    answer: answer("delicious"),
    nodded: [],
    instead: [],
  });
  const mistakesIn = (script: Written, minutes: Minutes) =>
    spokenIn(script, { minutes, memory, scripts: onlyThese({ beliefs }) }).filter(
      ({ belief }) => belief,
    ).length;

  test("is never more than the length allows, with those of the story, and in all places together", () => {
    const twice = [...golfIsHere, go("Wait"), says.golf("hello#1"), returnsHere];
    const scripts = [golfIsHere, twice, [at("door"), inStory, returnsHere], [inStory, ...twice]];
    expect(scripts.map((script) => mistakesIn(script, 3))).toEqual([2, 2, 2, 2]);
    expect(scripts.map((script) => mistakesIn(script, 6))).toEqual([3, 3, 3, 3]);
  });

  test("never comes with the new line of last time, or from somewhere else", () => {
    const one = { memory: memoryOf({ hello: 1, "im-good": 1 }, ["im-good"]) };
    const believed = (telling: Telling, situation?: string) =>
      spokenIn([at("stall"), says.golf("hello#1"), returnsHere], {
        ...one,
        ...telling,
        scripts: { beliefs: { "im-good": [{ ...wrong, ...(situation && { situation }) }] } },
      }).map(({ belief, place }) => [belief?.believes, place]);
    expect(believed({})).toEqual([["You have eaten.", "stall"]]);
    const today = { day: dayAfter(-1), lines: [{ line: "im-good", returns: 0 }] };
    expect(believed({ street: { today } })).toEqual([[undefined, "stall"]]);
    expect(believed({}, "He stands at his door.")).toEqual([[undefined, "stall"]]);
  });
});

const turnsWithout = (notTonight: readonly string[], memory: LineMemory) =>
  turnsOf(tell([...golfIsHere, needed(you("live-here"))], { memory, story: { notTonight } }));

test("a line that doesn't fit an Evening waits for the next one, and can still be a new one there", () => {
  const due = dueWith(4, "im-sleepy", "im-good");
  expect(turnsWithout([], due)).toEqual(["im-sleepy", "im-good", "new live-here"]);
  expect(turnsWithout(["im-sleepy"], due)).toEqual(["im-good", "new live-here"]);
  expect(turnsWithout(["live-here"], memoryOf({ hello: 1 }))).toEqual(["new live-here"]);
});

describe("beside a new line", () => {
  test("no due line comes in one minute when the story teaches one, and in three minutes it does", () => {
    const script = [...golfIsHere, go("Wait"), says.golf("how-long-staying"), you("live-here")];
    const turnsIn = (minutes: Minutes, memory = dueWith(4, "im-sleepy")) =>
      turnsOf(tell(script, { minutes, memory }));
    expect(turnsIn(1)).toEqual(["new live-here"]);
    expect(turnsIn(3)).toEqual(["im-sleepy", "new live-here"]);
    const knowsIt = memoryOf({ hello: 4, "im-sleepy": 4, "live-here": 4 }, ["im-sleepy"]);
    expect(turnsIn(1, knowsIt)).toEqual(["im-sleepy", "live-here"]);
  });

  test("the lines that the Learner asked for come as many as the length has room for", () => {
    const learnNow = ["gecko-in-my-room", "live-here", "no-bag"];
    const due = ["no-rice", "check-bill", "im-good", "so-full", "im-sleepy", "takeaway", "hello"];
    for (const memory of [memoryOf({ hello: 1 }), dueWith(2, ...due, "stop-here", "my-name-sam")]) {
      const taught = (minutes: Minutes) =>
        of(tell(golfIsHere, { minutes, learnNow, memory }), "grow").map(({ clip }) => clip.line);
      expect(taught(3)).toEqual(["gecko-in-my-room"]);
      expect(taught(6)).toEqual(["gecko-in-my-room", "live-here"]);
    }
  });

  test("when much is due the story teaches nothing, also when the Learner asked for another line", () => {
    const nine = ["no-bag", "no-rice", "check-bill", "im-good", "so-full", "im-sleepy", "takeaway"];
    const memory = dueWith(2, ...nine, "stop-here", "my-name-sam");
    const script = [...golfIsHere, says.golf("how-long-staying"), you("live-here")];
    const turns = turnsOf(tell(script, { memory, learnNow: ["gecko-in-my-room"] }));
    expect(turns).toEqual(expect.arrayContaining(["new gecko-in-my-room", "after live-here"]));
  });
});

test("every form of an Evening gives its lines to the list to load", () => {
  const forms = {
    short: [you("in-short")],
    long: [you("in-long")],
    longest: [you("in-longest")],
    withoutNew: [needed(you("without-new"))],
  };
  const inAMistake = mistaken(says.cook("wasnt-it-good"), {
    believes: "It wasn't good.",
    situation: [],
    answer: answer("delicious"),
    nodded: [lengths(forms)],
    instead: [],
  });
  for (const script of [[lengths(forms)], [inAMistake], [bigTalkHere([lengths(forms)])]]) {
    const evenings = [wholeEvening(1, script)];
    const lines = linesIn({ ...shortStreet, ...onlyThese({ evenings }) }).map(({ line }) => line);
    expect(lines).toEqual(
      expect.arrayContaining(["in-short", "in-long", "in-longest", "without-new"]),
    );
  }
});
