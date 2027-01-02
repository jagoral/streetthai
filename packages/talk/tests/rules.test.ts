import { describe, expect, test } from "vitest";
import {
  startEvening,
  startOneMore,
  startTalkAgain,
  talkToday,
  wholeTalk,
  type LineId,
  type LineMemory,
  type Minutes,
  type TalkWorld,
} from "../index.ts";
import { street } from "../street.ts";
import { answer, at, dayQuestion, returnsHere, says, you, type BigTalk } from "../write.ts";
import {
  allLines,
  chanceOf,
  dayAfter,
  goodLearner,
  libraryOf,
  memoryOf,
  newRecord,
  of,
  play,
  recordBefore,
  shortEvening,
  shortStreet,
  shortWorld,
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
const someLines: readonly LineId[] = [
  "hello",
  "not-spicy",
  "have-this-one",
  "its-raining",
  "stop-here",
  "no-bag",
  "check-bill",
  "live-here",
  "from-uk",
  "im-sleepy",
  "dont-know",
  "see-you-tomorrow",
  "bottle-of-water",
  "my-name-sam",
];
const due = (count: number, steps = 0) => {
  const lines = someLines.slice(0, count);
  return memoryOf(Object.fromEntries(lines.map((line) => [line, steps])), lines);
};
const linesOftenMistaken = [
  "not-spicy",
  "have-this-one",
  "stop-here",
  "to-this-place",
  "delicious",
  "so-full",
  "out-for-walk",
  "like-it-a-lot",
  "too-spicy",
];
const withoutTalks = { ...shortStreet, bigTalks: [] };
const someDue = ["stop-here", "no-bag", "check-bill"];
const nineDue = memoryOf(
  Object.fromEntries(linesOftenMistaken.map((line) => [line, 1])),
  linesOftenMistaken,
);
const checked = (played: Played): readonly LineId[] => [
  ...new Set(of(played, "line").map(({ clip }) => clip.line)),
];
const grown = (played: Played) => of(played, "grow").map(({ clip }) => clip.line);
const believed = (played: Played) =>
  of(played, "speak").flatMap(({ line, belief }) =>
    belief === undefined ? [] : [{ line, belief }],
  );

const placesOfBeliefs = (world: TalkWorld) =>
  of(visit({ world }), "speak").flatMap(({ belief, place }) =>
    belief === undefined ? [] : [`${belief.who.id} ${place}`],
  );

const returnsWhenDue = (count: number) =>
  lengths.map(
    (minutes) =>
      of(
        visit({ minutes, world: shortWorld({ scripts: withoutTalks, memory: due(count, 4) }) }),
        "line",
      ).filter(({ beat, clip }) => beat === "comes-back" && someLines.includes(clip.line)).length,
  );

describe("a length is kept", () => {
  test("somebody has something wrong once in one minute, twice in three, and three times in six", () => {
    const counts = lengths.map(
      (minutes) =>
        believed(visit({ minutes, world: shortWorld({ scripts: withoutTalks, memory: nineDue }) }))
          .length,
    );
    expect(counts).toEqual([1, 2, 3]);
  });

  test("the second time of a new line is one of these, so the limit holds beside new lines too", () => {
    const scripts = { ...shortStreet, course: ["out-for-walk", "delicious"], bigTalks: [] };
    const weak = ["not-spicy", "have-this-one", "stop-here", "to-this-place"];
    const memory = memoryOf(Object.fromEntries(weak.map((line) => [line, 1])), weak);
    const counts = ([3, 6] as const).map(
      (minutes) => believed(visit({ minutes, world: shortWorld({ scripts, memory }) })).length,
    );
    expect(counts).toEqual([2, 3]);
  });

  test("one new line comes in three minutes, and two in six", () => {
    const counts = ([3, 6] as const).map(
      (minutes) => grown(visit({ minutes, world: shortWorld({ memory: due(3) }) })).length,
    );
    expect(counts).toEqual([1, 2]);
  });

  test("in one minute a new line comes when at most two are due, and in the place of a due one", () => {
    const counts = [0, 2, 3].map((count) => {
      const played = visit({ minutes: 1, world: shortWorld({ memory: due(count) }) });
      const back = of(played, "speak").filter(({ beat }) => beat === "comes-back");
      return [grown(played).length, back.length];
    });
    expect(counts).toEqual([
      [1, 0],
      [1, 0],
      [0, 1],
    ]);
  });

  test("a new line comes a second time in three minutes, and not in one", () => {
    const times = ([1, 3] as const).map((minutes) => {
      const played = visit({ minutes, world: shortWorld() });
      const [line] = grown(played);
      return of(played, "line").filter(({ clip }) => clip.line === line).length;
    });
    expect(times).toEqual([1, 2]);
  });

  test("in one minute a new line comes at most in every second visit", () => {
    const memory = due(2);
    const first = visit({ minutes: 1, world: shortWorld({ memory }) });
    const nextOn = (days: number, { record }: Played) =>
      visit({
        minutes: 1,
        record,
        world: shortWorld({ memory, evening: 5 + days, day: dayAfter(days) }),
      });
    const second = nextOn(1, first);
    const third = nextOn(2, second);
    expect([first, second, third].map((played) => grown(played).length)).toEqual([1, 0, 1]);
  });

  test("the very first talk teaches all of its small lines, because nobody has any yet", () => {
    const first = visit({ record: newRecord });
    expect(grown(first)).toEqual(["hello", "there-yet#1", "and-you", "thank-you"]);
  });

  test("at most eight old lines come back in one visit, and the others are only said after the voice", () => {
    const lines = someLines.slice(0, 12);
    const evening = {
      evening: 5,
      place: "desk",
      answer: lines.map((line) => you(line)),
      opens: { turns: [], question: "And now?", recap: "You said a lot." },
    } as const;
    const scripts = {
      ...withoutTalks,
      evenings: [evening, { ...evening, evening: 6 }],
      exchanges: [],
    };
    const memory = memoryOf(Object.fromEntries(lines.map((line) => [line, 4])), lines);
    const played = visit({ minutes: 6, world: shortWorld({ scripts, memory }) });
    expect(checked(played)).toEqual(lines.slice(0, 8));
    expect(of(played, "say-after").map(({ clip }) => clip?.line)).toEqual(
      expect.arrayContaining(lines.slice(8)),
    );
  });

  test("one line comes back in one minute, four in three and seven in six, or eight when nothing is new", () => {
    expect(returnsWhenDue(8)).toEqual([1, 4, 7]);
    expect(returnsWhenDue(9)).toEqual([1, 8, 8]);
  });
});

const visitAfter = (days: number) =>
  visit({ world: shortWorld({ memory: due(3), day: dayAfter(days - 1) }) });

test("a line that the Learner has said to somebody doesn't come back in a scene of its own", () => {
  const asked = dayQuestion("bag", {
    asks: [says.cook("hello#1")],
    about: "day",
    answers: { no: { say: "no-bag", after: [] }, yes: { say: "yes-please", after: [] } },
    after: [],
  });
  const memory = memoryOf({ "no-bag": 4, "check-bill": 4 }, ["no-bag", "check-bill"]);
  const evenings = [eveningWith(undefined)];
  const scripts = { ...street, evenings, dayQuestions: [asked], smallTalks: [] };
  const played = visit({ world: shortWorld({ memory, scripts }) });
  const beats = of(played, "line").flatMap(({ beat, clip }) =>
    clip.line === "no-bag" ? [beat] : [],
  );
  expect(beats).toEqual(["your-day"]);
});

describe("when much is due", () => {
  test("no new line comes while more than eight lines are due", () => {
    expect(grown(visit({ minutes: 6, world: shortWorld({ memory: due(8) }) }))).toHaveLength(2);
    expect(grown(visit({ minutes: 6, world: shortWorld({ memory: due(9) }) }))).toEqual([]);
  });

  test("an Evening that is written out whole brings no new line either", () => {
    const evenings = [wholeEvening(5, [you("im-good#1"), says.golf("great")])];
    const scripts = { ...shortStreet, evenings };
    expect(
      [8, 9].map((count) =>
        turnsOf(visit({ world: shortWorld({ scripts, memory: due(count) }) })).slice(0, 1),
      ),
    ).toEqual([["new im-good#1"], ["after im-good#1"]]);
  });

  test("no new line comes in the first visit after a week away", () => {
    expect([6, 7].map((days) => grown(visitAfter(days)).length)).toEqual([1, 0]);
    const inOneMinute = [5, 6].map((days) =>
      grown(
        visit({ minutes: 1, world: shortWorld({ day: dayAfter(days) }), learnNow: ["no-bag"] }),
      ),
    );
    expect(inOneMinute.map((lines) => lines.length)).toEqual([1, 0]);
  });

  test("after a week away the strongest come back first, in the order of the line memory", () => {
    const strongFirst = someLines.slice(0, 10);
    const steps = Object.fromEntries(strongFirst.map((line, index) => [line, index < 5 ? 5 : 1]));
    const memory = memoryOf(steps, strongFirst);
    const away = back(shortWorld({ memory, day: dayAfter(6) }));
    expect(away.toSorted()).toEqual(strongFirst.slice(0, 8).toSorted());
    expect(back(shortWorld({ memory }))).toEqual(expect.arrayContaining(strongFirst.slice(-2)));
  });

  test("weak and new lines come back before strong ones, and one that has waited long comes too", () => {
    const steps = { "stop-here": 4, "no-bag": 3, "check-bill": 3, hello: 1, "not-spicy": 0 };
    const lines = Object.keys(steps);
    const back = (day: string) => {
      const played = visit({ world: shortWorld({ day, memory: memoryOf(steps, lines) }) });
      return of(played, "line")
        .filter(({ beat }) => beat === "comes-back")
        .map(({ clip }) => clip.line);
    };
    expect(back(dayAfter(0))).toEqual(expect.arrayContaining(["stop-here", "hello", "not-spicy"]));
    expect(back(dayAfter(9))).toEqual(
      expect.arrayContaining(["stop-here", "no-bag", "check-bill"]),
    );
  });

  test("only lines that can be played count as due, so teaching never stops where some are missing", () => {
    const memory = due(9);
    const library = libraryOf((line) => !someLines.slice(0, 9).includes(line));
    expect(grown(visit({ world: shortWorld({ memory, library }) }))).toHaveLength(1);
  });

  test("a wish that is known already or can't be played takes no place of a new line", () => {
    const world = shortWorld({
      memory: due(3),
      library: libraryOf((line) => line !== "gecko-in-my-room"),
    });
    for (const learnNow of [["hello"], ["gecko-in-my-room"]]) {
      expect(grown(visit({ world, learnNow }))).toEqual(grown(visit({ world })));
    }
    const wished = visit({
      world: { ...world, library: libraryOf() },
      minutes: 6,
      learnNow: ["gecko-in-my-room"],
    });
    expect(grown(wished)).toHaveLength(2);
    expect(grown(wished)).toContain("gecko-in-my-room");
  });

  test("a line that the Learner asked for comes all the same, and before every other new line", () => {
    const world = shortWorld({ memory: due(9) });
    expect(grown(visit({ world, learnNow: ["gecko-in-my-room"] }))).toEqual(["gecko-in-my-room"]);
  });
});

const checkOn = (line: LineId, steps: number, random = chanceOf(0.5)) => {
  const memory = memoryOf({ [line]: steps }, [line]);
  const played = visit({ random, world: shortWorld({ memory }) });
  return of(played, "speak").find((moment) => moment.line === line);
};

const isRight = (line: LineId, chance: number) =>
  checkOn(line, 1, chanceOf(chance))?.belief?.isRight;

const back = (world: TalkWorld) => {
  const played = visit({ world });
  return of(played, "line").flatMap(({ beat, clip }) =>
    beat === "comes-back" && !grown(played).includes(clip.line) ? [clip.line] : [],
  );
};

describe("phrases that the Learner had before the talks", () => {
  const before = ["check-bill", "no-bag", "live-here", "from-uk", "thank-you", "so-hot-today"];
  const memory: LineMemory = {
    knownLine: (line) => ({
      steps: 1,
      isNew: ![...before, "hello"].includes(line),
      isDue: [...before, "hello"].includes(line),
      isChecked: !before.includes(line),
    }),
    due: () => ["hello", ...before],
  };
  test("take the free places, the saved ones first, and never the place of a planned return", () => {
    const world = shortWorld({ memory, saved: ["live-here", "from-uk"] });
    expect(back(world).toSorted()).toEqual(["check-bill", "from-uk", "hello", "live-here"]);
  });

  test("don't keep a new line away, however many they are", () => {
    const many = [...before, ...someLines, "a-haircut", "im-good", "no-worries"];
    const full = { ...memory, due: () => ["hello", ...many] };
    const old = (line: LineId) => ({ ...memory.knownLine(line), isNew: false, isChecked: false });
    const world = shortWorld({
      memory: {
        ...full,
        knownLine: (line) => (many.includes(line) ? old(line) : full.knownLine(line)),
      },
    });
    expect(grown(visit({ world }))).toHaveLength(1);
  });
});

const nods: Learner = (moment) =>
  moment.kind === "speak" && moment.letPass ? moment.letPass : goodLearner(moment);

const speaksAlways: Learner = (moment) =>
  moment.kind === "speak" ? { ...moment.said, ms: 1200 } : goodLearner(moment);

const pairAfter = (chance: number, learner?: Learner) => {
  const memory = memoryOf({ "have-this-one": 1 }, ["have-this-one"]);
  const played = visit({ world: shortWorld({ memory }), random: chanceOf(chance) }, learner);
  const line = of(played, "line").find(({ clip }) => clip.line === "have-this-one");
  return [line?.pair?.clip.line, line?.tellAfterAll !== undefined];
};

const helpsFor = (line: LineId) => {
  const memory = memoryOf({ [line]: 1 }, [line]);
  const played = visit({ world: shortWorld({ memory }) }, (moment) =>
    moment.kind === "speak" && moment.help ? moment.help : goodLearner(moment),
  );
  return of(played, "speak").flatMap((one) => (one.line === line ? [one.helped] : []));
};

describe("the form of the check", () => {
  test("up to step 3 somebody has the line wrong, and nothing on the page says so", () => {
    for (const steps of [0, 1, 2, 3]) {
      const moment = checkOn("stop-here", steps);
      expect(moment).toMatchObject({
        showsMeaning: false,
        belief: { who: { name: "The driver" }, believes: "You want to go further." },
        letPass: { does: "let-pass" },
      });
      expect(moment?.told.map(textOfTold).join(" ")).not.toMatch(/wrong|right|not true/i);
    }
  });

  test("a strong line, and one that nobody can have wrong, comes with its English", () => {
    for (const [line, steps] of [
      ["stop-here", 4],
      ["stop-here", 5],
      ["no-bag", 1],
    ] as const) {
      const moment = checkOn(line, steps);
      expect(moment).toMatchObject({ showsMeaning: true });
      expect(moment?.belief).toBeUndefined();
      expect(moment?.letPass).toBeUndefined();
    }
  });

  test("Golf believes it at his door, or where the story is, so nothing shows too early where he trains", () => {
    const beliefs = {
      "no-bag": [{ who: ["golf"], line: "no-bag#1", believes: "You want a bag." }],
    } as const;
    const memory = memoryOf({ "no-bag": 1 }, ["no-bag"]);
    const atHisDoor = shortWorld({ evening: 4, memory, scripts: { ...shortStreet, beliefs } });
    expect(placesOfBeliefs(atHisDoor)).toEqual(["golf door"]);
    const evenings = [wholeEvening(5, [at("boxing"), says.golf("shes-nine"), returnsHere])];
    const scripts = { ...shortStreet, beliefs, evenings };
    expect(placesOfBeliefs(shortWorld({ scripts, memory }))).toEqual(["golf boxing"]);
  });

  test("nobody believes anything before the Learner has met them", () => {
    const beliefs = {
      "no-bag": [{ who: ["golf"], line: "no-bag#1", believes: "You want a bag." }],
    } as const;
    const memory = memoryOf({ "no-bag": 1 }, ["no-bag"]);
    const scripts = { ...shortStreet, beliefs };
    const shown = [2, 5].map(
      (evening) => believed(visit({ world: shortWorld({ evening, memory, scripts }) })).length,
    );
    expect(shown).toEqual([0, 1]);
  });

  test("the cook serves the same order again, and gets one word wrong", () => {
    expect(checkOn("order-khao-soi", 1)?.belief).toMatchObject({
      who: { name: "The cook" },
      clip: { line: "order-khao-soi-2", voice: "female" },
      isNear: true,
      isRight: false,
    });
  });

  test("one time in three whoever serves has it right, and whoever believes something never has", () => {
    expect([0.1, 0.32, 0.34, 0.9].map((chance) => isRight("have-this-one", chance))).toEqual([
      true,
      true,
      false,
      false,
    ]);
    expect([0.1, 0.9].map((chance) => isRight("stop-here", chance))).toEqual([false, false]);
  });

  test("the two words that differ show after the turn, and only where somebody had it wrong", () => {
    expect(pairAfter(0.5)).toEqual(["see-that-one#1", false]);
    expect(pairAfter(0.5, nods)).toEqual(["see-that-one#1", true]);
    for (const learner of [nods, speaksAlways]) {
      expect(pairAfter(0.1, learner)).toEqual([undefined, false]);
    }
  });

  test("help gives the English first and then the whole line, and where the English stands the whole line", () => {
    expect(helpsFor("stop-here")).toEqual(["none", "meaning", "whole"]);
    expect(helpsFor("no-bag")).toEqual(["none", "whole"]);
  });
});

const eveningWith = (keepsQuiet: readonly ["cook"] | undefined) =>
  ({
    evening: 5,
    place: "desk",
    answer: [says.ploy("hello#1")],
    opens: {
      turns: [],
      question: "What does she know?",
      recap: "You wondered what she knows.",
      ...(keepsQuiet && { keepsQuiet }),
    },
  }) as const;

const beliefsOn = (keepsQuiet: readonly ["cook"] | undefined) => {
  const scripts = {
    ...street,
    evenings: [eveningWith(keepsQuiet), { ...eveningWith(keepsQuiet), evening: 6 }],
    course: ["not-spicy"],
    bigTalks: [],
  };
  return believed(visit({ world: shortWorld({ scripts }) })).length;
};

describe("a new line", () => {
  test("comes once more some turns later in the same visit, also without a mistake", () => {
    const played = visit({ world: shortWorld({ memory: due(3) }) });
    const [line] = grown(played);
    const turns = played.moments.map((moment) =>
      moment.kind === "grow" || moment.kind === "line" ? [moment.kind, moment.clip.line] : [],
    );
    const first = turns.findIndex(([kind, one]) => kind === "grow" && one === line);
    const second = turns.findLastIndex(([kind, one]) => kind === "line" && one === line);
    expect(second - first).toBeGreaterThan(4);
  });

  test("doesn't come once more right after itself, when nothing else is said in between", () => {
    const scripts = { ...shortStreet, dayQuestions: [], smallTalks: [], exchanges: [] };
    expect(turnsOf(visit({ world: shortWorld({ scripts }) }))).toEqual(["new hello"]);
  });

  test("the second time somebody believes something wrong, and the Learner sets it right", () => {
    const world = shortWorld({
      scripts: { ...shortStreet, course: ["out-for-walk"], bigTalks: [] },
    });
    const played = visit({ world });
    const [second] = believed(played);
    expect(second).toMatchObject({
      line: "out-for-walk",
      belief: {
        who: { name: "Golf" },
        clip: { line: "core-where-did-you-go-trip" },
        isRight: false,
        softNo: { line: "no-no" },
      },
    });
  });

  test("the second time nobody has it right, because the Learner can't know it yet", () => {
    const scripts = { ...shortStreet, course: ["stop-here"], bigTalks: [] };
    const played = visit({ random: chanceOf(0.1), world: shortWorld({ scripts }) });
    expect(believed(played).map(({ belief }) => belief.isRight)).toEqual([false]);
  });

  test("the second time is somewhere else, where nobody can have it wrong", () => {
    const scripts = { ...shortStreet, course: ["whats-this"], bigTalks: [] };
    const played = visit({ world: shortWorld({ scripts }) });
    const [first] = of(played, "grow");
    const second = of(played, "speak").find(({ line }) => line === "whats-this");
    expect(grown(played)).toEqual(["whats-this"]);
    expect(second?.belief).toBeUndefined();
    expect(second?.place).not.toBe(first?.place);
  });

  test("whoever is tonight's open question doesn't show what they believe", () => {
    expect([beliefsOn(undefined), beliefsOn(["cook"])]).toEqual([1, 0]);
  });
});

const withSaid = (...times: readonly (number | "cannot")[]): Learner => {
  let next = 0;
  return (moment) => {
    if (moment.kind !== "speak" || moment.line !== "hello") return goodLearner(moment);
    const time = times[next++] ?? 1200;
    return time === "cannot" ? moment.cannotTalk : { ...moment.said, ms: time };
  };
};

const resultOf = (played: Played) =>
  played.record.owed.flatMap((fact) =>
    fact.kind === "line" && fact.line === "hello" ? [fact.result] : [],
  );

describe("speaking", () => {
  const world = shortWorld({ memory: memoryOf({ hello: 1 }, ["hello"]) });

  test("less than half the length of the recording is too short, and gets one second try", () => {
    const said = visit({ world }, withSaid(599, 600));
    expect(
      of(said, "speak")
        .filter(({ line }) => line === "hello")
        .map(({ isSecondTry }) => isSecondTry),
    ).toEqual([false, true]);
    expect(resultOf(said)).toEqual(["passed"]);
    expect(
      of(visit({ world }, withSaid(600)), "speak").filter(({ line }) => line === "hello"),
    ).toHaveLength(1);
  });

  test("after a second short try the visit goes on, and the line counts as not said", () => {
    const said = visit({ world }, withSaid(10, 10));
    expect(of(said, "speak").filter(({ line }) => line === "hello")).toHaveLength(2);
    expect(resultOf(said)).toEqual(["unsaid"]);
  });

  test("a line of one syllable needs only a moment", () => {
    const library = libraryOf();
    const short = { ...library, lengthOf: () => ({ ms: 500, syllables: 1 }) };
    const tries = [149, 150].map(
      (ms) =>
        of(visit({ world: { ...world, library: short } }, withSaid(ms, 500)), "speak").filter(
          ({ line }) => line === "hello",
        ).length,
    );
    expect(tries).toEqual([2, 1]);
  });

  test("whoever can't talk goes on all the same, and the line counts as not said", () => {
    const said = visit({ world }, withSaid("cannot"));
    expect(said.moments.at(-1)?.kind).toBe("done");
    expect(resultOf(said)).toEqual(["unsaid"]);
  });

  test("after a missed word the Learner says the whole line once more at once", () => {
    const played = visit({ world }, (moment) =>
      moment.kind === "line" && moment.clip.line === "hello"
        ? { ...moment.missed, word: 1 }
        : goodLearner(moment),
    );
    const index = played.moments.findIndex(
      (moment) => moment.kind === "line" && moment.clip.line === "hello",
    );
    expect(played.moments[index + 1]).toMatchObject({
      kind: "say-after",
      clip: { line: "hello" },
      missedWord: 1,
    });
    expect(resultOf(played)).toEqual(["unsure"]);
  });
});

describe("an Evening that teaches a line", () => {
  const evening = shortEvening(5, {
    teaches: ["thats-enough"],
    answer: ["More mango.", you("thats-enough")],
    youAsk: [at("lunch-two"), "She shares her rice with you.", answer("thats-enough")],
  });
  const scripts = { ...shortStreet, evenings: [evening, shortEvening(6)] };
  const world = shortWorld({ scripts });

  test("teaches it where the story needs it, and brings it back in the next scene", () => {
    const played = visit({ world });
    const lines = played.moments.flatMap((moment) =>
      (moment.kind === "grow" || moment.kind === "line") && moment.clip.line === "thats-enough"
        ? [`${moment.beat} ${moment.kind} ${moment.place}`]
        : [],
    );
    expect(lines).toEqual(["answer grow door", "answer line door", "you-ask line lunch-two"]);
  });

  test("can teach two from three minutes on, and answers about the day wait for the next Evening", () => {
    const two = shortEvening(5, {
      teaches: ["thats-enough", "no-thank-you"],
      youAsk: ["She holds out another one.", you("no-thank-you")],
      yourDay: dayQuestion("bag", {
        about: "day",
        asks: [says.ploy("hello#1")],
        answers: { no: { say: "no-bag", after: [] }, yes: { say: "yes-please", after: [] } },
        after: [],
      }),
    });
    const taught = lengths.map((minutes) => {
      const evenings = [two, shortEvening(6)];
      return grown(
        visit({ minutes, world: shortWorld({ scripts: { ...shortStreet, evenings } }) }),
      ).toSorted();
    });
    const both = ["no-thank-you", "thats-enough"];
    expect(taught).toEqual([["no-thank-you"], both, both]);
  });

  test("shows no English where the Learner finds out themselves what to say", () => {
    const answers = of(visit({ world }), "speak").filter(({ line }) => line === "thats-enough");
    expect(answers.map(({ showsMeaning }) => showsMeaning)).toEqual([false]);
  });
});

test("a line that only the library has comes as what it is, and nobody asks for it", () => {
  const lines = ["saved-1", "saved-2", "saved-3", "saved-4", "saved-5", "saved-6"];
  const world = shortWorld({ evening: 3, memory: memoryOf({}, lines) });
  const returns = of(visit({ minutes: 6, world }), "speak").filter(({ line }) =>
    lines.includes(line),
  );
  expect(returns).toHaveLength(6);
  for (const { asks, to, told } of returns) {
    expect([asks, to]).toEqual(["Say it:", undefined]);
    expect(told.map(textOfTold)).toContain("Now a line that you chose yourself.");
  }
});

test("a line that the Learner never said is never asked for from a situation alone", () => {
  const evening = shortEvening(5, { answer: ["Golf opens his door.", answer("thats-enough")] });
  const scripts = { ...shortStreet, evenings: [evening, shortEvening(6)] };
  const firstIn = (minutes: Minutes, memory: LineMemory) =>
    visit({ minutes, world: shortWorld({ scripts, memory }) }).moments[0];
  const clip = { line: "thats-enough" };
  for (const memory of [memoryOf(), nineDue]) {
    for (const minutes of [3, 6] as const) {
      expect(firstIn(minutes, memory)).toMatchObject({ kind: "grow", clip });
    }
  }
  expect(firstIn(1, nineDue)).toMatchObject({ kind: "say-after", clip });
});

test("a new line comes back in the next visit before all others, with its English, also in one minute", () => {
  const scripts = { ...shortStreet, course: ["stop-here"], bigTalks: [] };
  const today = visit({ world: shortWorld({ scripts, memory: due(3) }) });
  expect(grown(today)).toEqual(["stop-here"]);
  const known = { "stop-here": 0, hello: 0, "no-bag": 4, "its-raining": 0 };
  const memory = memoryOf(known, ["hello", "no-bag", "its-raining", "stop-here"]);
  for (const minutes of lengths) {
    const world = shortWorld({ scripts, memory, evening: 6, day: dayAfter(1) });
    const next = visit({ minutes, world, record: today.record });
    const [first] = of(next, "speak").filter(({ beat }) => beat === "comes-back");
    expect(first).toMatchObject({ line: "stop-here", showsMeaning: true });
    expect(first?.belief).toBeUndefined();
  }
});

describe("the five beats", () => {
  test("come in their order in every length, from the answer to what stays open", () => {
    for (const minutes of lengths) {
      const played = visit({ minutes, world: shortWorld({ memory: due(4) }) });
      const beats = played.moments.flatMap((moment) => ("beat" in moment ? [moment.beat] : []));
      expect([...new Set(beats)]).toEqual([
        "answer",
        "your-day",
        "comes-back",
        "you-ask",
        "stays-open",
      ]);
      expect(beats).toEqual(
        beats.toSorted((one, other) => order.indexOf(one) - order.indexOf(other)),
      );
    }
  });

  test("beat 1 answers what stayed open, and beat 5 opens something, also in one minute", () => {
    for (const { evening, opens } of street.evenings.slice(0, -1)) {
      const first = visit({ minutes: 1, world: worldOf({ evening }) });
      const next = worldOf({ evening: evening + 1, day: dayAfter(1) });
      const second = visit({ minutes: 1, record: first.record, world: next });
      expect(first.record.street.open?.question).toBe(
        opens === "nothing" ? undefined : opens.question,
      );
      expect(textOf(first).join(" ")).toContain(first.record.street.open?.question);
      expect(second.record.street.open?.question).not.toBe(first.record.street.open?.question);
    }
  });
});

const order = ["answer", "your-day", "comes-back", "you-ask", "stays-open"];

const beatsOf = (options: Parameters<typeof visit>[0]) => [
  ...new Set(visit(options).moments.flatMap((moment) => ("beat" in moment ? [moment.beat] : []))),
];

const heldIn = ({ record }: Pick<Played, "record">) =>
  record.owed.flatMap((fact) => (fact.kind === "big-talk" ? [fact.talk] : []));

const talksHeld = ({ record }: Pick<Played, "record">) =>
  record.owed.filter(({ kind }) => kind === "big-talk");

const oneMore = (world: TalkWorld, minutes: Minutes) =>
  play(
    startOneMore({
      record: recordBefore(world.evening),
      world,
      minutes,
      random: chanceOf(0.5),
    }),
  );

const helpsIn =
  (beat: string): Learner =>
  (moment) =>
    (moment.kind === "speak" && moment.beat === beat && moment.helped === "none" && moment.help) ||
    goodLearner(moment);

describe("a Big Talk", () => {
  const lines = ["hello", "eaten-yet", "not-yet-hungry", "lets-go-eat#1", "delicious"];
  const knows = (steps: number) => memoryOf(Object.fromEntries(lines.map((line) => [line, steps])));
  const tonight = (changes: Partial<TalkWorld> = {}) =>
    worldOf({ evening: 8, memory: knows(1), ...changes });
  test("comes on its Evening when the Learner has said every line of it", () => {
    expect(beatsOf({ world: tonight() })).toContain("big-talk");
    expect(beatsOf({ world: shortWorld({ evening: 8, memory: knows(1) }) })).toEqual([
      "answer",
      "big-talk",
      "stays-open",
    ]);
    for (const world of [tonight(), shortWorld({ evening: 8, memory: knows(1) })]) {
      const played = visit({ world });
      expect(heldIn(played)).toEqual(["lunch-with-ploy"]);
      expect(of(played, "done")[0]?.done).toBe("Your first whole talk is in My days.");
    }
  });

  test("counts as held once its last line was said, also when the Learner leaves before the question", () => {
    const left = visit({ world: tonight() }, (moment) =>
      moment.beat === "stays-open" ? undefined : goodLearner(moment),
    );
    expect(heldIn(left)).toEqual(["lunch-with-ploy"]);
    const short = visit({ world: tonight() }, (moment) =>
      moment.kind === "speak" && moment.line === "delicious" ? undefined : goodLearner(moment),
    );
    expect(heldIn(short)).toEqual([]);
    const names = of(visit({ world: tonight() }), "story").flatMap((one) => one.held ?? []);
    expect(names).toEqual(["lunch-with-ploy"]);
  });

  test("knows whether it came from memory, and on which Evening", () => {
    const memory = memoryOf(Object.fromEntries(lines.map((line) => [line, 1])), [
      "hello",
      "no-bag",
    ]);
    const evening = shortEvening(8, { answer: [you("no-bag")] });
    const scripts = { ...shortStreet, evenings: [evening, shortEvening(9)] };
    const world = worldOf({ evening: 8, memory, scripts });
    expect(talksHeld(visit({ world }, helpsIn("answer")))).toEqual([
      expect.objectContaining({ isFromMemory: true, evening: 8 }),
    ]);
    expect(talksHeld(visit({ world }, helpsIn("big-talk")))).toEqual([
      expect.objectContaining({ isFromMemory: false, evening: 8 }),
    ]);
    const [waited] = talksHeld(oneMore(shortWorld({ evening: 12, memory: knows(1) }), 3));
    expect(waited).toMatchObject({ isFromMemory: true });
    expect(waited).not.toHaveProperty("evening");
  });

  test("is not announced on an Evening that has no place for it, and waits", () => {
    const evenings = [wholeEvening(8), wholeEvening(9)];
    const world = worldOf({ evening: 8, memory: knows(1), scripts: { ...shortStreet, evenings } });
    const played = visit({ world });
    expect(heldIn(played)).toEqual([]);
    expect(of(played, "done")[0]).not.toHaveProperty("done");
    const next = { ...world, evening: 9, day: dayAfter(1) };
    expect(talkToday(played.record, next).bigTalk?.comes).toBe("waiting");
  });

  test("can be heard once more, every line of it in its order, wherever it was held", () => {
    for (const { id, turns, evening } of street.bigTalks) {
      const memory = memoryOf(Object.fromEntries(allLines.map((line) => [line, 1])));
      const held = new Set(street.bigTalks.flatMap((one) => (one.id === id ? [] : [one.id])));
      const world = worldOf({ evening: evening + 1, memory, held });
      const played = oneMore(world, 3);
      expect([...of(played, "story"), ...of(played, "done")].map((one) => one.held)).toContain(id);
      const spoken = played.moments.flatMap((moment) => [
        ...voicesOf({ moments: [moment] }).map(({ clip, who }) => ({ clip, by: who })),
        ...(moment.kind === "line" ? [{ clip: moment.clip }] : []),
      ]);
      expect(spoken.length).toBeGreaterThan(turns.length / 3);
      const whole = wholeTalk(played.record, world, id);
      expect(whole.map(({ clip, by }) => ({ clip, by }))).toEqual(spoken);
    }
    const library = libraryOf(() => false);
    const [first] = street.bigTalks;
    expect(wholeTalk(recordBefore(9), worldOf({ library }), first?.id ?? "")).toEqual([]);
    expect(wholeTalk(recordBefore(9), worldOf(), "nobody-wrote-it")).toEqual([]);
  });

  test("tells what happened where a whole talk went to another place", () => {
    const memory = memoryOf(Object.fromEntries(allLines.map((line) => [line, 1])));
    const thereAndBack: BigTalk = {
      id: "there-and-back",
      title: "There and back",
      soon: "you can have this talk",
      evening: 12,
      place: "desk",
      done: "That talk is in My days.",
      turns: [
        you("hello"),
        at("door"),
        "Golf opens his door.",
        says.golf("hello#1"),
        at("door", "book"),
        "He has a book.",
        you("thank-you"),
      ],
    };
    const scripts = { ...street, bigTalks: [...street.bigTalks, thereAndBack] };
    const world = worldOf({ evening: 9, memory, scripts });
    const told = (id: string) =>
      wholeTalk(recordBefore(9), world, id).flatMap(({ clip, since }) =>
        since === undefined ? [] : [[clip.line, since]],
      );
    expect(told("lunch-with-ploy")).toEqual([["delicious", "The food comes, and you try it."]]);
    expect(told("dinner-at-the-stall")).toEqual([]);
    expect(told("there-and-back")).toEqual([["hello#1", "Golf opens his door."]]);
  });

  test("shows only the situation, and never stops between two people to ask about a word", () => {
    const played = visit({ world: tonight() });
    const spoken = of(played, "speak").filter(({ beat }) => beat === "big-talk");
    const after = of(played, "line").filter(({ beat }) => beat === "big-talk");
    expect(spoken.map(({ line }) => line)).toEqual(lines);
    expect(spoken.map(({ showsMeaning }) => showsMeaning)).not.toContain(true);
    expect(after.map(({ asksForMissed }) => asksForMissed)).not.toContain(true);
  });

  test("comes twice in six minutes, the second time only as a talk, and the page says so", () => {
    const played = visit({ minutes: 6, world: tonight() });
    const talk = played.moments.filter(({ beat }) => beat === "big-talk");
    expect(of({ moments: talk }, "speak").map(({ line }) => line)).toEqual([...lines, ...lines]);
    expect(textOf({ ...played, moments: talk }).join(" ")).toContain("once more from the start");
    expect(heldIn(played)).toEqual(["lunch-with-ploy"]);
  });

  test("leaves room for one line that is due, so a new line still comes back the day after", () => {
    const memory = memoryOf(Object.fromEntries(lines.map((line) => [line, 1])), someDue);
    for (const world of [tonight({ memory }), shortWorld({ evening: 8, memory })]) {
      const returns = of(visit({ world }), "line").filter(({ beat }) => beat === "comes-back");
      expect(returns).toHaveLength(1);
    }
  });

  test("brings no new line, also when the Learner asked for one, and nobody asks what comes next", () => {
    const bigTalks = street.bigTalks.slice(0, 1).map((talk) => ({ ...talk, evening: 9 }));
    const scripts = { ...shortStreet, bigTalks };
    const world = shortWorld({ evening: 9, memory: knows(1), scripts });
    const played = visit({ world, learnNow: ["gecko-in-my-room"] });
    expect(heldIn(played)).toEqual(["lunch-with-ploy"]);
    expect(grown(played)).toEqual([]);
    expect(of(played, "choice")).toEqual([]);
  });

  test("gets its lines in time: answers about the day bring no new line while it would come too late", () => {
    const asked = dayQuestion("bag", {
      about: "day",
      asks: [says.cook("hello#1")],
      answers: { no: { say: "no-bag", after: [] }, yes: { say: "yes-please", after: [] } },
      after: [],
    });
    const scripts = {
      ...shortStreet,
      bigTalks: street.bigTalks.slice(0, 1),
      dayQuestions: [asked],
      course: ["no-bag"],
      smallTalks: [],
    };
    const memory = memoryOf({ hello: 1, "eaten-yet": 1, "not-yet-hungry": 1 });
    const newOn = (evening: number) =>
      grown(visit({ world: shortWorld({ evening, scripts, memory }) }));
    expect(newOn(4)).toEqual(["no-bag"]);
    expect(newOn(6)).toEqual(["lets-go-eat#1"]);
  });

  test("waits for its missing lines, which come as new ones, and that Evening is short", () => {
    const memory = memoryOf({ hello: 1, "eaten-yet": 1, "lets-go-eat#1": 1, delicious: 1 });
    const played = visit({ world: tonight({ memory }) });
    expect(heldIn(played)).toEqual([]);
    expect(textOf(played)).toContain(
      "Lunch with Ploy waits for you. Today there is time for hello.",
    );
    expect(grown(played)).toEqual(["not-yet-hungry"]);
    expect(played.record.owed).toContainEqual(expect.objectContaining({ kind: "evening" }));
  });

  test("waits after a week away, and Today doesn't promise it", () => {
    const weekLater = tonight({ day: dayAfter(6) });
    expect(heldIn(visit({ world: weekLater }))).toEqual([]);
    expect(talkToday(recordBefore(8), weekLater).bigTalk?.comes).toBe("later");
    expect(talkToday(recordBefore(8), tonight({ day: dayAfter(5) })).bigTalk?.comes).toBe(
      "tonight",
    );
  });

  test("never comes on an Evening in one minute, before its Evening, on a later one, or twice", () => {
    expect(beatsOf({ minutes: 1, world: tonight() })).not.toContain("big-talk");
    for (const world of [
      shortWorld({ evening: 7, memory: knows(3) }),
      shortWorld({ evening: 9, memory: knows(3) }),
      tonight({ held: new Set(["lunch-with-ploy"]) }),
    ]) {
      expect(beatsOf({ world })).not.toContain("big-talk");
    }
  });

  const again = (changes: Partial<TalkWorld>, talk = "lunch-with-ploy") =>
    startTalkAgain({
      record: recordBefore(12),
      world: shortWorld({ evening: 12, memory: knows(1), ...changes }),
      minutes: 3,
      random: chanceOf(0.5),
      talk,
    });

  test("that was held before can be held again at any time, and changes neither the story nor what stays open", () => {
    const held = new Set(["lunch-with-ploy"]);
    const world = shortWorld({ evening: 12, memory: knows(1), held });
    const played = play(again({ held }) ?? recordBefore(12));
    expect(new Set(played.moments.map(({ beat }) => beat))).toEqual(
      new Set(["big-talk", "stays-open"]),
    );
    expect(heldIn(played)).toEqual(["lunch-with-ploy"]);
    expect(of(played, "done")[0]).not.toHaveProperty("done");
    expect(of(played, "done")[0]?.question).toBe(of(oneMore(world, 3), "done")[0]?.question);
    expect(played.record.owed.map(({ kind }) => kind)).not.toContain("evening");
  });

  test("doesn't begin again without a line of it, and nobody knows another name of it", () => {
    expect(again({})).toBeDefined();
    expect(again({ library: libraryOf((line) => line !== "delicious") })).toBeUndefined();
    expect(again({ memory: memoryOf({ hello: 1 }) })).toBeUndefined();
    expect(again({}, "lunch-with-nobody")).toBeUndefined();
  });

  test("that waits is a visit of its own in “One more talk now”, in every length", () => {
    for (const minutes of lengths) {
      const played = oneMore(shortWorld({ evening: 12, memory: knows(1) }), minutes);
      expect(new Set(played.moments.map(({ beat }) => beat))).toEqual(
        new Set(["big-talk", "stays-open"]),
      );
      expect(heldIn(played)).toEqual(["lunch-with-ploy"]);
      expect(of(played, "done")[0]?.done).toBe("Your first whole talk is in My days.");
    }
    expect(heldIn(oneMore(shortWorld({ evening: 8, memory: knows(1) }), 3))).toEqual([]);
    expect(
      heldIn(
        oneMore(
          shortWorld({ evening: 12, memory: knows(1), held: new Set(["lunch-with-ploy"]) }),
          3,
        ),
      ),
    ).toEqual([]);
  });
});

describe("a line that can't be played", () => {
  test("gives way to the next best one of its place", () => {
    const library = libraryOf((line) => line !== "core-cant-remember");
    expect(textOf(visit({ world: worldOf({ evening: 2, library }) }))).toContain(
      "Your landlady: dont-know",
    );
  });

  test("takes only its own scene out of the visit", () => {
    const memory = memoryOf({ "check-bill": 1, hello: 1 }, ["check-bill", "hello"]);
    const library = libraryOf((line) => line !== "check-bill#1");
    const played = visit({ world: shortWorld({ memory, library }) });
    expect(textOf(played)).not.toContain("You have finished.");
    expect(checked(played)).toContain("hello");
    expect(checked(played)).not.toContain("check-bill");
  });

  test("never leaves one answer alone, because then nothing true may be left to say", () => {
    const asked = dayQuestion("bag", {
      asks: [says.cook("hello#1")],
      about: "day",
      answers: { no: { say: "no-bag", after: [] }, yes: { say: "yes-please", after: [] } },
      after: [],
    });
    const scripts = { ...street, evenings: [eveningWith(undefined)], dayQuestions: [asked] };
    const questions = [() => true, (line: LineId) => line !== "yes-please"].map((plays) => {
      const world = shortWorld({ scripts, library: libraryOf(plays) });
      return of(visit({ world }), "your-day").map(({ sentences }) => sentences.length);
    });
    expect(questions).toEqual([[2], []]);
  });

  test("leaves the other beats when the story itself can't be told, and then no Evening is done", () => {
    const evening = {
      evening: 5,
      place: "door",
      answer: [says.golf("leg-hurts")],
      opens: { turns: [], question: "And now?", recap: "Golf said something." },
    } as const;
    const scripts = { ...shortStreet, evenings: [evening, { ...evening, evening: 6 }] };
    const library = libraryOf((line) => line !== "leg-hurts");
    const played = visit({ world: shortWorld({ scripts, library, memory: due(3) }) });
    expect([
      ...new Set(played.moments.flatMap((one) => ("beat" in one ? [one.beat] : []))),
    ]).toEqual(order);
    expect(played.record.owed.filter(({ kind }) => kind === "evening")).toEqual([]);
    expect(played.record.street.open?.question).toBe("What will your colleague say?");
  });
});

const kindOfOwnQuestion = (days: number) => {
  const memory = memoryOf({ "eaten-yet": 3, "and-you": 3, "how-much": 3, "where-off-to": 3 });
  const played = visit({ world: shortWorld({ memory, day: dayAfter(days - 1) }) });
  return played.moments.find(({ beat, kind }) => beat === "you-ask" && kind !== "choice")?.kind;
};

const explainsIn = (world: TalkWorld) =>
  visit({ world }).moments.flatMap((one) => ("explainsButton" in one ? [one.explainsButton] : []));

describe("after days away", () => {
  const recordAway = recordBefore(10, { lastLine: "can-eat-spicy" });
  const textAfter = (days: number) => {
    const world = shortWorld({ evening: 10, day: dayAfter(days - 1) });
    return visit({ record: recordAway, world });
  };

  test("nothing is different after six days", () => {
    expect(textOf(textAfter(6))[0]).toBe("The answer of Evening 10.");
  });

  test("after seven days the visit begins with what was open and the Learner's own last line", () => {
    const played = textAfter(7);
    expect(textOf(played).slice(0, 3)).toEqual([
      "The street has made up its mind: you were up north, and you bought a boat.",
      "Recap 9.",
      "The answer of Evening 10.",
    ]);
    expect(played.moments[0]).toMatchObject({ kind: "say-after", clip: { line: "can-eat-spicy" } });
  });

  test("after 21 days the cook calls first, and the gecko hasn't noticed anything", () => {
    const played = textAfter(21);
    expect(textOf(played)[0]).toBe("Bpâa Noi: not-spicy-back");
    expect(of(played, "done")[0]?.gecko).toBe("You were away? I thought you were in the kitchen.");
    const early = shortWorld({ day: dayAfter(20) });
    expect(textOf(visit({ world: early }))[0]).toBe("The cook: long-time-no-see");
  });

  test("a voice says the Learner's own question before they do", () => {
    expect([kindOfOwnQuestion(6), kindOfOwnQuestion(7)]).toEqual(["speak", "say-after"]);
  });

  test("the button explains itself on the first three Evenings, and on the first turn after a week", () => {
    const memory = due(4);
    expect(new Set(explainsIn(shortWorld({ evening: 3, memory })))).toEqual(new Set([true]));
    expect(new Set(explainsIn(shortWorld({ evening: 4, memory })))).toEqual(new Set([false]));
    const [first, ...others] = explainsIn(shortWorld({ memory, day: dayAfter(6) }));
    expect([first, new Set(others)]).toEqual([true, new Set([false])]);
  });

  test("a visit on another device counts, and no sentence counts the days", () => {
    const world = shortWorld({ evening: 10, day: dayAfter(30), lastDay: dayAfter(29) });
    expect(textOf(visit({ record: recordAway, world }))[0]).toBe("The answer of Evening 10.");
    expect(textOf(textAfter(40)).join(" ")).not.toMatch(/\b(days?|weeks?|missed)\b/);
  });
});

describe("an hour", () => {
  test("one more talk follows at any time, and a new line of today comes back at least three times", () => {
    const evening = visit({ world: shortWorld({ memory: due(3) }) });
    const [line = ""] = grown(evening);
    const others = someLines.slice(0, 8);
    const memory = memoryOf(
      { ...Object.fromEntries(others.map((one) => [one, 1])), [line]: 0 },
      others,
    );
    const world = worldOf({ evening: 6, memory });
    let { record } = evening;
    let returns = evening.moments.filter(
      (one) => one.kind === "line" && one.clip.line === line,
    ).length;
    for (let talks = 0; talks < 5; talks += 1) {
      const played = play(startOneMore({ record, world, minutes: 3, random: chanceOf(0.5) }));
      returns += played.moments.filter(
        (one) => one.kind === "line" && one.clip.line === line,
      ).length;
      expect(played.moments.length).toBeGreaterThan(5);
      ({ record } = played);
    }
    expect(returns).toBeGreaterThanOrEqual(3);
  });

  test("a line of today is believed wrongly in every second talk, so the same mistake isn't heard each time", () => {
    const evening = visit({
      world: shortWorld({ scripts: { ...shortStreet, course: ["stop-here"], bigTalks: [] } }),
    });
    expect(believed(evening).map(({ line }) => line)).toEqual(["stop-here"]);
    const world = shortWorld({ evening: 6, memory: memoryOf({ "stop-here": 0 }, ["stop-here"]) });
    let { record } = evening;
    const wrong = [1, 2, 3].map(() => {
      const played = play(startOneMore({ record, world, minutes: 3, random: chanceOf(0.5) }));
      ({ record } = played);
      return believed(played).some(({ line }) => line === "stop-here");
    });
    expect(wrong).toEqual([false, true, false]);
  });

  test("it leaves the story and what stays open as they are", () => {
    const evening = visit({ world: shortWorld() });
    const settled = { ...evening.record, owed: [] };
    const more = play(
      startOneMore({
        record: settled,
        world: worldOf({ evening: 6 }),
        minutes: 3,
        random: chanceOf(0.5),
      }),
    );
    expect(more.record.street.open).toEqual(evening.record.street.open);
    expect(more.record.owed.filter(({ kind }) => kind === "evening")).toEqual([]);
    expect(of(more, "done")[0]?.gecko).toBeUndefined();
  });

  test("a visit that the Learner left goes on before one more talk begins", () => {
    const record = startEvening({
      record: recordBefore(5),
      world: shortWorld(),
      minutes: 3,
      random: chanceOf(0.5),
    });
    expect(startOneMore({ record, world: shortWorld(), minutes: 3, random: chanceOf(0.5) })).toBe(
      record,
    );
  });
});

test("another place, another person and a fifth sentence each begin a new screen", () => {
  const told = [
    "One.",
    "Two.",
    "Three.",
    "Four.",
    "Five.",
    at("rain"),
    "In the rain.",
    says.ploy("hello#1"),
    says.golf("hello#1"),
  ];
  const evenings = [shortEvening(5, { answer: told }), shortEvening(6)];
  const { moments } = visit({ world: shortWorld({ scripts: { ...shortStreet, evenings } }) });
  const screens = moments.slice(0, 4).map((one) => [one.place, one.told.map(textOfTold).join(" ")]);
  expect(screens).toEqual([
    ["door", "One. Two. Three. Four."],
    ["door", "Five."],
    ["rain", "In the rain. Ploy: hello#1"],
    ["rain", "Golf: hello#1 Golf nods."],
  ]);
});

test("one screen has one place, one person who speaks, and four sentences at most", () => {
  for (const { evening } of street.evenings) {
    for (const { told } of visit({ minutes: 6, world: worldOf({ evening }) }).moments) {
      const voices = told.flatMap((one) => (one.is === "voice" ? [one.who.id] : []));
      expect(new Set(voices).size).toBeLessThan(2);
      expect(told.length - voices.length).toBeLessThan(5);
    }
  }
});
