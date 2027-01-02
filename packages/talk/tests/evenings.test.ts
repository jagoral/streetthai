import { describe, expect, test } from "vitest";
import { startEvening, type Minutes, type TalkWorld } from "../index.ts";
import { street } from "../street.ts";
import { says, you } from "../write.ts";
import {
  allLines,
  chanceOf,
  dayAfter,
  goodLearner,
  libraryOf,
  memoryOf,
  of,
  recordBefore,
  shortStreet,
  textOf,
  textOfTold,
  turnsOf,
  visit,
  voicesOf,
  wholeEvening,
  worldOf,
  type Learner,
  type Played,
} from "./world.ts";

const lengths: readonly Minutes[] = [1, 3, 6];
const everyLine = memoryOf(Object.fromEntries(allLines.map((line) => [line, 2])));
const levels = Object.fromEntries(allLines.map((line) => [line, 4]));
const without = (...lines: readonly string[]) =>
  memoryOf(
    Object.fromEntries(
      allLines.flatMap((line) => (lines.includes(line) ? [] : [[line, 2] as const])),
    ),
  );

const on = (
  evening: number,
  options: Partial<Parameters<typeof visit>[0]> = {},
  learner?: Learner,
): Played => visit({ world: worldOf({ evening, memory: everyLine }), ...options }, learner);

const nods: Learner = (moment) =>
  moment.kind === "speak" && moment.letPass ? moment.letPass : goodLearner(moment);

const speaks: Learner = (moment) =>
  moment.kind === "speak" ? { ...moment.said, ms: 1200 } : goodLearner(moment);

const choosing =
  (words: string): Learner =>
  (moment) =>
    (moment.kind === "choice" && moment.options.find((option) => option.words === words)?.press) ||
    goodLearner(moment);

const factsOf = ({ record }: Played) =>
  record.owed.flatMap((fact) => (fact.kind === "line" ? [`${fact.line} ${fact.result}`] : []));

const ownWord: Learner = (moment) =>
  moment.kind === "your-day" && moment.own
    ? { ...moment.own, words: " my  lasagne " }
    : goodLearner(moment);

const hadNothing: Learner = (moment) =>
  moment.kind === "your-day" ? moment.sentences.at(-1)?.press : goodLearner(moment);

const mealIn = (minutes: Minutes) =>
  turnsOf(on(2, { minutes, world: worldOf({ evening: 2, memory: memoryOf({ hello: 1 }) }) }))[1];

describe("Evening 2: who told this woman?", () => {
  test("is a story from the stairs to the stall, with the words of its page in order", () => {
    const text = textOf(on(2));
    expect(text.slice(0, 7)).toEqual([
      "Your landlady: hello#1",
      "It is her again.",
      "Your landlady: core-cant-remember",
      "She is your landlady. You ask her who told her about you.",
      "So find it out yourself: tell something to one person only.",
      "Then see who knows it next time.",
      "[I'll tell only Ploy]",
    ]);
    expect(text.slice(-4)).toEqual([
      "In the evening you order the same again at the stall. She puts a plate in front of you.",
      "She laughs, and takes it back.",
      "[Eat and go home]",
      "Who will know it next time?",
    ]);
  });

  test("the cook serves the dish that the Learner told, with one word of it different", () => {
    const plate = of(on(2), "line").at(-1);
    expect(plate).toMatchObject({
      clip: { line: "order-khao-pad-chicken", voice: "female" },
      pair: { who: { name: "The cook" }, clip: { line: "order-khao-pad-chicken-1" } },
    });
  });

  test("nodding eats what came, and there is a way back, with one result", () => {
    const nodded = on(2, {}, nods);
    expect(of(nodded, "line").at(-1)).toMatchObject({
      turned: "nodded",
      told: [{ text: "So tonight you eat word 1." }],
      go: "Word 1 is fine",
    });
    expect(factsOf(nodded)).toContain("order-khao-pad-chicken failed");
    let hasNodded = false;
    const told = on(2, {}, (moment) => {
      if (moment.kind === "line" && moment.tellAfterAll) return moment.tellAfterAll;
      if (moment.kind !== "speak" || moment.letPass === undefined || hasNodded) {
        return goodLearner(moment);
      }
      hasNodded = true;
      return moment.letPass;
    });
    const ofDish = factsOf(told).filter((fact) => fact.startsWith("order-khao-pad-chicken"));
    expect(ofDish.slice(1)).toEqual(["order-khao-pad-chicken unsure"]);
    expect(textOf(told)).toContain("She laughs, and takes it back.");
  });

  test("one plate in three is right, and then nobody sees two words", () => {
    for (const learner of [speaks, nods]) {
      const right = on(2, { random: chanceOf(0.1) }, learner);
      expect(voicesOf(right).at(-1)?.clip.line).toBe("order-khao-pad-chicken");
      expect(of(right, "line").filter(({ pair }) => pair !== undefined)).toEqual([]);
      expect(textOf(right)).not.toContain("She laughs, and takes it back.");
      expect(of(right, "done")).toHaveLength(1);
    }
  });

  test("in one minute a dish is only said after the voice, because the new line is one of the story", () => {
    expect([mealIn(1), mealIn(3)]).toEqual(["after order-khao-pad", "new order-khao-pad-chicken"]);
  });

  test("whoever leaves finds the same plate again", () => {
    const world = worldOf({ evening: 2, memory: everyLine });
    const options = { record: recordBefore(2), world, minutes: 3 } as const;
    const started = startEvening({ ...options, random: chanceOf(0.1) });
    const again = startEvening({ ...options, record: started, random: chanceOf(0.9) });
    expect(again).toBe(started);
  });

  test("a word of their own, or no meal at all, gets no plate", () => {
    for (const learner of [ownWord, hadNothing]) {
      const played = on(2, {}, learner);
      expect(voicesOf(played).map(({ who }) => who.id)).not.toContain("cook");
      expect(of(played, "done")).toHaveLength(1);
    }
    expect(turnsOf(on(2, {}, ownWord))).toContain("after my lasagne");
    const own = of(on(2, {}, ownWord), "say-after").find((turn) => turn.ownWord !== undefined);
    expect(own).toMatchObject({ ownWord: "my lasagne", to: { name: "Ploy" } });
  });

  test("leaves the plate and the question “With what?” out of one minute", () => {
    const short = on(2, { minutes: 1 });
    expect(voicesOf(short).map(({ who }) => who.id)).not.toContain("cook");
    expect(
      of(short, "your-day").flatMap(({ pictures }) => pictures.flatMap((one) => one.kinds ?? [])),
    ).toEqual([]);
    expect(of(on(2), "your-day")[0]?.pictures[0]?.kinds?.map(({ words }) => words)).toEqual([
      "Chicken",
      "Just fried rice",
    ]);
  });
});

describe("Evening 4: mango for everybody", () => {
  test("whoever nods hears how sad that is, and the mango comes all the same", () => {
    const nodded = textOf(on(4, {}, nods));
    expect(nodded.slice(0, 7)).toEqual([
      "Your landlady: dont-you-like-mango",
      "She stands at your door.",
      "Your landlady: what-a-pity",
      "She goes upstairs again. There was a bag in her hand.",
      "[Shut the door]",
      "Golf tells her better.",
      "An hour later three bags hang outside your door. All mango.",
    ]);
    expect(factsOf(on(4, {}, nods))[0]).toBe("like-it-a-lot failed");
  });

  test("the first help says why, and the English", () => {
    const [first] = of(on(4), "speak");
    expect(first).toMatchObject({
      line: "like-it-a-lot",
      showsMeaning: false,
      why: "You told Golf something else.",
      to: { name: "Your landlady", pronoun: "her" },
    });
  });

  test("a deed shows what the Learner understood, and the other one has an answer, too", () => {
    const works = on(4, {}, choosing("Go on working"));
    expect(voicesOf(works).filter(({ clip }) => clip.line === "not-yet-hungry")).toMatchObject([
      { showsMeaning: false },
      { showsMeaning: true },
    ]);
    expect(factsOf(works)).toContain("not-yet-hungry unsure");
    expect(factsOf(on(4))).not.toContain("not-yet-hungry unsure");
    const isNew = on(4, { world: worldOf({ evening: 4 }) }, choosing("Go on working"));
    expect(factsOf(isNew)).not.toContain("not-yet-hungry unsure");
    for (const played of [works, on(4)]) expect(textOf(played)).toContain("[Take one to Golf]");
  });

  test("the new line comes back at Golf's door from a situation alone", () => {
    const played = on(4, {
      world: worldOf({ evening: 4, memory: without("brought-you-something") }),
    });
    const turns = turnsOf(played);
    expect(turns.slice(-2)).toEqual(["new brought-you-something", "brought-you-something"]);
    expect(of(played, "speak").at(-1)).toMatchObject({ showsMeaning: false, to: { id: "golf" } });
  });

  test("one minute has no fourth bag, nobody knocking, and no line that needs a bag", () => {
    const short = textOf(on(4, { minutes: 1 })).join(" ");
    expect(short).not.toMatch(/fourth|four|knocking/);
    expect(short).toContain("You have three bags of mango with you.");
    expect(short).toContain("In the evening Golf takes a bag, too, and shuts his door.");
    expect(turnsOf(on(4, { minutes: 1 }))).not.toContain("brought-you-something");
  });
});

const shortAnswer: TalkWorld["library"]["lengthOf"] = ({ line }) => ({
  ms: 1200,
  syllables: line === "are-you-tired#1" ? 3 : 5,
});

function shortLines(memory: TalkWorld["memory"]): TalkWorld {
  const world = worldOf({ evening: 5, memory });
  return { ...world, library: { ...world.library, lengthOf: shortAnswer } };
}

describe("when much is due", () => {
  const due = allLines.slice(0, 9);
  const wish = "gecko-in-my-room";
  const steps = Object.fromEntries(
    allLines.filter((line) => line !== wish).map((line) => [line, 2]),
  );
  const world = worldOf({ evening: 4, memory: memoryOf(steps, due) });

  test("an Evening has the words of its one minute, without the new line and what needs it", () => {
    const text = textOf(on(4, { world }));
    expect(text).toContain("You have three bags of mango with you.");
    expect(text).not.toContain("[Open the door]");
    expect(textOf(on(4, { world: { ...world, memory: memoryOf(steps, due.slice(1)) } }))).toContain(
      "[Open the door]",
    );
  });

  test("a line that the Learner asked for comes all the same", () => {
    const wished = on(4, { world, learnNow: [wish] });
    expect(of(wished, "grow").map(({ clip }) => clip.line)).toEqual([wish]);
  });
});

describe("Evening 5: what is he hiding?", () => {
  const taughtNothing = worldOf({
    evening: 5,
    memory: without("are-you-tired#1", "not-yet-hungry", "brought-you-something"),
  });

  test("teaches a line of the day and one of the story from three minutes on, and none in one", () => {
    const memory = without("are-you-tired#1", "not-yet-hungry");
    const taught = lengths.map((minutes) =>
      of(on(5, { minutes, world: shortLines(memory) }), "grow").map(({ clip }) => clip.line),
    );
    expect(taught).toEqual([
      [],
      ["are-you-tired#1", "not-yet-hungry"],
      ["are-you-tired#1", "not-yet-hungry"],
    ]);
  });

  test("whoever missed a line on Evening 4 gets it as a new one", () => {
    expect(turnsOf(on(5, { world: taughtNothing, minutes: 1 }))).toContain(
      "new brought-you-something",
    );
  });

  test("the landlady believes that the Learner has eaten, right after they said they haven't", () => {
    const last = of(on(5, { world: taughtNothing }), "speak").at(-1);
    expect(last).toMatchObject({
      line: "not-yet-hungry",
      showsMeaning: false,
      belief: { clip: { line: "eaten-already#1" }, isNear: false },
    });
    expect(textOf(on(5, {}, nods))).toContain("But she hears your stomach.");
  });
});

describe("Evening 5 in six minutes", () => {
  test("has one more question about the Learner's own day", () => {
    const asked = lengths.map((minutes) =>
      of(on(5, { minutes }), "your-day").map((moment) => moment.questionId),
    );
    expect(asked).toEqual([["tired"], ["tired"], ["weekend", "tired"]]);
  });
});

describe("Evening 8: the first big talk", () => {
  test("while nobody has recorded her call, a voice says that it is ready, and the page what she calls", () => {
    expect(callWithout()).toEqual(["Bpâa Noi: not-spicy-ready"]);
    expect(callWithout("not-spicy-ready")).toEqual([
      "Bpâa Noi: smells-so-good#1",
      "“The not-spicy one is ready!”",
    ]);
    expect(callWithout("not-spicy-ready", "smells-so-good#1")).toEqual([
      "“The not-spicy one is ready!” calls Bpâa Noi.",
    ]);
  });

  test("without one line of it the Evening has its short form", () => {
    for (const minutes of lengths) {
      const world = worldOf({ evening: 8, memory: without("not-yet-hungry") });
      const text = textOf(on(8, { minutes, world }));
      expect(text).toContain("Lunch with Ploy waits for you. Today there is time for hello.");
      expect(text).not.toContain("That was a whole talk in Thai.");
    }
  });
});

const havingWritten = (id: string) =>
  recordBefore(17, { answers: { envelope: { id, words: "Bpâa Noi", times: 1 } } });

describe("Evening 17: the light goes out", () => {
  test("is never cut, and has the Learner's own meal in somebody else's mouth", () => {
    for (const minutes of lengths) {
      const played = on(17, { minutes });
      const meal = turnsOf(played).find((line) => line.includes("khao-pad"));
      expect(textOf(played)).toEqual(
        expect.arrayContaining([
          "[Stand still]",
          "Somebody: core-learning-muay-thai",
          "Somebody: word-hundred-and-twenty",
          "Somebody: not-spicy",
          `Somebody: ${meal?.replace(/^(new|after) /, "")}`,
          "[Look who it is]",
          "There is no phone. Lung Chai tells it to his motorbike.",
        ]),
      );
    }
    expect(voicesOf(on(17)).filter(({ who }) => who.id === "somebody")[0]?.clip.voice).toBe("male");
  });

  test("opens the envelope of whoever wrote a name, and of nobody else", () => {
    expect(textOf(on(17, { record: havingWritten("cook") }))).toEqual(
      expect.arrayContaining([
        "[Open your envelope]",
        "Who passes everything on? Bpâa Noi.",
        "It wasn't her.",
        "It was the one who never says a word.",
      ]),
    );
    expect(textOf(on(17, { record: havingWritten("driver") }))).toEqual(
      expect.arrayContaining(["You knew it.", "And you told him everything all the same."]),
    );
    expect(textOf(on(17))).not.toContain("[Open your envelope]");
  });
});

const back = (evening: number, days: number, options: Partial<TalkWorld> = {}) =>
  on(evening, {
    world: worldOf({ evening, memory: everyLine, day: dayAfter(days - 1), ...options }),
  });

describe("coming back", () => {
  test("after a week is the next Evening in another form, and counts once as that one", () => {
    const played = back(7, 9);
    expect(textOf(played).slice(0, 3)).toEqual([
      "The street has decided where you were.",
      "Up north. You bought a boat there.",
      "[Sit down]",
    ]);
    const done = played.record.owed.filter(({ kind }) => kind === "evening");
    expect(done).toEqual([expect.objectContaining({ evening: 7 })]);
    expect(textOf(back(7, 6))[0]).toBe("Golf: lets-go-eat");
  });

  test("after three weeks the street calls the Learner by their name there", () => {
    expect(textOf(back(9, 21))[0]).toBe("Bpâa Noi: not-spicy-back");
    expect(textOf(back(9, 20))[0]).not.toBe("Bpâa Noi: not-spicy-back");
    expect(of(back(9, 21), "done")[0]).toMatchObject({
      question: "Will the whole street know it next time?",
      gecko: "You were away? I thought you were in the kitchen.",
    });
  });

  test("brings no new line, hears each question of theirs first, and never counts the days", () => {
    for (const played of [back(7, 9), back(9, 30)]) {
      expect(of(played, "grow")).toEqual([]);
      expect(of(played, "say-after")).toHaveLength(1);
      expect(textOf(played).join(" ")).not.toMatch(/\b(days|weeks?|missed)\b/);
    }
  });

  test("brings what is due, eight lines at most", () => {
    const due = allLines.filter((line) => /^(core|word)-/.test(line)).slice(0, 20);
    const steps = Object.fromEntries(allLines.map((line) => [line, 2]));
    const played = back(7, 9, { memory: memoryOf(steps, due) });
    expect(of(played, "line")).toHaveLength(8);
  });
});

test("nothing on a page calls what somebody says wrong before the Learner has acted", () => {
  for (const { evening } of street.evenings) {
    const turns = of(on(evening, { minutes: 6 }), "speak");
    const asking = turns.flatMap(({ belief, told }) => (belief === undefined ? [] : told));
    expect(asking.map(textOfTold).join(" ")).not.toMatch(/\b(wrong|right|not true)\b/i);
  }
});

const cannotTalk: Learner = (moment) =>
  "cannotTalk" in moment ? moment.cannotTalk : goodLearner(moment);

const callWithout = (...missing: readonly string[]) => {
  const library = libraryOf((line) => !missing.includes(line));
  return textOf(on(8, { world: worldOf({ evening: 8, memory: everyLine, library }) }))
    .slice(0, 2)
    .filter((text) => !text.startsWith("You had ordered"));
};

const englishOf = (played: Played, line: string) =>
  voicesOf(played)
    .filter(({ clip }) => clip.line === line)
    .map(({ showsMeaning }) => (showsMeaning ? "open" : "closed"));

const isQuestion = (line: string | undefined) => line === "and-you" || line === "eaten-yet";

test("a question that the Learner has met is a voice first, and a new one shows its English", () => {
  const world = worldOf({ evening: 4, memory: without("im-good#2") });
  const heard = recordBefore(4, { met: ["im-good#2"] });
  expect(
    [on(4, { world }), on(4, { world, record: heard }), on(4)].map((played) =>
      englishOf(played, "im-good#2"),
    ),
  ).toEqual([["open"], ["closed"], ["closed"]]);
  const nothingKnown = on(2, { world: worldOf({ evening: 2 }) });
  expect(turnsOf(nothingKnown)).toContain("new hello");
  const saidToday = on(8, { world: worldOf({ evening: 8 }) });
  expect(turnsOf(saidToday)).toContain("new eaten-yet");
});

test("a line that the Learner has just said needs no English when somebody else says it", () => {
  const scripts = {
    ...shortStreet,
    evenings: [wholeEvening(5, [you("im-good#1"), says.golf("im-good#1")])],
  };
  const world = worldOf({ evening: 5, scripts });
  expect(
    [goodLearner, cannotTalk].map((one) => englishOf(on(5, { world }, one), "im-good#1")),
  ).toEqual([["closed"], ["open"]]);
});

test("what the Learner hears in order to act on it keeps its English closed, also when it is new", () => {
  const nothing = memoryOf({ hello: 1 });
  const newOn = (evening: number, day?: string) =>
    on(evening, { world: worldOf({ evening, memory: nothing, ...(day && { day }) }) });
  const plate = voicesOf(newOn(2)).at(-1);
  expect(plate).toMatchObject({ who: { id: "cook" }, showsMeaning: false });
  expect(englishOf(newOn(4), "not-yet-hungry")[0]).toBe("closed");
  expect(englishOf(newOn(5), "leg-hurts")).toEqual(["closed"]);
  expect(englishOf(newOn(7, dayAfter(8)), "i-hear-you-had-noodles")).toEqual(["closed", "open"]);
  expect(englishOf(newOn(4), "dont-you-like-mango")).toEqual(["open"]);
});

test("lines that are due are said to the person who is there, and the story stays where it is", () => {
  const due = ["im-good", "out-for-walk", "free-tonight#1", "like-thailand", "slept-well#1"];
  const steps = Object.fromEntries(allLines.map((line) => [line, 2]));
  const there = { 2: "desk ploy", 4: "door golf", 5: "boxing golf", 17: "traffic driver" };
  for (const [evening, here] of Object.entries(there)) {
    const world = worldOf({ evening: Number(evening), memory: memoryOf(steps, due) });
    const played = on(Number(evening), { minutes: 6, world });
    const returns = of(played, "speak").filter(({ line }) => due.includes(line));
    expect(returns.length).toBeGreaterThan(1);
    expect(new Set(returns.map(({ place, to }) => `${place} ${to?.id}`))).toEqual(new Set([here]));
  }
});

test("somebody is there for a line without a reason, too, also in one minute", () => {
  const due = ["congratulations", "can-i-help", "lovely-home"];
  const reasons = (evening: number, minutes: Minutes) => {
    const world = worldOf({ evening, memory: memoryOf({ hello: 1, ...levels }, due) });
    const played = on(evening, { minutes, world });
    const first = of(played, "speak").find(({ line }) => due.includes(line));
    const told = textOf(played).filter((text) => text.endsWith("listens."));
    return [first?.place, first?.to?.id, ...told];
  };
  const golf = "Golf has a moment, and he listens.";
  expect([reasons(4, 3), reasons(4, 6), reasons(4, 1), reasons(5, 6), reasons(17, 3)]).toEqual([
    ["door", "golf", golf],
    ["door", "golf", golf],
    ["desk", "ploy", "Ploy has a minute, and she listens."],
    ["boxing", "golf", golf],
    ["traffic", "driver", "The driver turns off his engine and listens."],
  ]);
});

test("a week away: a voice says each question of the Learner first, and the line counts as unsure", () => {
  for (const evening of [2, 3, 4, 5, 17]) {
    const played = on(evening, {
      world: worldOf({ evening, memory: everyLine, day: dayAfter(8) }),
    });
    const asked = of(played, "say-after").filter(({ clip }) => isQuestion(clip?.line));
    expect(asked[0]?.asks).toMatch(/^Listen first, then ask (her|him)( back)?:$/);
    expect(of(played, "speak").filter(({ line }) => isQuestion(line))).toEqual([]);
    expect(factsOf(played)).toContain(`${asked[0]?.clip?.line} unsure`);
    const silent = on(
      evening,
      { world: worldOf({ evening, memory: everyLine, day: dayAfter(8) }) },
      (moment) => (moment.kind === "say-after" ? moment.cannotTalk : goodLearner(moment)),
    );
    expect(factsOf(silent)).toContain(`${asked[0]?.clip?.line} unsaid`);
  }
});

test("a new line has its page with the tones after it, and two words that differ are a page themselves", () => {
  const taught = on(4, {
    world: worldOf({ evening: 4, memory: without("brought-you-something") }),
  });
  const grownAt = taught.moments.findIndex(({ kind }) => kind === "grow");
  expect(taught.moments[grownAt + 1]).toMatchObject({
    kind: "line",
    clip: { line: "brought-you-something" },
    turned: "said",
    asksForMissed: true,
    wentWell: false,
  });
  let hasMissed = false;
  const missed = on(
    4,
    { world: worldOf({ evening: 4, memory: without("brought-you-something") }) },
    (moment) => {
      if (moment.kind !== "line" || hasMissed || moment.clip.line !== "brought-you-something") {
        return goodLearner(moment);
      }
      hasMissed = true;
      return { ...moment.missed, word: 1 };
    },
  );
  expect(missed.moments[grownAt + 2]).toMatchObject({ kind: "say-after", missedWord: 1 });
  const facts = factsOf(missed).filter((fact) => fact.startsWith("brought-you-something"));
  expect(facts).toEqual(["brought-you-something unsure", "brought-you-something passed"]);
  const weak = worldOf({ evening: 2, memory: memoryOf({ hello: 1 }) });
  for (const learner of [speaks, nods]) {
    const [pair] = of(on(2, { world: weak }, learner), "line").filter((one) => one.pair);
    expect(pair?.asksForMissed).toBe(false);
  }
});

test("every screen knows its step, and one that comes only sometimes doesn't move the line", () => {
  for (const { evening } of street.evenings) {
    const { moments } = on(evening, { minutes: 6 });
    const steps = moments.map(({ step }) => step.at);
    const lengthsShown = new Set(moments.map(({ step }) => step.of));
    expect(steps).toEqual(steps.toSorted((one, other) => one - other));
    expect([steps[0], steps.at(-1)]).toEqual([1, [...lengthsShown][0]]);
    expect(lengthsShown.size).toBe(1);
  }
  const both = [speaks, choosing("Go on working")].map((learner) => on(4, {}, learner));
  expect(new Set(both.map(({ moments }) => moments[0]?.step.of)).size).toBe(1);
  const [usual, other] = both;
  expect(other?.moments.length).toBeGreaterThan(usual?.moments.length ?? 0);
});

test("the step line moves through the first talk, whoever it is with, and through an errand", () => {
  const firstTalks = [0, 1, 2, 3].map((index) => {
    const { moments } = visit({ world: worldOf({ evening: 1 }) }, (moment) =>
      moment.kind === "choice" ? moment.options[index]?.press : goodLearner(moment),
    );
    return new Set(moments.map(({ step }) => step.at)).size;
  });
  expect(firstTalks).toEqual([8, 8, 8, 8]);
  const errand = on(street.evenings.length + 1).moments;
  const chosen = errand.findLast(({ kind }) => kind === "choice")?.step;
  const last = errand.at(-1)?.step;
  expect(last?.at).toBe(last?.of);
  expect(chosen?.at).toBeLessThan(last?.of ?? 0);
});

test("whoever was away for three weeks is called back, also before an Evening that only knows one week", () => {
  const played = on(7, { world: worldOf({ evening: 7, memory: everyLine, day: dayAfter(24) }) });
  expect(textOf(played)[0]).toBe("Bpâa Noi: long-time-no-see");
  expect(textOf(played)).not.toContain("Up north. You bought a boat there.");
});
