import { describe, expect, test } from "vitest";
import {
  afterMove,
  momentNow,
  settleFacts,
  startEvening,
  talkToday,
  type Minutes,
  type Moment,
  type Move,
  type TalkLibrary,
  type TalkToday,
} from "../index.ts";
import { street } from "../street.ts";
import { keepLines, secondsOf } from "./learners.ts";
import { isForEverybody, publishedLibrary, remembering, withCoreLines } from "./real-library.ts";
import {
  allLines,
  chanceOf,
  dayAfter,
  goodLearner,
  memoryOf,
  newRecord,
  of,
  textOfTold,
  visit,
  worldOf,
  type Learner,
} from "./world.ts";

const lengths: readonly Minutes[] = [1, 3, 6];
const written = street.evenings.length;

const everything = remembering(withCoreLines(publishedLibrary()));
const offline = remembering(publishedLibrary(isForEverybody));

interface EveningPlayed {
  readonly evening: number;
  readonly before: TalkToday;
  readonly after: TalkToday;
  readonly moments: readonly Moment[];
  readonly seconds: number;
  readonly held: readonly string[];
}

interface Comes {
  readonly minutes: Minutes;
  readonly library?: TalkLibrary;
  readonly learner?: Learner;
  readonly isSilent?: boolean;
  readonly on?: Readonly<Record<number, Minutes>>;
  readonly upTo?: number;
}

const speaksForLong: Learner = (moment) => {
  const move: Move | undefined = goodLearner(moment);
  return move !== undefined && "ms" in move ? { ...move, ms: 9000 } : move;
};

function everyEvening({
  minutes,
  library = everything,
  learner = speaksForLong,
  isSilent = false,
  on = {},
  upTo = written,
}: Comes): readonly EveningPlayed[] {
  const memory = keepLines();
  const held = new Set<string>();
  const played: EveningPlayed[] = [];
  let record = newRecord;
  for (let evening = 1; evening <= upTo; evening += 1) {
    const day = dayAfter(evening - 1);
    const world = { scripts: street, library, evening, held, day, voice: "female" } as const;
    const now = { ...world, memory: memory.on(evening - 1) };
    const before = talkToday(record, now);
    const moments: Moment[] = [];
    record = startEvening({
      record,
      world: now,
      minutes: on[evening] ?? minutes,
      isSilent,
      random: chanceOf(0.5),
    });
    for (;;) {
      const moment = momentNow(record);
      if (moment === undefined) break;
      moments.push(moment);
      const move = learner(moment);
      if (move === undefined) break;
      record = afterMove(record, move, day);
    }
    const talks = record.owed.flatMap((fact) => (fact.kind === "big-talk" ? [fact.talk] : []));
    for (const fact of record.owed) {
      if (fact.kind === "line") memory.record(fact.line, fact.result, evening - 1);
    }
    for (const talk of talks) held.add(talk);
    record = settleFacts(record, record.owed);
    const after = { ...world, evening: evening + 1, memory: memory.on(evening - 1) };
    played.push({
      evening,
      before,
      after: talkToday(record, after),
      moments,
      seconds: moments.reduce((sum, moment) => sum + secondsOf(moment, library), 0),
      held: talks,
    });
  }
  return played;
}

const walks = lengths.map((minutes) => everyEvening({ minutes }));
const [short = [], long = [], longest = []] = walks;

const nods: Learner = (moment) =>
  moment.kind === "speak" && moment.letPass !== undefined ? moment.letPass : speaksForLong(moment);

const neverSpeaks: Learner = (moment) =>
  "cannotTalk" in moment ? moment.cannotTalk : speaksForLong(moment);

const takes =
  (index: number): Learner =>
  (moment) =>
    moment.kind === "choice"
      ? moment.options[index % moment.options.length]?.press
      : speaksForLong(moment);

const walksOffline = lengths.map((minutes) => everyEvening({ minutes, library: offline }));
const walksWithSecondAnswers = lengths.map((minutes) =>
  everyEvening({ minutes, learner: takes(1) }),
);

const everyWay: readonly (readonly EveningPlayed[])[] = [
  ...walks,
  ...walksOffline,
  ...walksWithSecondAnswers,
  ...lengths.flatMap((minutes) => [
    everyEvening({ minutes, learner: nods }),
    everyEvening({ minutes, learner: neverSpeaks, isSilent: true }),
    everyEvening({ minutes, learner: takes(5), library: offline }),
  ]),
];

const momentsOf = (evening: number) =>
  everyWay
    .flatMap((walk) => walk.filter((one) => one.evening === evening))
    .map((one) => one.moments);

const textsOn = ({ told }: Moment) => told.map(textOfTold);

describe("every written Evening in a row", () => {
  test("each ends with its question, in every length, without a signal, nodding and without a word", () => {
    for (const walk of everyWay) {
      const ends = walk.map(({ moments }) => moments.at(-1)?.kind);
      expect(ends).toEqual(Array.from({ length: written }, () => "done"));
      const open = walk.slice(0, -1).map(({ moments }) => {
        const last = moments.at(-1);
        return last?.kind === "done" ? last.question : undefined;
      });
      const questions = street.evenings
        .slice(0, -1)
        .map(({ opens }) => (opens === "nothing" ? undefined : opens.question));
      expect(open).toEqual(questions);
    }
  });

  test("a screen has one large sentence, four sentences and one person at most", () => {
    for (const { moments } of everyWay.flat()) {
      for (const { told } of moments) {
        const sentences = told.filter((one) => one.is === "sentence");
        expect(sentences.filter((one) => one.isLarge).length).toBeLessThanOrEqual(1);
        expect(sentences.length).toBeLessThanOrEqual(4);
        const people = told.flatMap((one) => ("who" in one ? [one.who.name] : []));
        expect(new Set(people).size).toBeLessThanOrEqual(1);
      }
    }
  });

  test("the last words of each are on the page until the next one begins", () => {
    for (const walk of everyWay) {
      for (const { before } of walk.slice(1)) {
        expect(before.open?.question).toMatch(/[?.]$/);
        expect(before.open?.last).toMatch(before.open?.said === undefined ? /[?.!]”?$/ : /:$/);
      }
    }
  });

  test("say what tomorrow is for once a talk is done, and only then", () => {
    const words = street.evenings.map(({ ability }) => ability?.words);
    for (const walk of walks) {
      expect(walk.map(({ before }) => before.nextAbility)).toEqual(walk.map(() => undefined));
      expect(walk.map(({ after }) => after.nextAbility)).toEqual(words.slice(1).concat(undefined));
    }
  });

  test("keep their length", () => {
    const afterTheFirst = walks.map((walk) => walk.slice(1));
    const most = afterTheFirst.map((walk) =>
      Math.max(...walk.map(({ seconds }) => Math.round(seconds))),
    );
    expect(most[0]).toBeLessThan(95);
    expect(most[1]).toBeLessThan(215);
    expect(most[2]).toBeLessThan(275);
  });
});

const cannotTalkHere: Learner = (moment) =>
  "cannotTalk" in moment ? moment.cannotTalk : goodLearner(moment);

const toTheSeventh = (how: Omit<Comes, "minutes">) =>
  lengths.map((minutes) => everyEvening({ minutes, upTo: 7, ...how }));

test("Evening 7 that teaches a line ends with it, also for whoever doesn't speak", () => {
  const silent = [{ isSilent: true }, { learner: cannotTalkHere }].map(toTheSeventh);
  for (const how of [walks, ...silent]) {
    const errands = how.map((walk) => walk[6]?.after.errand?.line);
    expect(errands).toEqual([undefined, "not-spicy", "not-spicy"]);
  }
});

const talks = (walk: readonly EveningPlayed[]) =>
  walk.flatMap(({ evening, held }) => held.map((talk) => `${evening} ${talk}`));

describe("the first three Big Talks", () => {
  test("have all their lines in time for whoever comes for three or six minutes, in every way", () => {
    const all = ["8 lunch-with-ploy", "16 lunch-for-four", "25 dinner-at-the-stall"];
    for (const [, three, six] of [walks, walksOffline, walksWithSecondAnswers]) {
      expect(talks(three ?? [])).toEqual(all);
      expect(talks(six ?? [])).toEqual(all);
    }
  });

  test("need three minutes only on the Evenings that teach them", () => {
    const on = { 3: 3, 5: 3, 6: 3, 7: 3, 8: 3 } as const;
    expect(talks(everyEvening({ minutes: 1, on }))).toEqual(["8 lunch-with-ploy"]);
  });

  test("wait for whoever has one minute, and say which lines are missing", () => {
    expect(talks(short)).toEqual([]);
    const waiting = short[7]?.before.bigTalk;
    expect(waiting?.comes).toBe("later");
    expect(waiting?.missing).toEqual(expect.arrayContaining(["not-yet-hungry"]));
    expect(waiting?.has).toBe((waiting?.of ?? 0) - (waiting?.missing.length ?? 0));
    expect(long[7]?.before.bigTalk).toMatchObject({ comes: "tonight", missing: [] });
  });
});

describe("one minute a day", () => {
  test("brings one new line at most, and never two days in a row", () => {
    const grown = short
      .slice(1)
      .map(({ moments }) => moments.filter(({ kind }) => kind === "grow").length);
    expect(Math.max(...grown)).toBe(1);
    expect(grown.filter((count, index) => count > 0 && (grown[index - 1] ?? 0) > 0)).toEqual([]);
    expect(grown.filter((count) => count > 0).length).toBeGreaterThan(2);
  });

  test("tells what came of the order on Evening 7, also to whoever only said it after the voice", () => {
    const texts = short[6]?.moments.flatMap(textsOn);
    expect(texts).toEqual(
      expect.arrayContaining([
        "She laughs. One small word was missing: “not”.",
        "Now she knows how you eat. But she forgets every name.",
      ]),
    );
  });
});

test("one thing hangs at the knob of the door, and the envelope is there while the cards are in it", () => {
  const bags = ["bag", "two-bags", "three-bags", "oranges"];
  const shown = everyWay
    .flat()
    .flatMap(({ evening, moments, before }) =>
      [...moments, before].flatMap(({ things }) =>
        things === undefined ? [] : [{ evening, things }],
      ),
    );
  for (const { things } of shown) {
    expect(things.filter((thing) => bags.includes(thing)).length).toBeLessThanOrEqual(1);
  }
  const withEnvelope = shown.flatMap(({ evening, things }) =>
    things.includes("envelope") ? [evening] : [],
  );
  expect(new Set(withEnvelope)).toEqual(new Set([14, 15, 16, 17]));
  const atTheEnd = everyWay.flatMap((walk) => walk[16]?.after.things ?? []);
  expect(atTheEnd).not.toContain("envelope");
});

test("it is late where the words say so", () => {
  const late = everyWay
    .flat()
    .flatMap(({ evening, moments }) =>
      moments.flatMap(({ place, isEvening }) => (isEvening ? [`${evening} ${place}`] : [])),
    );
  expect([...new Set(late)].toSorted()).toEqual([
    "13 closed",
    "17 dinner",
    "17 motorbike",
    "17 traffic",
    "18 dinner",
    "18 motorbike",
    "19 motorbike",
    "21 motorbike",
    "25 dinner",
    "26 closed",
    "9 traffic",
  ]);
  const withHisBox = everyWay
    .flat()
    .flatMap(({ evening, moments }) =>
      moments.flatMap(({ things }) => (things?.includes("food-box") ? [evening] : [])),
    );
  expect(new Set(withHisBox)).toEqual(new Set([9]));
});

const textOn = (evening: number, walk: readonly EveningPlayed[] = []) =>
  walk[evening - 1]?.moments.flatMap(textsOn).join(" ");

describe("what one Evening leaves to another", () => {
  test("Lung Chai is thanked, and his answer is never there without the sentence that makes sense of it", () => {
    for (const moments of momentsOf(11)) {
      const answers = moments.filter(({ told }) =>
        told.some((one) => one.is === "voice" && one.who.id === "driver"),
      );
      const atHisHelmet = answers.filter((moment) =>
        moment.told.some((one) => one.is === "voice" && one.clip.line === "dont-know"),
      );
      for (const moment of atHisHelmet) {
        expect(textsOn(moment)).toContain("But you didn't ask him anything.");
      }
      const thanks = moments.flatMap(textsOn).filter((text) => text.startsWith("But you didn't"));
      expect(thanks).toHaveLength(1);
      expect(atHisHelmet.length).toBe(1);
    }
  });

  test("what the Learner told Golf on Evening 9 comes back on Evening 11", () => {
    expect(textOn(11, long)).toContain("Golf took the box for a joke");
    expect(textOn(11, walksWithSecondAnswers[1])).toContain(
      "He has noticed that nobody talks about his box.",
    );
  });

  test("the question of Evening 16 is the one of the page before Evening 17", () => {
    expect(long[16]?.before.open?.question).toBe("What does Beam know?");
    for (const walk of walks) {
      const last = walk[15]?.moments.at(-1);
      expect(last).toMatchObject({ kind: "done", question: "What does Beam know?" });
    }
  });

  test("the name on the card is opened on Evening 17, and whoever wrote none has no envelope", () => {
    const names = [0, 1, 2, 3, 4, 5].map((index) => {
      const walk = everyEvening({ minutes: 1, learner: takes(index), upTo: 17 });
      const texts = walk[16]?.moments.flatMap(textsOn) ?? [];
      return texts.find((text) => text.startsWith("You wrote this name:")) ?? "none";
    });
    expect(new Set(names).size).toBe(names.length);
    expect(names.at(-1)).toBe("none");
  });
});

const voicesOn = (evening: number) =>
  momentsOf(evening).flatMap((moments) =>
    moments.flatMap(({ told }) => told.filter((one) => one.is === "voice")),
  );

describe("where Lung Chai goes", () => {
  test("nobody hears him name a place before the Learner asks him on Evening 22", () => {
    const names = Array.from({ length: written }, (_, index) => index + 1).filter((evening) =>
      voicesOn(evening).some(
        ({ who, clip }) => who.id === "driver" && clip.line === "where-off-to#2",
      ),
    );
    expect(names[0]).toBe(22);
  });

  test("he leaves out the polite word only on the phone with his family", () => {
    const toFamily = Array.from({ length: written }, (_, index) => index + 1).filter((evening) =>
      voicesOn(evening).some((one) => one.isToFamily === true),
    );
    expect(toFamily).toEqual([21, 24]);
  });

  test("one brown box stands beside him, and it is open on Evening 24 only", () => {
    const boxes = everyWay.flat().flatMap(({ evening, moments }) =>
      moments.map(({ things = [] }) => ({
        evening,
        boxes: things.filter((thing) => thing.startsWith("box")),
      })),
    );
    for (const one of boxes) expect(one.boxes.length).toBeLessThanOrEqual(1);
    const withBox = new Set(
      boxes.flatMap(({ evening, boxes: [box] }) =>
        box === undefined ? [] : [`${evening} ${box}`],
      ),
    );
    expect([...withBox].toSorted()).toEqual([
      "22 box",
      "23 box",
      "24 box-open",
      "26 box-with-ticket",
    ]);
  });
});

test("there is a dish on Bpâa Noi's list of Evening 24, whatever the Learner told her", () => {
  const lists = momentsOf(24).map((moments) =>
    moments.flatMap(textsOn).find((text) => text.startsWith("Her list for tomorrow")),
  );
  for (const list of lists) expect(list).toMatch(/Not spicy: [a-z]/);
  expect(lists.filter((list) => list?.includes("nothing"))).toEqual([]);
});

const allKnown = Object.fromEntries(allLines.map((line) => [line, 4]));

const comesBackOn = (evening: number, line: string) =>
  lengths.some((minutes) => {
    const world = worldOf({ evening, library: everything, memory: memoryOf(allKnown, [line]) });
    return of(visit({ world, minutes }), "speak").some(
      (one) => one.line === line && one.beat !== "stays-open",
    );
  });

const eveningsWith = (line: string) =>
  [6, 10, 11, 13, 14, 15, 17].filter((evening) => comesBackOn(evening, line));

test("nobody says that they are hungry after a meal, or where the next question is what they had", () => {
  expect(eveningsWith("there-yet#1")).toEqual([10, 11, 15]);
  expect(eveningsWith("not-yet-hungry")).toEqual([10, 11, 15]);
  expect(eveningsWith("eaten-already")).toEqual([6, 11, 15, 17]);
});

const atTheMarket: Learner = (moment) =>
  (moment.kind === "your-day" && moment.pictures.find(({ id }) => id === "market")?.press) ||
  speaksForLong(moment);

test("where the Learner was yesterday has the English of an answer", () => {
  const said = everyEvening({ minutes: 3, learner: atTheMarket })
    .flatMap(({ moments }) => moments)
    .flatMap((one) => ("clip" in one && one.clip?.line === "where-off-to#2" ? [one.means] : []));
  expect(said).toContain("I went to the market.");
});

test("help is there whenever no English is, and it says why only after the Learner asked for it", () => {
  const turns = longest.flatMap(({ moments }) => moments).filter((one) => one.kind === "speak");
  const fromMemory = turns.filter(({ showsMeaning }) => !showsMeaning);
  expect(fromMemory.length).toBeGreaterThan(30);
  expect(fromMemory.every(({ help }) => help !== undefined)).toBe(true);
});

test("no line of the Learner stands on a page without a heading", () => {
  const without = everyWay
    .flat()
    .flatMap(({ evening, moments }) =>
      moments.flatMap((one) => ("said" in one && one.asks === undefined ? [evening] : [])),
    );
  expect(new Set(without)).toEqual(new Set());
});
