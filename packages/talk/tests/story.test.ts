import { describe, expect, test } from "vitest";
import {
  afterMove,
  clipsAhead,
  linesToLoad,
  momentNow,
  parseTalkRecord,
  settleFacts,
  startEvening,
  startOneMore,
  canTellStory,
  talkToday,
  type Fact,
  type Moment,
  type Move,
  type TalkLibrary,
  type TalkRecord,
} from "../index.ts";
import { street } from "../street.ts";
import {
  again,
  answer,
  at,
  choose,
  chooseLine,
  dayQuestion,
  go,
  lineOf,
  mistaken,
  says,
  told,
  when,
  word,
  you,
  type EveningScript,
  type Scripts,
} from "../write.ts";
import {
  chanceOf,
  day,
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
  turnsOf,
  visit,
  voicesOf,
  wholeEvening,
  worldOf,
  type Learner,
} from "./world.ts";

const dinner = dayQuestion("dinner", {
  about: "day",
  asks: [says.ploy("eaten-already#1")],
  list: "dishes",
  answers: {},
  after: [],
});

const afterTheLast = street.evenings.length + 1;

const choosing =
  (...wanted: readonly string[]): Learner =>
  (moment) =>
    (moment.kind === "choice" && moment.options.find(({ id }) => wanted.includes(id))?.press) ||
    goodLearner(moment);

function evenings(scripts: Scripts, numbers: readonly number[], learner?: Learner) {
  let record: TalkRecord = recordBefore(numbers[0] ?? 1);
  return numbers.map((evening, index) => {
    const world = worldOf({ evening, scripts, day: dayAfter(index) });
    const played = visit({ record, world }, learner);
    record = { ...played.record, owed: [] };
    return textOf(played);
  });
}

const awayFor = (days: number) =>
  talkToday(recordBefore(4), worldOf({ evening: 4, day: dayAfter(days - 1) })).away;

const nods: Learner = (moment) =>
  moment.kind === "speak" && moment.letPass ? moment.letPass : goodLearner(moment);

const nameOn = (evening: number) =>
  textOf(
    visit({
      world: shortWorld({ evening, memory: memoryOf({ "check-bill": 4 }, ["check-bill"]) }),
    }),
  ).find((text) => text.endsWith("check-bill#1"));

describe("who is who", () => {
  test("people have the name that the Learner knows by now", () => {
    expect([nameOn(4), nameOn(7)]).toEqual(["The cook: check-bill#1", "Bpâa Noi: check-bill#1"]);
  });

  test("nobody speaks in a scene before the Learner has met them", () => {
    for (const evening of [1, 2]) {
      const memory = memoryOf({ hello: 1 });
      const record = recordBefore(evening);
      for (let talks = 0; talks < 12; talks += 1) {
        const visits = { ...record, street: { ...record.street, visits: talks } };
        const world = worldOf({ evening, memory });
        const more = play(
          startOneMore({ record: visits, world, minutes: 6, random: chanceOf(0.5) }),
        );
        const names = voicesOf(more).map(({ who }) => who.id);
        const strangers = evening === 1 ? ["golf", "landlady"] : ["golf"];
        expect(names.filter((name) => strangers.includes(name))).toEqual([]);
      }
    }
  });
});

describe("the first talk", () => {
  test("is the one of whoever the Learner chose, and the landlady knows something from it", () => {
    const withCook = visit({ record: newRecord }, choosing("cook"));
    expect(textOf(withCook)).toContain("Your plate is ready.");
    expect(textOf(withCook)).toContain("Only the cook saw your plate.");
    expect(of(withCook, "done")[0]?.question).toBe("Who told this woman about you?");
  });

  test("a line that grew in it comes from memory in the same talk", () => {
    expect(turnsOf(visit({ record: newRecord })).slice(0, 5)).toEqual([
      "new hello",
      "new there-yet#1",
      "new and-you",
      "hello",
      "there-yet#1",
    ]);
  });
});

const thirdEvening = (learner: Learner) =>
  visit({ world: shortWorld({ evening: 3 }) }, learner).record;

const nextDay = (record: TalkRecord, learner?: Learner) =>
  visit({ record, world: shortWorld({ evening: 4, day: dayAfter(1) }) }, learner);

const daysTold = ({ owed }: TalkRecord) => owed.filter(({ kind }) => kind === "my-day");

const askedFirst = (minutes: 1 | 3, ...dayQuestions: Scripts["dayQuestions"]) => {
  const scripts = { ...shortStreet, dayQuestions, smallTalks: [] };
  const world = shortWorld({ scripts, memory: memoryOf({ hello: 1 }) });
  return of(visit({ minutes, world }), "your-day")[0]?.questionId;
};

describe("the Learner's own life", () => {
  test("every third Evening asks what comes next, and the next visit asks how it went, once", () => {
    const after = nextDay(thirdEvening(choosing("lunch")));
    const [asked] = of(after, "your-day");
    expect(asked?.questionId).toBe("lunch-news");
    expect(asked?.sentences.map(({ id, hear }) => [id, hear?.line])).toEqual([
      ["eaten", "eaten-already"],
      ["not-yet", "there-yet#1"],
      ["work", "cant-go-today"],
      ["fast", undefined],
    ]);
    const later = visit({ record: after.record, world: shortWorld({ day: dayAfter(2) }) });
    expect(of(later, "your-day").map((one) => one.questionId)).not.toContain("lunch-news");
  });

  test("one minute asks what comes next only when nothing else stays open, and then without a rehearsal", () => {
    const rehearsal = "You want to ask a colleague whether it is time for lunch.";
    const comesNext = (evening: number, scripts: Scripts) => {
      const world = shortWorld({ evening, scripts });
      const played = visit({ minutes: 1, world }, choosing("lunch"));
      const isAsked = of(played, "choice").some(({ beat }) => beat === "stays-open");
      return [isAsked, textOf(played).includes(rehearsal)];
    };
    const onlyOne = { ...shortStreet, evenings: [shortEvening(3)] };
    expect(comesNext(3, shortStreet)).toEqual([false, false]);
    expect(comesNext(3, onlyOne)).toEqual([true, false]);
    expect(comesNext(4, onlyOne)).toEqual([true, true]);
  });

  test("nobody asks what comes next when the next Evening has no place to ask how it went", () => {
    const scripts = { ...shortStreet, evenings: [shortEvening(3), wholeEvening(4)] };
    const played = visit({ world: shortWorld({ evening: 3, scripts }) });
    expect(of(played, "choice").map(({ beat }) => beat)).not.toContain("stays-open");
    expect(of(played, "done")[0]?.question).toBe("Question 3?");
  });

  test("“I didn't ask” goes on with a question of its own, and nobody asks why", () => {
    const after = nextDay(thirdEvening(choosing("lunch")), (moment) =>
      moment.kind === "your-day" && moment.notThisTime !== undefined
        ? moment.notThisTime
        : goodLearner(moment),
    );
    expect(of(after, "your-day").map(({ questionId }) => questionId)).toEqual([
      "lunch-news",
      "own-lunch",
    ]);
    expect(textOf(after).join(" ")).not.toMatch(/why/i);
  });

  const asksAboutDinner = {
    ...shortStreet,
    evenings: [
      shortEvening(5, {
        yourDay: dinner,
        opens: {
          turns: [told`Only Ploy knows that you had ${word(dinner, "dinner")}.`],
          question: "Who knows it next time?",
          recap: "You told Ploy about your dinner.",
        },
      }),
      shortEvening(6),
    ],
  };

  test("whoever doesn't want to say goes on, and the street no longer tells an old answer", () => {
    const world = shortWorld({ scripts: asksAboutDinner });
    const answered = visit({ world });
    const { open } = recordBefore(5).street;
    const before = { ...newRecord, street: { ...answered.record.street, open } };
    const silent = visit({ record: before, world }, (moment) =>
      moment.kind === "your-day" ? moment.dontSay : goodLearner(moment),
    );
    expect(textOf(answered)).toContain("Only Ploy knows that you had fried rice with chicken.");
    expect(textOf(silent)).toContain("Only Ploy knows that you had dinner.");
  });

  const riceWithChicken = {
    id: "order-khao-pad-chicken",
    words: "fried rice with chicken",
    line: "order-khao-pad-chicken",
    picture: "khao-pad",
  };

  test("what the Learner told about their day is owed to My Days, with who asked it and when", () => {
    const { record } = visit({ world: shortWorld({ scripts: asksAboutDinner }) });
    const evening = { askedBy: "Ploy", questionLine: "eaten-already#1", evening: 5, day };
    expect(daysTold(record)).toEqual([
      expect.objectContaining({ questionId: "dinner", answer: riceWithChicken, ...evening }),
    ]);
    const nobodySays = shortWorld({
      scripts: { ...asksAboutDinner, dayQuestions: [dinner], exchanges: [] },
    });
    const more = startOneMore({
      record: recordBefore(5),
      world: nobodySays,
      minutes: 3,
      random: chanceOf(0.5),
    });
    const [inOneMore] = daysTold(play(more).record);
    expect(inOneMore).toMatchObject({ questionId: "dinner", askedBy: "Ploy" });
    expect(inOneMore).not.toHaveProperty("evening");
  });

  test("an answer keeps its own English in the next Evening, in anybody's mouth, and in My Days", () => {
    const where = dayQuestion("where", {
      about: "memories",
      asks: [says.ploy("hello#1")],
      list: "days",
      answers: {},
      after: [],
    });
    const later = [says.golf(lineOf(where, "great")), answer(lineOf(where, "great"))];
    const usual = libraryOf();
    const means = "I went to the market.";
    const library: TalkLibrary = {
      ...usual,
      answersIn: (list) => usual.answersIn(list).map((one) => ({ ...one, means })),
    };
    const scripts = {
      ...shortStreet,
      evenings: [wholeEvening(5, [where]), wholeEvening(6, later)],
    };
    const first = visit({ world: shortWorld({ scripts, library }) });
    expect(first.record.owed).toContainEqual(
      expect.objectContaining({ answer: expect.objectContaining({ id: "market", means }) }),
    );
    const world = shortWorld({ evening: 6, day: dayAfter(1), scripts, library });
    const second = visit({ record: parseTalkRecord(JSON.stringify(first.record)), world });
    expect(voicesOf(second)[0]).toMatchObject({ clip: { line: "where-off-to#2" }, means });
    const own = second.moments.find(({ kind }) => kind === "speak" || kind === "say-after");
    expect(own).toMatchObject({ means });
  });

  test("a picture that the Learner takes back never reaches My Days, also when the app writes at once", () => {
    const world = shortWorld({ scripts: asksAboutDinner });
    const written: Fact[] = [];
    let hasChanged = false;
    let record = startEvening({
      record: recordBefore(5),
      world,
      minutes: 3,
      random: chanceOf(0.5),
    });
    for (let moment = momentNow(record); moment?.kind !== "done"; moment = momentNow(record)) {
      if (moment === undefined) break;
      const takesBack: Move | undefined =
        !hasChanged && "change" in moment ? moment.change : undefined;
      const wayOn = hasChanged && moment.kind === "your-day" ? moment.dontSay : goodLearner(moment);
      const move = takesBack ?? wayOn;
      if (move === undefined) break;
      hasChanged ||= takesBack !== undefined;
      record = afterMove(record, move, day);
      written.push(...record.owed);
      record = settleFacts(record, record.owed);
    }
    expect(hasChanged).toBe(true);
    expect(written.map(({ kind }) => kind)).toContain("line");
    expect(written.map(({ kind }) => kind)).not.toContain("my-day");
  });

  test("what the Learner says next about the same thing comes with it, and what they say later doesn't", () => {
    const after = [says.ploy("hello#1"), you("delicious")];
    const whole = [{ ...dinner, after }, you("thank-you")];
    const scripts = { ...asksAboutDinner, evenings: [wholeEvening(5, whole)] };
    const { record } = visit({ world: shortWorld({ scripts }) });
    expect(daysTold(record)).toEqual([
      expect.objectContaining({ answer: riceWithChicken, day }),
      expect.objectContaining({ answer: riceWithChicken, day, more: "delicious" }),
    ]);
  });

  test("whoever leaves after the picture has told it, on the day on which they chose it", () => {
    const world = shortWorld({ scripts: asksAboutDinner });
    const { record: left } = visit({ world }, (moment) =>
      "change" in moment ? undefined : goodLearner(moment),
    );
    expect(daysTold(left)).toEqual([]);
    const late = { ...world, day: dayAfter(3) };
    const goesOn = play(left, goodLearner, dayAfter(3));
    const anew = visit({ record: left, world: late, isAnew: true }, () => undefined);
    for (const { record } of [goesOn, anew]) {
      expect(daysTold(record)).toEqual([expect.objectContaining({ answer: riceWithChicken, day })]);
    }
  });

  test("“Change” goes back to the question, and nothing of the first answer stays", () => {
    const world = shortWorld({ scripts: asksAboutDinner });
    let changes = 0;
    const changed = visit({ world }, (moment) => {
      if ("change" in moment && moment.change !== undefined && changes === 0) {
        changes += 1;
        return moment.change;
      }
      if (moment.kind === "your-day" && changes === 1) return moment.pictures[1]?.press;
      return goodLearner(moment);
    });
    expect(of(changed, "your-day").map(({ questionId }) => questionId)).toEqual([
      "dinner",
      "dinner",
    ]);
    expect(textOf(changed)).toContain("Only Ploy knows that you had pizza.");
    expect(daysTold(changed.record)).toEqual([
      expect.objectContaining({ answer: { id: "pizza", words: "pizza", picture: "pizza" } }),
    ]);
  });

  test("whoever taps “Change” and then the same picture told it once", () => {
    const world = shortWorld({ scripts: asksAboutDinner });
    let changes = 0;
    const { record } = visit({ world }, (moment) => {
      if (!("change" in moment) || moment.change === undefined || changes > 1) {
        return goodLearner(moment);
      }
      changes += 1;
      return moment.change;
    });
    expect(changes).toBe(2);
    expect(record.street.answers["dinner"]?.times).toBe(1);
  });

  test("one minute asks first what the Learner can answer already, and a picture always can be", () => {
    const asks = [says.cook("hello#1")];
    const withWords = (id: string, one: string, other: string) =>
      dayQuestion(id, {
        about: "day",
        asks,
        answers: { one: { say: one, after: [] }, other: { say: other, after: [] } },
        after: [],
      });
    const inPictures = dayQuestion("meal", {
      about: "taste",
      asks,
      list: "dishes",
      answers: {},
      after: [],
    });
    const isNew = withWords("new", "no-bag", "yes-please");
    const isKnown = withWords("known", "hello", "no-rice");
    expect(askedFirst(3, isNew, isKnown)).toBe("new");
    expect(askedFirst(1, isNew, isKnown)).toBe("known");
    expect(askedFirst(1, isNew, inPictures)).toBe("meal");
  });

  test("the questions about the day take turns", () => {
    const asked: string[] = [];
    let record = recordBefore(4);
    for (let days = 0; days < 12; days += 1) {
      const world = worldOf({ evening: afterTheLast, day: dayAfter(days) });
      const played = visit({ record, world }, choosing("nobody"));
      asked.push(...of(played, "your-day").map((one) => one.questionId));
      record = { ...played.record, owed: [] };
    }
    const questions = asked.filter((one) => one !== "nobody-news");
    expect(new Set(questions).size).toBe(questions.length);
    expect(questions.length).toBeGreaterThan(8);
  });
});

const upToNow = { ...shortStreet, evenings: [shortEvening(16), shortEvening(17)] };

const lastOne = () =>
  visit({ world: worldOf({ evening: 17, scripts: upToNow }) }, choosing("stall"));

describe("when the story has no next Evening", () => {
  test("the last one is told, and the Learner's own life is what stays open", () => {
    const played = lastOne();
    expect(textOf(played)[0]).toBe("The answer of Evening 17.");
    expect(played.record.owed).toContainEqual(
      expect.objectContaining({ kind: "evening", evening: 17 }),
    );
    expect(of(played, "done")[0]?.question).toBe("What will be on your plate?");
    const next = visit({
      record: played.record,
      world: worldOf({ evening: 18, scripts: upToNow, day: dayAfter(1) }),
    });
    expect(next.moments[0]).toMatchObject({ beat: "answer" });
    expect(of(next, "your-day")[0]).toMatchObject({ questionId: "stall-news", beat: "answer" });
    expect(next.record.owed.filter(({ kind }) => kind === "evening").length).toBe(1);
    expect(of(next, "done")[0]?.question).toBeDefined();
  });

  for (const evening of [shortEvening, wholeEvening]) {
    test(`once there is a script again, somebody asks how it went, and one sentence says where the story was (${evening.name})`, () => {
      const scripts = { ...upToNow, evenings: [...upToNow.evenings, evening(18), evening(19)] };
      const next = visit({
        record: lastOne().record,
        world: worldOf({ evening: 18, scripts, day: dayAfter(1) }),
      });
      const questions = of(next, "your-day");
      expect(questions[0]).toMatchObject({ questionId: "stall-news", beat: "answer" });
      expect(questions.filter(({ questionId }) => questionId === "stall-news")).toHaveLength(1);
      const text = textOf(next);
      const recap = text.indexOf("Recap 17.");
      expect(recap).toBeGreaterThan(0);
      expect(text[recap + 1]).toBe("The answer of Evening 18.");
    });

    test(`whoever told the last Evening on another phone hears where the story was (${evening.name})`, () => {
      const scripts = { ...shortStreet, evenings: [evening(8), evening(9), evening(10)] };
      const world = worldOf({ evening: 9, scripts });
      expect(textOf(visit({ record: recordBefore(6), world })).slice(0, 2)).toEqual([
        "Recap 8.",
        "The answer of Evening 9.",
      ]);
      expect(textOf(visit({ record: recordBefore(9), world }))[0]).toBe("The answer of Evening 9.");
    });
  }
});

const mangoDay = (text: string) => ({
  place: "door" as const,
  answer: [text],
  opens: { turns: [], question: "And then?", recap: "Mangoes." },
});

describe("what later Evenings need", () => {
  test("a line of the Learner goes round: chosen, told bigger, and weeks later in somebody else's mouth", () => {
    const first = chooseLine(
      "first-telling",
      "You say one line. Which one?",
      {
        hot: "so-hot-today",
        learning: "learning-thai",
        like: "yes-i-like-it",
        walk: "out-for-walk",
      },
      { offers: "known" },
    );
    const scripts: Scripts = {
      ...street,
      evenings: [
        shortEvening(19, {
          opens: { turns: [first], question: "And now?", recap: "You told one line." },
        }),
        shortEvening(20, {
          answer: [
            when(first, {
              hot: ["Golf's fan stands in front of your door."],
              learning: ["Everybody speaks very slowly."],
              like: ["You get a contract for five years."],
              walk: ["Six people walk behind you."],
              unknown: ["The whole street knows it."],
            }),
          ],
        }),
        shortEvening(44, { answer: [again(says.driver(lineOf(first, "hello")))] }),
        shortEvening(45),
      ],
    };
    const memory = memoryOf({ "learning-thai": 2, "out-for-walk": 1 });
    const world = worldOf({ evening: 19, scripts, memory });
    const chosen = visit({ record: recordBefore(19), world }, choosing("learning"));
    const offered = of(chosen, "choice").find(
      ({ asks }) => asks === "You say one line. Which one?",
    );
    expect(offered?.options.map(({ id }) => id)).toEqual(["learning", "walk"]);
    const next = visit({
      record: chosen.record,
      world: { ...world, evening: 20, day: dayAfter(1) },
    });
    expect(textOf(next)).toContain("Everybody speaks very slowly.");
    const late = visit({ record: next.record, world: { ...world, evening: 44, day: dayAfter(2) } });
    expect(voicesOf(late).find(({ isAgain }) => isAgain)).toMatchObject({
      clip: { line: "learning-thai", voice: "male" },
      isAgain: true,
    });
    const otherPhone = visit({ world: { ...world, evening: 44 }, record: recordBefore(44) });
    expect(voicesOf(otherPhone).find(({ isAgain }) => isAgain)?.clip).toEqual({
      line: "hello",
      voice: "male",
    });
  });

  test("a choice of one Evening decides the next one", () => {
    const golfHears = choose("golf-hears", "Who tells Golf?", {
      you: "I do.",
      nobody: "Nobody does.",
    });
    const scripts: Scripts = {
      ...street,
      evenings: [
        shortEvening(56, {
          opens: { turns: [golfHears], question: "And Golf?", recap: "You decided." },
        }),
        shortEvening(57, {
          answer: [
            when(golfHears, {
              you: ["He goes out."],
              nobody: ["He can't stand it."],
              unknown: ["He knows."],
            }),
            told`You said: ${word(golfHears, "nothing")}`,
          ],
        }),
        shortEvening(58),
      ],
    };
    const [, next] = evenings(scripts, [56, 57], choosing("nobody"));
    expect(next).toContain("He can't stand it.");
    expect(next).toContain("You said: Nobody does.");
  });

  test.each([
    { form: "framed", evening: shortEvening },
    { form: "whole", evening: wholeEvening },
  ])(
    "days between two Evenings come one a day, and whoever misses one hears what happened ($form)",
    ({ evening: written }) => {
      const scripts: Scripts = {
        ...street,
        evenings: [written(26), written(27), written(28)],
        between: [
          {
            id: "tree",
            afterEvening: 26,
            days: [mangoDay("Mangoes, from four people."), mangoDay("A small tree.")],
            skipped: ["Your line has gone round."],
          },
        ],
      };
      const everyDay = evenings(scripts, [26, 27, 27, 27, 28]).map(([first]) => first);
      expect(everyDay).toEqual([
        "The answer of Evening 26.",
        "Mangoes, from four people.",
        "A small tree.",
        "The answer of Evening 27.",
        "The answer of Evening 28.",
      ]);
      const before = visit({ record: recordBefore(26), world: worldOf({ evening: 26, scripts }) });
      const first = visit({
        record: before.record,
        world: worldOf({ evening: 27, scripts, day: dayAfter(1) }),
      });
      expect(first.record.owed.filter(({ kind }) => kind === "evening")).toHaveLength(1);
      const missed = visit({
        record: first.record,
        world: worldOf({ evening: 27, scripts, day: dayAfter(4) }),
      });
      expect(textOf(missed).slice(0, 2)).toEqual([
        "Your line has gone round.",
        "The answer of Evening 27.",
      ]);
      const after = visit({
        record: { ...missed.record, owed: [] },
        world: worldOf({ evening: 28, scripts, day: dayAfter(5) }),
      });
      expect(textOf(after)[0]).toBe("The answer of Evening 28.");
    },
  );

  test("the last Evening opens nothing, and the gecko can be silent", () => {
    const last = shortEvening(65, { opens: "nothing", gecko: false });
    const scripts = { ...street, evenings: [last] };
    const played = visit({ record: recordBefore(65), world: worldOf({ evening: 65, scripts }) });
    const end = played.moments.at(-1);
    expect(end?.kind).toBe("done");
    expect(end).not.toHaveProperty("question");
    expect(end).not.toHaveProperty("gecko");
    expect(played.record.owed).toContainEqual(
      expect.objectContaining({ kind: "evening", evening: 65 }),
    );
  });

  test("somebody else says what the Learner told, and the Learner says it once more", () => {
    const own = lineOf(dinner, "word-noodles");
    const tells = [says.driver(own, "He tells what you had."), you(own)];
    const scripts = {
      ...street,
      evenings: [shortEvening(30, { answer: tells }), shortEvening(31)],
    };
    const world = worldOf({ evening: 30, scripts });
    const nightAfter = (meal?: TalkRecord["street"]["answers"][string]) => {
      const answers = meal === undefined ? {} : { dinner: meal };
      const played = visit({ record: recordBefore(30, { answers }), world });
      const [said] = of(played, "say-after");
      return [textOf(played)[0], said?.clip?.line ?? said?.ownWord];
    };
    const rice = { id: "khao-pad", words: "fried rice", line: "order-khao-pad", times: 1 };
    expect(nightAfter(rice)).toEqual(["Lung Chai: order-khao-pad", "order-khao-pad"]);
    const lasagne = { id: "own", words: "lasagne", times: 1 };
    expect(nightAfter(lasagne)).toEqual(["Lung Chai: “lasagne”", "lasagne"]);
    expect(nightAfter()).toEqual(["He tells what you had.", "word-noodles"]);
  });

  test("somebody has the Learner's own meal wrong, and only when it was another one", () => {
    const heard = says.cook("i-hear-you-had-noodles");
    const wrong = mistaken(heard, {
      believes: "You had noodles.",
      situation: [],
      answer: answer(lineOf(dinner, "there-yet#1")),
      nodded: ["She is sure of it now."],
      instead: [],
    });
    const about = when(dinner, { noodles: [heard, "She is right."], unknown: [wrong] });
    const scripts = {
      ...shortStreet,
      evenings: [shortEvening(7, { answer: [about] }), shortEvening(8)],
    };
    const world = shortWorld({ evening: 7, scripts });
    const after = (meal: TalkRecord["street"]["answers"][string], learner?: Learner) =>
      visit({ record: recordBefore(7, { answers: { dinner: meal } }), world }, learner);
    const soup = { id: "noodles-pork", picture: "noodles", line: "order-noodles-pork", times: 1 };
    expect(textOf(after(soup)).slice(0, 2)).toEqual([
      "Bpâa Noi: i-hear-you-had-noodles",
      "She is right.",
    ]);
    const rice = { id: "khao-pad", words: "fried rice", line: "order-khao-pad", times: 1 };
    const [asked] = of(after(rice), "speak");
    expect(asked).toMatchObject({
      line: "order-khao-pad",
      showsMeaning: false,
      belief: { clip: { line: "i-hear-you-had-noodles" }, isNear: false },
    });
    expect(textOf(after(rice, nods))[1]).toBe("She is sure of it now.");
    const own = after({ id: "own", words: "lasagne", times: 1 });
    expect(of(own, "say-after")[0]).toMatchObject({ ownWord: "lasagne" });
  });

  test("whoever has to keep quiet tonight does so in one more talk, too", () => {
    const memory = memoryOf({ "have-this-one": 1 }, ["have-this-one"]);
    const opens = { turns: [], question: "And?", recap: "Quiet.", keepsQuiet: ["cook"] as const };
    const more = (evening: EveningScript) => {
      const scripts = { ...shortStreet, evenings: [evening, shortEvening(6)], exchanges: [] };
      const world = shortWorld({ evening: 6, memory, scripts });
      const played = play(
        startOneMore({ record: recordBefore(6), world, minutes: 3, random: chanceOf(0.5) }),
      );
      return of(played, "speak").map(({ belief }) => belief?.who.id);
    };
    expect(more(shortEvening(5))).toEqual(["cook"]);
    expect(more(shortEvening(5, { opens }))).toEqual([undefined]);
  });

  test("somebody else's name of a country or a job takes the place of the one in the script", () => {
    const memory = memoryOf({ "from-germany": 1 }, ["from-germany"]);
    const world = shortWorld({ memory, ownLines: { "from-uk": "from-germany" } });
    const played = visit({ world });
    expect(of(played, "line").map(({ clip }) => clip.line)).toContain("from-germany");
    expect(textOf(played)).toContain("The guest wants to know more.");
  });
});

describe("small talks", () => {
  test("Ploy teases the Learner after the same dinner for the third time, once", () => {
    const answers = { dinner: { id: "pizza", words: "pizza", times: 3 } };
    const played = visit({
      record: recordBefore(9, { answers }),
      world: shortWorld({ evening: 9 }),
    });
    expect(textOf(played)).toContain("Ploy: again-already");
    const next = visit({
      record: played.record,
      world: shortWorld({ evening: 10, day: dayAfter(1) }),
    });
    expect(textOf(next)).not.toContain("Ploy: again-already");
  });
});

const bigTalkOn = (evening: number, known: Readonly<Record<string, number>>) =>
  talkToday(recordBefore(evening), worldOf({ evening, memory: memoryOf(known) })).bigTalk;

const openOn = (evening: number, known: Readonly<Record<string, number>>, days = 0) => {
  const world = worldOf({ evening, memory: memoryOf(known), day: dayAfter(days) });
  return talkToday(recordBefore(evening), world).open?.question;
};

const todayBefore = (evening: number) => talkToday(recordBefore(evening), worldOf({ evening }));

const canTell = (plays: (line: string) => boolean) =>
  canTellStory({
    record: recordBefore(4),
    world: worldOf({ evening: 4, library: libraryOf(plays) }),
  });

describe("Today", () => {
  const talk = { id: "lunch-with-ploy", title: "Lunch with Ploy", of: 5 };
  const allLinesOfIt = {
    hello: 1,
    "eaten-yet": 1,
    "not-yet-hungry": 1,
    "lets-go-eat#1": 1,
    delicious: 1,
  };

  test("shows what stays open, and how many lines of the next Big Talk the Learner has said", () => {
    const memory = memoryOf({ hello: 2, "eaten-yet": 1, delicious: 0 });
    expect(talkToday(recordBefore(4), worldOf({ evening: 4, memory }))).toEqual({
      state: "ready",
      place: "door",
      open: {
        question: "What did the street make of it?",
        last: "Golf brought you mango, and you told him:",
        said: "like-it-a-lot",
        recap: "Golf brought you a mango, and you told him that you like it a lot.",
      },
      bigTalk: {
        ...talk,
        has: 3,
        missing: ["not-yet-hungry", "lets-go-eat#1"],
        comes: "later",
      },
    });
  });

  test("knows on a new phone what stays open, and nothing before the first Evening", () => {
    expect(talkToday(newRecord, worldOf({ evening: 7 })).open?.question).toBe(
      "Which story comes back?",
    );
    expect(talkToday(newRecord, worldOf()).open).toBeUndefined();
  });

  test("asks the question of the last Evening, also when another device did it, and so does one more talk", () => {
    const record = recordBefore(6);
    const world = worldOf({ evening: 9 });
    const question = "Who doesn't want to be the not-spicy one?";
    expect(talkToday(record, world).open?.question).toBe(question);
    const more = play(startOneMore({ record, world, minutes: 3, random: chanceOf(0.5) }));
    expect(of(more, "done")[0]?.question).toBe(question);
  });

  test("knows that somebody was away for a week or for three, and says no number", () => {
    expect([1, 6, 7, 20, 21, 90].map(awayFor)).toEqual([
      undefined,
      undefined,
      "a-week",
      "a-week",
      "three-weeks",
      "three-weeks",
    ]);
  });

  test("says when the Big Talk comes: later, tonight, or whenever the Learner wants", () => {
    const whole = { ...talk, has: 5, missing: [] };
    expect(bigTalkOn(7, allLinesOfIt)).toEqual({ ...whole, comes: "later" });
    expect(bigTalkOn(8, allLinesOfIt)).toEqual({ ...whole, comes: "tonight" });
    expect(bigTalkOn(8, { hello: 1 })).toMatchObject({ ...talk, has: 1, comes: "later" });
    expect(bigTalkOn(11, allLinesOfIt)).toEqual({ ...whole, comes: "waiting" });
    expect(bigTalkOn(11, { hello: 1 })).toMatchObject({ id: "lunch-for-four", comes: "later" });
  });

  test("names a Big Talk that only waits for one or two lines, once its Evening is near", () => {
    const { delicious: _, ...allButOne } = allLinesOfIt;
    const soon = "you can have lunch with Ploy";
    expect(bigTalkOn(8, allButOne)?.soon).toBe(soon);
    expect(bigTalkOn(7, allButOne)?.soon).toBe(soon);
    expect(bigTalkOn(6, allButOne)?.soon).toBeUndefined();
    expect(bigTalkOn(8, { hello: 1 })?.soon).toBeUndefined();
    expect(bigTalkOn(8, allLinesOfIt)?.soon).toBeUndefined();
  });

  test("says when every Evening is told", () => {
    expect(todayBefore(afterTheLast - 1).isAllTold).toBeUndefined();
    expect(todayBefore(afterTheLast).isAllTold).toBe(true);
  });

  test("keeps one more talk that somebody left, until the day is over", () => {
    const world = worldOf({ evening: 4 });
    const options = { world, minutes: 3, random: chanceOf(0.5) } as const;
    const left = startOneMore({ ...options, record: recordBefore(4) });
    expect(talkToday(left, world)).toMatchObject({ state: "ready", oneMoreLeft: {} });
    expect(talkToday(left, { ...world, day: dayAfter(1) }).oneMoreLeft).toBeUndefined();
    expect(talkToday(play(left).record, world).oneMoreLeft).toBeUndefined();
  });

  test("knows whether a phone without a signal can tell the next Evening", () => {
    expect(canTell(() => true)).toBe(true);
    expect(canTell(() => false)).toBe(false);
  });

  test("says tonight's words for a Big Talk, and after three weeks who is calling", () => {
    expect(openOn(8, allLinesOfIt)).toBe("Then lunch with Ploy. Your first whole talk.");
    expect(openOn(8, { hello: 1 })).toBe("What did she call when it was ready?");
    expect(openOn(4, {}, 20)).toBe("Who is calling out to you at the stall?");
    expect(openOn(9, {}, 20)).toBe("Somebody is waving at you.");
  });

  test("shows the line of what comes next in the Learner's day before that of the Evening", () => {
    const evening = shortEvening(3, {
      opens: {
        turns: [],
        question: "Question 3?",
        recap: "Recap 3.",
        errand: { line: "delicious", words: "Tomorrow:" },
      },
    });
    const scripts = { ...shortStreet, evenings: [evening, shortEvening(4)] };
    const cardAfter = (learner: Learner, steps: Readonly<Record<string, number>>) => {
      const world = shortWorld({ evening: 3, scripts, memory: memoryOf(steps) });
      return talkToday(visit({ world }, learner).record, world).errand?.line;
    };
    const both = { "eaten-yet": 1, delicious: 1 };
    expect(cardAfter(choosing("lunch"), both)).toBe("eaten-yet");
    expect(cardAfter(choosing("nobody"), both)).toBe("delicious");
    expect(cardAfter(choosing("lunch"), { hello: 1 })).toBeUndefined();
  });

  test("shows the place where the Learner left, as it was there", () => {
    const script = [at("door", "suitcase"), "A suitcase.", go("Go on"), "It is his."];
    const today = { last: "It was quiet.", question: "Who?", things: ["bag"] } as const;
    const written = { ...wholeEvening(5, script), today };
    const world = shortWorld({ scripts: { ...shortStreet, evenings: [written] } });
    const record = startEvening({
      record: recordBefore(5),
      world,
      minutes: 3,
      random: chanceOf(0.5),
    });
    expect(talkToday(recordBefore(5), world).things).toEqual(["bag"]);
    expect(talkToday(record, world).things).toEqual(["suitcase"]);
  });

  test("says where the Learner left a talk, what they told whom there, and how long the rest is", () => {
    const world = worldOf({ evening: 4, memory: memoryOf({ "like-it-a-lot": 1 }) });
    const start = startEvening({
      record: recordBefore(4),
      world,
      minutes: 3,
      random: chanceOf(0.5),
    });
    const atStart = talkToday(start, world);
    expect(atStart).toMatchObject({ state: "left", place: "door" });
    expect(atStart.left?.line).toBeUndefined();
    const { record } = play(start, (moment) =>
      moment.kind === "choice" ? undefined : goodLearner(moment),
    );
    const { left } = talkToday(record, world);
    expect(left).toMatchObject({ line: "and-you", to: { name: "Ploy" } });
    expect(left?.minutes).toBeLessThan(atStart.left?.minutes ?? 0);
    expect(left?.minutes).toBeGreaterThan(0);
  });

  test("names whoever speaks there, and nothing that the Learner told somebody else before", () => {
    const { world, record } = leftAt((moment) =>
      moment.told.some((one) => one.is === "voice" && one.who.id === "ploy"),
    );
    const { left } = talkToday(record, world);
    expect(left).toMatchObject({ to: { name: "Ploy" } });
    expect(left).not.toHaveProperty("line");
    expect(record.visit?.lastTurn?.to?.name).toBe("Your landlady");
  });
});

function leftAt(isThere: (moment: Moment) => boolean) {
  const world = worldOf({ evening: 4, memory: memoryOf({ "like-it-a-lot": 1 }) });
  const random = chanceOf(0.5);
  const start = startEvening({ record: recordBefore(4), world, minutes: 3, random });
  const { record } = play(start, (moment) => (isThere(moment) ? undefined : goodLearner(moment)));
  return { world, record };
}

describe("every clip of the next visit is known ahead, whatever chance says", () => {
  const memory = memoryOf(
    { hello: 1, "stop-here": 2, "order-khao-soi": 2, "eaten-already": 2, delicious: 4 },
    ["eaten-already", "order-khao-soi", "stop-here", "not-spicy", "hello"],
  );
  const learnNow = ["gecko-in-my-room"];
  const visitsBefore = [...street.evenings.map((one) => one.evening), afterTheLast].map(
    (evening) => {
      const before = {
        record: recordBefore(evening),
        world: worldOf({ evening, memory }),
        learnNow,
      };
      const clips = clipsAhead(before).map(({ line, voice }) => `${voice} ${line}`);
      return { before, ahead: new Set(clips) };
    },
  );

  test.each([1, 3, 6] as const)("when it takes %s min", (minutes) => {
    for (const { before, ahead } of visitsBefore) {
      for (const chance of [0, 0.15, 0.35, 0.55, 0.75, 0.95]) {
        const random = chanceOf(chance, 0.5, 0.99 - chance);
        for (const start of [startEvening, startOneMore]) {
          const played = play(start({ ...before, minutes, random }));
          const clips = played.moments.flatMap((moment) => [
            ...moment.told.flatMap((one) => (one.is === "voice" ? [one.clip] : [])),
            ...("clip" in moment && moment.clip !== undefined ? [moment.clip] : []),
            ...(moment.kind === "speak"
              ? [
                  { line: moment.line, voice: "female" as const },
                  ...(moment.toChoose ?? []).map(({ clip }) => clip),
                ]
              : []),
            ...(moment.kind === "choice" ? moment.options.flatMap(({ hear }) => hear ?? []) : []),
          ]);
          const unknown = clips.filter(({ line, voice }) => !ahead.has(`${voice} ${line}`));
          expect(unknown).toEqual([]);
          expect(clips.length).toBeGreaterThan(1);
        }
      }
    }
  });
});

test("without a signal, and with nothing but these clips, the story still says what stays open", () => {
  const memory = memoryOf({ hello: 1, "stop-here": 2, delicious: 4 }, ["stop-here", "hello"]);
  for (const { evening, opens } of street.evenings.slice(0, -1)) {
    const world = worldOf({ evening, memory });
    const record = recordBefore(evening);
    const stored = new Set(clipsAhead({ record, world }).map(({ line, voice }) => voice + line));
    const all = libraryOf();
    const library: TalkLibrary = {
      ...all,
      lengthOf: (clip) => (stored.has(clip.voice + clip.line) ? all.lengthOf(clip) : undefined),
    };
    const question = opens === "nothing" ? undefined : opens.question;
    for (const minutes of [1, 3, 6] as const) {
      const played = visit({ record, minutes, world: { ...world, library } });
      expect([evening, of(played, "done")[0]?.question]).toEqual([evening, question]);
    }
  }
});

test("every line that a visit can ask the library for is on the list to load", () => {
  const memory = memoryOf({ "from-germany": 2 }, ["from-germany"]);
  const world = worldOf({
    evening: 9,
    memory,
    day: dayAfter(9),
    saved: ["from-poland"],
    ownLines: { "from-uk": "from-sweden" },
  });
  const record = recordBefore(9, {
    lastLine: "from-japan",
    today: { day: dayAfter(9), lines: [{ line: "from-spain", returns: 0 }] },
  });
  const learnNow = ["from-norway"];
  const loaded = new Set(linesToLoad({ record, world, learnNow }));
  const asked = new Set<string>();
  const library = libraryOf((line) => {
    asked.add(line);
    return true;
  });
  for (const start of [startEvening, startOneMore]) {
    for (const minutes of [1, 3, 6] as const) {
      start({ record, world: { ...world, library }, minutes, random: chanceOf(0.5), learnNow });
    }
  }
  const own = [...asked].filter((line) => line.startsWith("from-"));
  expect(own).toEqual(expect.arrayContaining(["from-germany", "from-japan", "from-norway"]));
  expect(own.filter((line) => !loaded.has(line))).toEqual([]);
  const left = {
    ...record,
    visit: startEvening({ record, world, minutes: 3, random: chanceOf(0.5), learnNow }).visit,
  };
  expect(linesToLoad({ record: left, world })).toContain("from-norway");
});

test("what somebody told before an update still has its words, also when no script names them any more", () => {
  const owed: readonly Fact[] = [
    {
      id: 1,
      kind: "my-day",
      day,
      questionId: "gone",
      answer: { id: "gone", line: "a-line-that-is-gone" },
      questionLine: "a-question-that-is-gone",
    },
  ];
  const named = linesToLoad({ record: { ...newRecord, owed }, world: worldOf() });
  expect(named).toEqual(expect.arrayContaining(["a-line-that-is-gone", "a-question-that-is-gone"]));
});

test("without one playable line the visit still has its story in English, an open question and an end", () => {
  const world = worldOf({ evening: 11, library: libraryOf(() => false) });
  for (const minutes of [1, 3, 6] as const) {
    const played = visit({ minutes, world });
    expect(of(played, "done")[0]?.question).toBeDefined();
    expect(textOf(played).length).toBeGreaterThan(1);
  }
});

test("a scene names its place, and the next one begins at its own", () => {
  const scripts = {
    ...street,
    evenings: [
      shortEvening(30, {
        answer: ["At the door."],
        opens: { turns: [at("rain"), you("hello")], question: "And?", recap: "Rain." },
      }),
      shortEvening(31),
    ],
  };
  const { moments } = visit({ record: recordBefore(30), world: worldOf({ evening: 30, scripts }) });
  const places = moments.map(({ beat, place }) => `${beat} ${place}`);
  expect(places[0]).toBe("answer door");
  expect(places.at(-1)).toBe("stays-open rain");
});
