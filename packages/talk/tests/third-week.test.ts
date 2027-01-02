import { describe, expect, test } from "vitest";
import { talkToday, type Answer, type Minutes } from "../index.ts";
import { publishedLibrary, remembering, withCoreLines } from "./real-library.ts";
import {
  allLines,
  goodLearner,
  libraryOf,
  memoryOf,
  of,
  recordBefore,
  textOf,
  turnsOf,
  visit,
  voicesOf,
  worldOf,
  type Learner,
  type Played,
} from "./world.ts";

const everything = Object.fromEntries(allLines.map((line) => [line, 4]));
const real = remembering(withCoreLines(publishedLibrary()));

const without = (...lines: readonly string[]) =>
  memoryOf(Object.fromEntries(Object.entries(everything).filter(([id]) => !lines.includes(id))));

interface Evening {
  readonly minutes?: Minutes;
  readonly answers?: Readonly<Record<string, Answer>>;
  readonly memory?: ReturnType<typeof memoryOf>;
  readonly library?: ReturnType<typeof libraryOf>;
}

function on(evening: number, options: Evening = {}, learner: Learner = goodLearner): Played {
  const { minutes = 3, answers = {}, memory = memoryOf(everything), library = real } = options;
  const world = worldOf({ evening, memory, library });
  return visit({ world, minutes, record: before(evening, answers) }, learner);
}

const before = (evening: number, answers: Readonly<Record<string, Answer>>) =>
  recordBefore(evening, {
    answers: Object.fromEntries(
      Object.entries(answers).map(([id, one]) => [id, { ...one, times: 1 }]),
    ),
  });

const choosing =
  (...ids: readonly string[]): Learner =>
  (moment) => {
    const options = moment.kind === "choice" ? moment.options : [];
    return options.find(({ id }) => ids.includes(id))?.press ?? goodLearner(moment);
  };

const told = {
  heat: { line: "so-hot-today", once: "fan", next: ["ice-bucket", "fan"], many: "four-fans" },
  learn: { line: "learning-thai", once: "book", next: ["book"], many: "four-books" },
  food: {
    line: "core-food-here-is-delicious",
    once: "pot",
    next: ["two-plates", "pot"],
    many: "four-pots",
  },
} as const;

const waysOf = (evening: number, options: Evening = {}) =>
  Object.entries(told).map(([id, { line, ...rest }]) => {
    const answers = { ...options.answers, "told-the-street": { id, line } };
    return { id, line, ...rest, answers, played: on(evening, { ...options, answers }) };
  });

const thingsIn = ({ moments }: Played) =>
  moments
    .flatMap(({ things = [] }) => things)
    .filter((thing, index, all) => all[index - 1] !== thing);

const namesTheBucket = (played: Played) =>
  textOf(played).some((text) => text.includes("your landlady and her bucket"));

describe("the line that the Learner tells Lung Chai on Evening 19", () => {
  test("is said twice, because he has engines in his ears, and comes back at night about them", () => {
    for (const [id, { line }] of Object.entries(told)) {
      const played = on(19, { memory: without(line) }, choosing(id));
      expect(turnsOf(played).slice(-2)).toEqual([`new ${line}`, line]);
      const atNight = voicesOf({ moments: played.moments.filter((one) => one.isEvening) });
      expect(atNight.map(({ clip, who }) => [clip.line, who.from])).toEqual([
        [line, "down at the corner"],
      ]);
      expect(atNight[0]?.means).toBe(
        id === "learn" ? "Our neighbour is learning Thai." : undefined,
      );
    }
  });

  test("stands on the page of the next day, and what the street brought on the one after it", () => {
    for (const { answers, line, many } of waysOf(20)) {
      const world = { memory: memoryOf(everything), library: real };
      expect(talkToday(before(20, answers), worldOf({ ...world, evening: 20 })).open).toMatchObject(
        {
          last: "You told Lung Chai one line at the red light, and at night four tables heard it:",
          said: line,
        },
      );
      const today = talkToday(before(21, answers), worldOf({ ...world, evening: 21 }));
      expect(today.things).toEqual([many]);
    }
  });

  test("decides what stands at the door on Evenings 20 and 21, one thing at a time", () => {
    for (const { played, once, next, many } of waysOf(20)) {
      expect(new Set(thingsIn(played))).toEqual(new Set([once, ...next, many]));
      for (const { things = [] } of played.moments) expect(things.length).toBeLessThanOrEqual(1);
    }
    for (const { played, many } of waysOf(21)) expect(thingsIn(played)).toEqual([many]);
  });

  test("is unknown on another phone, and then it was the heat", () => {
    expect(thingsIn(on(20))).toEqual(["fan", "ice-bucket", "fan", "four-fans"]);
    expect(textOf(on(23))).toContain(
      "Everybody asks this here when it is hot. And this bottle is for him.",
    );
  });

  test("has one person at a time: Golf at seven, and the cook at the stall in the evening", () => {
    for (const { played } of waysOf(20, { minutes: 1 })) {
      const [golf] = voicesOf(played);
      expect([golf?.who.id, golf?.clip.line]).toEqual(["golf", "yes-please#2"]);
    }
    for (const library of [real, remembering(publishedLibrary())]) {
      for (const { played } of waysOf(20, { minutes: 6, library })) {
        const atTheStall = of(played, "speak").filter(({ place }) => place === "dinner");
        expect(new Set(atTheStall.map(({ to }) => to?.id))).toEqual(new Set(["cook"]));
      }
    }
  });

  test("is known to the water seller's question only when it was the heat", () => {
    expect(waysOf(23).map(({ played }) => namesTheBucket(played))).toEqual([true, false, false]);
  });
});

const friedRice = { id: "khao-pad", words: "fried rice", line: "order-khao-pad-chicken" };

describe("the dinner of Evening 25", () => {
  test("is held once every line of it was said, and then no other line comes", () => {
    const memory = memoryOf(everything, ["why", "im-sleepy"]);
    const played = on(25, { memory, answers: { "what-you-bring": friedRice } });
    expect(played.record.owed).toContainEqual(
      expect.objectContaining({ kind: "big-talk", talk: "dinner-at-the-stall" }),
    );
    expect(turnsOf(played)).toEqual([
      "brought-you-something",
      "hello",
      "from-uk",
      "so-hot-today",
      "bottle-of-water",
      "yes-please",
      "im-off-see-you",
    ]);
    expect(textOf(played)).toContain("And you had no time to try your own fried rice.");
  });

  test("has the two lines about the ice in six minutes only", () => {
    expect(turnsOf(on(25, { minutes: 6 }))).toContain("thank-you");
  });

  test("is three turns in one minute and while a line is missing, and then it has a place for others", () => {
    const short = on(25, { minutes: 1, memory: memoryOf(everything, ["im-sleepy"]) });
    expect(turnsOf(short)).toEqual(["brought-you-something", "from-uk", "so-hot-today"]);
    expect(of(short, "done")[0]?.done).toContain("The whole dinner waits for you.");
    const memory = memoryOf(
      Object.fromEntries(Object.entries(everything).filter(([id]) => id !== "yes-please")),
      ["im-sleepy"],
    );
    const missing = turnsOf(on(25, { memory }));
    expect(missing).toEqual(expect.arrayContaining(["new yes-please", "im-sleepy"]));
  });
});

describe("what a line of the dinner needs before it", () => {
  test("whoever told Lung Chai another line says on Evening 24 how hot it is, once", () => {
    const memory = without("so-hot-today");
    expect(turnsOf(on(24, { memory }))).toContain("new so-hot-today");
    expect(turnsOf(on(24)).filter((turn) => turn.includes("so-hot-today"))).toEqual([]);
  });

  test("the dish is the one that the Learner picks, and in one minute the one that they take most", () => {
    const played = on(24);
    const [asked] = of(played, "your-day");
    expect(asked?.told.at(-1)).toMatchObject({ text: "What do you bring?", isLarge: true });
    expect(textOf(played).find((text) => text.startsWith("Her list"))).toMatch(/Not spicy: [a-z]/);
    const short = on(24, { minutes: 1, answers: { dinner: friedRice } });
    expect(turnsOf(short)).toContain("order-khao-pad-chicken");
    expect(textOf(short)).toContain(
      "Her list for tomorrow: “Boxer: chicken. Iced coffee: ice. Not spicy: fried rice.”",
    );
  });
});

const orderOf = (dish: Answer, minutes: Minutes) => {
  const played = on(24, { minutes, answers: { dinner: dish } });
  const turn = of(played, "speak").find(({ line }) => line.startsWith("order-"));
  const heard = voicesOf(played).filter(({ clip }) => clip.line.startsWith("order-"));
  return { heard: heard.map(({ clip }) => clip.line), turn, text: textOf(played) };
};

describe("what the cook writes down for the Learner on Evening 24", () => {
  const porkLeg = { id: "khao-kha-moo", words: "khao kha moo", line: "order-khao-kha-moo" };
  test("is never their own dish, so they have something to set right", () => {
    for (const minutes of [1, 3, 6] as const) {
      expect(orderOf(friedRice, minutes).heard).toEqual(["order-khao-kha-moo"]);
      expect(orderOf(porkLeg, minutes).heard).toEqual(["order-som-tam"]);
    }
    const { turn, text } = orderOf(porkLeg, 1);
    expect(turn?.line).toBe("order-khao-kha-moo");
    expect(text).toContain(
      "Her list for tomorrow: “Boxer: chicken. Iced coffee: ice. Not spicy: khao kha moo.”",
    );
  });

  test("is set right with a dish that the page names, because she waits", () => {
    for (const [dish, name] of [
      [friedRice, "fried rice"],
      [porkLeg, "khao kha moo"],
      [{ id: "nothing", words: "nothing at all" }, "fried rice"],
    ] as const) {
      const { turn, text } = orderOf(dish, 1);
      expect(text).toContain(`You want to bring ${name}.`);
      expect(turn).toMatchObject({ asks: "Tell her quickly:", to: { id: "cook" } });
    }
  });
});

test("the plan of the day on Evening 22 is said aloud, also before the Core Words are recorded", () => {
  const today = remembering(publishedLibrary());
  for (const [id, line] of [
    ["work", "core-going-to-work"],
    ["friend", "core-meet-a-friend"],
    ["home", "core-going-back-to-room"],
  ] as const) {
    const picks: Learner = (moment) =>
      moment.kind === "your-day"
        ? moment.sentences.find((one) => one.id === id)?.press
        : goodLearner(moment);
    expect(turnsOf(on(22, {}, picks))).toContain(line);
    expect(turnsOf(on(22, { library: today }, picks))).toContain("out-for-walk");
  }
});

const isPublished = (line: string) => !line.startsWith("core-");

const askedAtTheLight = (library: ReturnType<typeof libraryOf>) =>
  of(on(26, { library }), "choice")[0]?.told.flatMap((one) =>
    one.is === "voice" ? [one.clip.line] : [],
  );

describe("while the Core Words aren't recorded", () => {
  const today = remembering(publishedLibrary());

  test("what he says on the phone stands there in English, and he says it to his family", () => {
    const now = on(21, { library: libraryOf(isPublished) });
    expect(textOf(now)).toContain("“I'll go tomorrow,” he says.");
    const phone = voicesOf(on(21)).filter(({ clip }) => clip.line === "core-ill-go-tomorrow");
    expect(phone).toMatchObject([{ isToFamily: true }]);
  });

  test("he asks for a meal where the Learner can only answer that", () => {
    expect(askedAtTheLight(real)).toEqual(["hows-it-going"]);
    expect(askedAtTheLight(today)).toEqual(["eaten-yet"]);
  });
});

test("each answer at the last red light has an end of its own, and the ticket is in all of them", () => {
  const ends = ["hungry", "tired", "good"].map((id) => on(26, {}, choosing(id)));
  const replies = ends.map(
    (played) =>
      voicesOf(played)
        .filter(({ who }) => who.id === "driver")
        .at(-1)?.clip.line,
  );
  expect(replies).toEqual(["not-yet-hungry#1", "im-sleepy#1", "im-good#1"]);
  for (const played of ends) {
    expect(textOf(played)).toContain("Under the string there is a bus ticket.");
    expect(thingsIn(played)).toEqual(["lunch-open", "three-fans", "box-with-ticket"]);
  }
});
