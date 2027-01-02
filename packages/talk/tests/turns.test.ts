import { describe, expect, test } from "vitest";
import { talkToday, type SpeakMoment } from "../index.ts";
import {
  answer,
  askedAgain,
  at,
  choose,
  closing,
  dayQuestion,
  go,
  ifSaid,
  inMind,
  inTheEvening,
  large,
  lengths,
  lineOf,
  listenFirst,
  meaning,
  mistaken,
  needed,
  orBriefly,
  quote,
  remember,
  returnsHere,
  says,
  seen,
  toFamily,
  when,
  word,
  told,
  you,
  type WholeStory,
} from "../write.ts";
import {
  chanceOf,
  dayAfter,
  goodLearner,
  knows,
  libraryOf,
  memoryOf,
  of,
  play,
  recordBefore,
  shortEvening,
  shortStreet,
  tell,
  textOf,
  turnsOf,
  voicesOf,
  wholeEvening,
  worldOf,
  type Learner,
  type Played,
} from "./world.ts";
import { startEvening } from "../index.ts";

const resultsOf = ({ record }: Played) =>
  record.owed.flatMap((fact) => (fact.kind === "line" ? [`${fact.line} ${fact.result}`] : []));

const takingHelp: Learner = (moment) =>
  moment.kind === "speak" && moment.helped === "none" && moment.help !== undefined
    ? moment.help
    : goodLearner(moment);

const nodding = (times: number): Learner => {
  let nods = 0;
  return (moment) => {
    if (moment.kind !== "speak" || moment.letPass === undefined || nods >= times) {
      return goodLearner(moment);
    }
    nods += 1;
    return moment.letPass;
  };
};

describe("who speaks, and what it means here", () => {
  test("somebody has the name that the Learner could give them, until the story says who it is", () => {
    const played = tell([
      seen(says.golf("hello#1"), "A man at your door"),
      go("Open the door"),
      says.golf("brought-you-something"),
    ]);
    expect(voicesOf(played).map(({ who }) => who)).toEqual([
      { id: "golf", name: "A man at your door", pronoun: "him" },
      { id: "golf", name: "Golf", from: "next door", pronoun: "him" },
    ]);
  });

  test("a line has other English where the situation changes what it means", () => {
    const script = [
      meaning(
        { "paid-already": "It's paid already." },
        says.cook(["core-dont-have-to-pay", "paid-already"]),
      ),
      meaning({ "why#2": "It's nothing." }, you("why#2")),
    ];
    const first = tell(script, { library: libraryOf((line) => !line.startsWith("core-")) });
    expect(voicesOf(first)[0]).toMatchObject({ clip: { line: "paid-already" } });
    expect(voicesOf(first)[0]?.means).toBe("It's paid already.");
    expect(of(first, "grow")[0]?.means).toBe("It's nothing.");
    expect(of(first, "line")[0]?.means).toBe("It's nothing.");
    const other = tell(script, { memory: memoryOf({ "why#2": 1 }) });
    expect(voicesOf(other)[0]).not.toHaveProperty("means");
    expect(of(other, "speak")[0]?.means).toBe("It's nothing.");
  });

  test("a sentence can have a voice, and stands there without one when it can't be played", () => {
    const script = [quote(says.ploy("is-this-one-spicy#2"), "“Only a little,” says Ploy.")];
    const [told1] = tell(script).moments[0]?.told ?? [];
    expect(told1).toEqual({
      is: "sentence",
      text: "“Only a little,” says Ploy.",
      isNote: false,
      clip: { line: "is-this-one-spicy#2", voice: "female" },
    });
    const silent = tell(script, { library: libraryOf((line) => line !== "is-this-one-spicy#2") });
    expect(silent.moments[0]?.told[0]).not.toHaveProperty("clip");
  });

  test("the sentence that counts most on its screen says so", () => {
    const answers = { envelope: "cook" };
    const envelope = choose("envelope", "Who?", { cook: "Bpâa Noi" });
    const script = [
      "Two cards are left.",
      large("One chili less."),
      go("Go on"),
      large(told`Who tells everything to the others? ${word(envelope, "Nobody")}.`),
    ];
    const marked = tell(script, { answers }).moments.flatMap((moment) =>
      moment.told.map((one) => one.is === "sentence" && one.isLarge === true),
    );
    expect(marked.slice(0, 3)).toEqual([false, true, true]);
  });
});

describe("what the page does differently", () => {
  const meal = dayQuestion("meal", {
    about: "day",
    asks: [says.ploy("eaten-already#1")],
    list: "dishes",
    answers: {},
    after: [],
  });

  test("a low phone has a shorter sentence, also with the Learner's own word", () => {
    const script = [
      orBriefly("She has carried a whole bucket of ice up the stairs.", "She has carried ice."),
      orBriefly(told`Your ${word(meal, "food")} is ready.`, told`${word(meal, "Food")}!`),
      "No other words.",
    ];
    const [moment] = tell(script, { answers: { meal: "pizza" } }).moments;
    expect(moment?.told).toMatchObject([
      {
        text: "She has carried a whole bucket of ice up the stairs.",
        brief: "She has carried ice.",
      },
      { text: "Your food is ready.", brief: "Food!" },
      { text: "No other words." },
    ]);
    expect(moment?.told[2]).not.toHaveProperty("brief");
    const [short] = tell(script, { minutes: 1 }).moments;
    expect(short?.told[0]).toEqual({
      is: "sentence",
      text: "She has carried ice.",
      isNote: false,
    });
  });

  test("somebody leaves out the polite word when they speak to their family", () => {
    const script = [
      toFamily(says.driver("core-ill-go-tomorrow")),
      go("Go home"),
      says.driver("sorry"),
    ];
    const voices = voicesOf(tell(script));
    expect(voices[0]).toMatchObject({ isToFamily: true });
    expect(voices[1]).not.toHaveProperty("isToFamily");
  });
});

describe("what goes on without a question", () => {
  const box = choose("told-golf", "What do you do?", { tell: "Tell him", keep: "Keep it" });
  const cookHeard = inMind("cook-heard", "yes");
  const later = [
    when(box, { tell: ["Golf knows it."], keep: ["Nobody knows it."], unknown: ["Who knows?"] }),
    when(cookHeard, { yes: ["The cook?"], unknown: ["So who told him?"] }),
  ];

  test("the story can keep something in mind that nobody was asked", () => {
    expect(textOf(tell(later)).slice(0, 2)).toEqual(["Who knows?", "So who told him?"]);
    const kept = tell([remember(box, "keep"), remember(cookHeard, "yes"), ...later]);
    expect(textOf(kept).slice(0, 2)).toEqual(["Nobody knows it.", "The cook?"]);
  });

  test("a part can depend on whether the Learner has ever said a line", () => {
    const script = [ifSaid("delicious", { said: ["You know it."], never: ["It is new."] })];
    expect(textOf(tell(script))[0]).toBe("You know it.");
    expect(textOf(tell(script, { memory: memoryOf({ hello: 1 }) }))[0]).toBe("It is new.");
    const cant = tell(script, { library: libraryOf((line) => line !== "delicious") });
    expect(textOf(cant)[0]).toBe("It is new.");
  });
});

test("a way can end with a sentence of its own after “Done for now.”", () => {
  const box = choose("box", "What do you do?", { tell: "Tell him", keep: "Keep it" });
  const ways = when(box, { tell: [closing("Golf has heard it.")], keep: [], unknown: [] });
  const story: Partial<WholeStory> = {
    opens: { question: "Who knows it?", recap: "You had a secret.", done: "You have a secret." },
  };
  const ends = [0, 1].map((index) =>
    of(
      tell([box, ways], { story }, (moment) =>
        moment.kind === "choice" ? moment.options[index]?.press : goodLearner(moment),
      ),
      "done",
    ).map(({ done }) => done),
  );
  expect(ends).toEqual([["Golf has heard it."], ["You have a secret."]]);
});

const tired = dayQuestion("tired", {
  about: "day",
  asks: [says.golf("are-you-tired")],
  answers: {
    little: { say: "are-you-tired#1", after: [] },
    no: { say: "are-you-tired#2", after: [] },
  },
  after: [],
});

describe("a question about the day", () => {
  const where = dayQuestion("where", {
    about: "day",
    asks: [says.landlady("hello#1")],
    list: "days",
    answers: {},
    after: [],
  });

  test("any other answer can be told apart from none", () => {
    const ways = when(where, { market: ["The market."], other: ["Somewhere."], unknown: ["?"] });
    const answers = [{ where: "market" }, { where: "pool" }, {}];
    expect(answers.map((one) => textOf(tell([ways], { answers: one }))[0])).toEqual([
      "The market.",
      "Somewhere.",
      "?",
    ]);
  });

  test("the way on without an answer can have words of its own, and what is private isn't kept", () => {
    const married = dayQuestion("married", {
      about: "day",
      asks: [says.landlady("not-married-yet#1")],
      answers: {
        no: { words: "I'm not married yet.", after: ["“Me neither!”"] },
        yes: { words: "Yes, I am.", after: ["“Me too!”"] },
      },
      after: ["She smiles, too."],
      quiet: "Just smile",
      isPrivate: true,
    });
    const played = tell([married]);
    expect(of(played, "your-day")[0]?.quiet).toBe("Just smile");
    expect(played.record.owed.map(({ kind }) => kind)).not.toContain("my-day");
    expect(played.record.street.answers).toEqual({});
    const smiled = tell([married], {}, (moment) =>
      moment.kind === "your-day" ? moment.dontSay : goodLearner(moment),
    );
    expect(textOf(smiled)).toContain("She smiles, too.");
    expect(of(tell([tired]), "your-day")[0]).not.toHaveProperty("quiet");
  });
});

const speakIn = (played: Played): readonly SpeakMoment[] => of(played, "speak");

describe("a question that somebody asks again", () => {
  const again = askedAgain(tired, { why: "It is your day. Tell him:" });

  test("has two right lines, and without help the one of last time counts", () => {
    const last = tell([says.golf("are-you-tired"), again], {
      answers: { tired: "are-you-tired#2" },
    });
    expect(speakIn(last)[0]).toMatchObject({ line: "are-you-tired#2", showsMeaning: false });
    expect(speakIn(last)[0]).not.toHaveProperty("either");
    expect(resultsOf(last)).toEqual(["are-you-tired#2 passed"]);
    expect(speakIn(tell([again]))[0]?.line).toBe("are-you-tired#1");
  });

  test("the first help shows both, and the one that the Learner takes is today's answer", () => {
    const played = tell([says.golf("are-you-tired"), again], {}, (moment) => {
      if (moment.kind !== "speak") return goodLearner(moment);
      if (moment.helped === "none") return moment.help;
      return moment.either?.at(-1)?.press ?? goodLearner(moment);
    });
    const [first, helped, taken] = speakIn(played);
    expect([first?.helped, helped?.helped, taken?.helped]).toEqual(["none", "meaning", "meaning"]);
    expect(helped).toMatchObject({
      why: "It is your day. Tell him:",
      either: [{ line: "are-you-tired#1" }, { line: "are-you-tired#2" }],
    });
    expect(taken).toMatchObject({ line: "are-you-tired#2" });
    expect(taken).not.toHaveProperty("either");
    expect(resultsOf(played)).toEqual(["are-you-tired#2 unsure"]);
    expect(played.record.owed).toContainEqual(
      expect.objectContaining({
        kind: "my-day",
        questionId: "tired",
        questionLine: "are-you-tired",
        askedBy: "Golf",
        answer: { id: "no", line: "are-you-tired#2" },
      }),
    );
    expect(played.record.street.answers["tired"]?.id).toBe("no");
  });

  test("whoever has never said either gets one as a new line", () => {
    expect(turnsOf(tell([again], { memory: memoryOf({ hello: 1 }) }))[0]).toBe(
      "new are-you-tired#1",
    );
  });
});

describe("a mistake that the story can't leave there", () => {
  const good = mistaken(says.cook("wasnt-it-good"), {
    believes: "It wasn't good.",
    situation: ["She has heard only the “but”."],
    answer: answer("delicious"),
    nodded: ["Now she believes it.", go("Tell her after all")],
    tellsAfterAll: true,
    instead: [],
  });

  test("whoever nods sees what it does, and then tells them, once and as unsure", () => {
    const nodded = tell([good, "She laughs."], {}, nodding(9));
    const [first, second] = of(nodded, "speak");
    expect(first?.letPass).toBeDefined();
    expect(second).toMatchObject({ line: "delicious", told: first?.told });
    expect(second).not.toHaveProperty("letPass");
    expect(textOf(nodded)).toEqual([
      "Bpâa Noi: wasnt-it-good",
      "She has heard only the “but”.",
      "Now she believes it.",
      "[Tell her after all]",
      "Bpâa Noi: wasnt-it-good",
      "She has heard only the “but”.",
      "She laughs.",
      "Question 7?",
    ]);
    expect(resultsOf(nodded)).toEqual(["delicious unsure"]);
    expect(textOf(tell([good, "She laughs."]))).toHaveLength(4);
  });

  const envelope = choose("envelope", "Who?", { cook: "Bpâa Noi" });
  const call = mistaken(seen(says.somebody("word-spicy"), "A man", "at the first table"), {
    believes: "You ordered it spicy.",
    situation: ["That is all she hears."],
    answer: answer("not-spicy"),
    nodded: ["Six chillies go into the pan.", go("Tell her after all")],
    tellsAfterAll: true,
    near: {
      right: "not-spicy",
      spoke: {
        tells: ["She laughs.", "One small word got lost."],
        go: told`${word(envelope, "watch")} her cook`,
      },
      whenRight: ["It came out right, for once.", go("Watch her cook")],
    },
    instead: [],
  });

  test("an order that lost a word shows both, also after nodding", () => {
    for (const learner of [goodLearner, nodding(1)]) {
      const pair = of(tell([call], {}, learner), "line").at(-1);
      expect(pair).toMatchObject({
        clip: { line: "not-spicy" },
        pair: { who: { name: "A man", from: "at the first table" }, clip: { line: "word-spicy" } },
        told: [{ text: "She laughs." }, { text: "One small word got lost." }],
        go: "Watch her cook",
      });
      expect(pair).not.toHaveProperty("tellAfterAll");
    }
    expect(textOf(tell([call], {}, nodding(1)))).toContain("Six chillies go into the pan.");
  });

  test("whoever has never said the line hears what it changed, too, and not when nothing was wrong", () => {
    const today = { day: dayAfter(-1), lines: [{ line: "hello", returns: 0 }] };
    for (const [street, kind] of [
      [{}, "new"],
      [{ today }, "after"],
    ] as const) {
      const on = (chance: number) =>
        tell([call], { memory: memoryOf({ hello: 1 }), minutes: 1, chance, street });
      expect(turnsOf(on(0.5))).toEqual([`${kind} not-spicy`]);
      expect(textOf(on(0.5))).toEqual(
        expect.arrayContaining(["She laughs.", "One small word got lost.", "[Watch her cook]"]),
      );
      expect(textOf(on(0.1))).not.toContain("One small word got lost.");
    }
  });

  test("one time in three it comes out right, and nodding is then as good as saying it", () => {
    for (const learner of [nodding(1), nodding(0)]) {
      const right = tell([call], { chance: 0.1 }, learner);
      expect(voicesOf(right)[0]?.clip.line).toBe("not-spicy");
      expect(textOf(right)).toContain("It came out right, for once.");
      expect(textOf(right)).not.toContain("Six chillies go into the pan.");
      expect(of(right, "line").filter(({ pair }) => pair)).toEqual([]);
    }
  });
});

describe("what the story puts into a place", () => {
  test("stands in the picture until the story is somewhere else, and makes a new screen", () => {
    const played = tell([
      at("door"),
      "You come home.",
      at("door", "suitcase"),
      "A suitcase stands there.",
      at("stall"),
      "You take it along.",
    ]);
    expect(played.moments.slice(0, 3).map(({ place, things }) => [place, things])).toEqual([
      ["door", undefined],
      ["door", ["suitcase"]],
      ["stall", undefined],
    ]);
  });

  test("is there in the evening light until the story says otherwise, also after a line from elsewhere", () => {
    const script = [
      inTheEvening(at("traffic", "food-box")),
      "A red light.",
      go("Wait"),
      returnsHere,
      "It is late.",
      at("traffic"),
      "The next day he drives you again.",
    ];
    const { moments } = tell(script, { memory: memoryOf({ "no-bag": 4 }, ["no-bag"]) });
    const scenes = moments.map(({ place, things = [], isEvening = false }) =>
      [place, ...things, isEvening ? "late" : "by day"].join(", "),
    );
    const changes = scenes.filter((scene, index) => scene !== scenes[index - 1]);
    expect(changes.slice(0, 4)).toEqual([
      "traffic, food-box, late",
      "market, by day",
      "traffic, food-box, late",
      "traffic, by day",
    ]);
  });

  test("the evening light alone makes a new screen, too", () => {
    const script = [at("traffic"), "A red light.", inTheEvening(at("traffic")), "And one more."];
    expect(tell(script).moments[0]?.told).toHaveLength(1);
  });
});

describe("the words before a new line", () => {
  test("say that the voice comes first, and whether one tells or asks", () => {
    const script = [
      says.cook("hello#1"),
      you("live-here"),
      you("whats-good"),
      you("whats-this", "Ask her back:"),
      listenFirst("slept-well", "Say it with her:"),
    ];
    expect(of(tell(script), "grow").map(({ asks }) => asks)).toEqual([
      "Listen first, then tell her:",
      "Listen first, then ask her:",
      "Listen first, then ask her back:",
      "Say it with her:",
    ]);
  });

  test("don't send anybody to a voice for a word of their own, because it has none", () => {
    const script = [says.cook("hello#1"), you(lineOf(tired, "delicious"))];
    const answers = { tired: { id: "own", words: "a bit", times: 1 } };
    expect(of(tell(script, { street: { answers } }), "say-after")[0]).toMatchObject({
      ownWord: "a bit",
      asks: "Tell her:",
    });
  });

  test("stand before the line itself when they end with a colon, and a new one is still heard first", () => {
    const script = [says.golf("hello#1"), you("delicious", "And now the truth:")];
    expect(of(tell(script), "speak")[0]?.asks).toBe("And now the truth:");
    expect(of(tell(script, { memory: memoryOf({ hello: 1 }) }), "grow")[0]?.asks).toBe(
      "Listen first, then tell him:",
    );
    const fromMemory = [says.golf("hello#1"), answer("delicious", { asks: "And now the truth:" })];
    const headings = of(tell(fromMemory, {}, takingHelp), "speak").map(({ asks }) => asks);
    expect(headings).toEqual(["And now the truth:", "And now the truth:"]);
  });

  test("come only with a line that is new or that somebody may have forgotten", () => {
    const script = [says.cook("hello#1"), you("delicious"), you("eaten-yet", "What do you ask?")];
    const memory = memoryOf({ delicious: 1, "eaten-yet": 1 });
    expect(of(tell(script, { memory }), "speak").map(({ asks }) => asks)).toEqual([
      "Tell her:",
      "What do you ask?",
    ]);
    const back = { day: dayAfter(8), memory };
    expect(of(tell(script, back), "say-after")[0]?.asks).toBe("Listen first, then ask her:");
  });

  test("ask what they say, and once the English stands there they say it with the line", () => {
    const script = [
      says.cook("hello#1"),
      answer("delicious"),
      answer("eaten-yet", { asks: "What does everybody ask here?" }),
      answer("whats-good", { asks: "Ask her back:" }),
    ];
    const memory = memoryOf({ delicious: 1, "eaten-yet": 1, "whats-good": 1 });
    const headings = of(tell(script, { memory }, takingHelp), "speak").map(({ asks }) => asks);
    expect(headings).toEqual(
      [
        ["What do you tell her?", "Tell her:"],
        ["What does everybody ask here?", "Ask her:"],
        ["Ask her back:", "Ask her back:"],
      ].flat(),
    );
  });
});

describe("a visit without room for a new line", () => {
  const due = ["no-bag", "no-rice", "check-bill", "im-good", "so-full", "im-sleepy", "my-name-sam"];
  const steps = Object.fromEntries(due.map((line) => [line, 2]));
  const full = memoryOf({ ...steps, takeaway: 1, "stop-here": 1 }, [
    ...due,
    "takeaway",
    "stop-here",
  ]);
  const script = [
    lengths({
      short: ["One minute."],
      long: ["Three minutes."],
      withoutNew: ["Go with her."],
    }),
    says.ploy("lets-go-eat"),
    you("live-here"),
    needed(you("not-spicy")),
  ];

  test("has words of its own, and only the line that the story needs is new", () => {
    expect(textOf(tell(script))[0]).toBe("Three minutes.");
    expect(textOf(tell(script, { minutes: 1 }))[0]).toBe("One minute.");
    for (const minutes of [3, 6] as const) {
      const played = tell(script, { memory: full, minutes });
      expect(textOf(played)[0]).toBe("Go with her.");
      expect(turnsOf(played)).toEqual(expect.arrayContaining(["after live-here", "new not-spicy"]));
    }
    const short = tell(script, { memory: full, minutes: 1 });
    expect(textOf(short)[0]).toBe("One minute.");
    expect(turnsOf(short)).toEqual(expect.arrayContaining(["after live-here", "after not-spicy"]));
    expect(textOf(tell(script, { memory: knows, day: dayAfter(8) }))).toContain("Go with her.");
  });
});

test("somebody has it wrong, and the Learner tells it to another one who is there", () => {
  const script = [
    says.cook("hello#1"),
    mistaken(seen(says.somebody("word-spicy"), "A man"), {
      believes: "You ordered it spicy.",
      situation: [],
      answer: answer("not-spicy"),
      to: "cook",
      nodded: [],
      instead: [],
    }),
  ];
  const [turn] = of(tell(script), "speak");
  expect(turn).toMatchObject({
    to: { id: "cook" },
    asks: "What do you tell her?",
    belief: { who: { name: "A man" } },
  });
});

describe("what Today says before a visit", () => {
  const dinner = dayQuestion("dinner", {
    about: "day",
    asks: [says.ploy("eaten-already#1")],
    list: "dishes",
    answers: {},
    after: [],
  });
  const before = {
    place: "door",
    things: ["suitcase"],
    isEvening: true,
    last: "You told Ploy what you had:",
    said: dinner,
    question: "Who knows it now?",
  } as const;
  const evenings = [
    shortEvening(4, {
      opens: {
        turns: [],
        question: "Who will know it?",
        recap: "You told Ploy what you had eaten.",
        errand: { line: "how-much", words: "If you buy something tomorrow:" },
      },
    }),
    { ...wholeEvening(5), today: before },
  ];
  const world = worldOf({ evening: 5, scripts: { ...shortStreet, evenings }, memory: knows });
  const record = recordBefore(5, {
    answers: { dinner: { id: "khao-pad", words: "fried rice", line: "order-khao-pad", times: 1 } },
    open: {
      question: "Who will know it?",
      recap: "You told Ploy what you had eaten.",
      last: null,
      said: null,
      evening: 4,
    },
  });

  test("is written for the next Evening, with the Learner's own answer", () => {
    expect(talkToday(record, world)).toMatchObject({
      state: "ready",
      place: "door",
      things: ["suitcase"],
      isEvening: true,
      open: {
        question: "Who knows it now?",
        last: "You told Ploy what you had:",
        said: "order-khao-pad",
        recap: "You told Ploy what you had eaten.",
      },
    });
    const { answers: _, ...street } = record.street;
    const other = { ...record, street: { ...street, answers: {} } };
    expect(talkToday(other, world).open).toMatchObject({ last: "You told Ploy what you had." });
    expect(talkToday(other, world).open).not.toHaveProperty("said");
  });

  test("right after a visit it is what stays open, with a line for tomorrow that they have said", () => {
    const done = { ...record, street: { ...record.street, doneOn: world.day } };
    expect(talkToday(done, world)).toMatchObject({
      state: "done",
      open: { question: "Who will know it?" },
    });
    expect(talkToday(done, world)).not.toHaveProperty("errand");
    const memory = memoryOf({ "how-much": 1 });
    expect(talkToday(done, { ...world, memory }).errand).toEqual({
      line: "how-much",
      words: "If you buy something tomorrow:",
    });
    expect(talkToday(record, { ...world, memory })).not.toHaveProperty("errand");
  });
});

const silent: Learner = (moment) =>
  "cannotTalk" in moment ? moment.cannotTalk : goodLearner(moment);

test("whoever is never asked to speak passes a line also where its English stood there", () => {
  const script = [says.cook("hello#1"), you("delicious"), answer("not-spicy")];
  expect(resultsOf(tell(script, { isSilent: true }, silent))).toEqual([
    "delicious passed",
    "not-spicy passed",
  ]);
  expect(resultsOf(tell(script, {}, silent))).toEqual(["delicious unsaid", "not-spicy unsaid"]);
});

test("a visit that was left in the middle of it goes on with every new kind of turn", () => {
  const world = worldOf({
    evening: 5,
    memory: knows,
    scripts: {
      ...shortStreet,
      evenings: [wholeEvening(5, [askedAgain(tired, {}), at("door", "bag"), large("One.")])],
    },
  });
  const started = startEvening({
    record: recordBefore(5),
    world,
    minutes: 3,
    random: chanceOf(0.5),
  });
  const stored: typeof started = JSON.parse(JSON.stringify(started));
  expect(play(stored).moments).toEqual(play(started).moments);
});
