import { linesToRecord, talkLineMeanings } from "@streetthai/content/talk-lines";
import { describe, expect, test } from "vitest";
import {
  linesIn,
  startOneMore,
  talkLibrary,
  type LineId,
  type TalkLibrary,
  type TalkWorld,
} from "../index.ts";
import { street } from "../street.ts";
import {
  isForEverybody,
  published,
  publishedLibrary,
  remembering,
  withCoreLines,
} from "./real-library.ts";
import { chanceOf, memoryOf, of, play, recordBefore, visit, voicesOf, worldOf } from "./world.ts";

const named = linesIn(street);
const ids = [...new Set(named.map(({ line }) => line))];
const own = [...new Set(named.flatMap(({ line, by }) => (by === "learner" ? [line] : [])))];

const today = remembering(publishedLibrary());
const offline = remembering(publishedLibrary(isForEverybody));
const offlineLater = remembering(withCoreLines(publishedLibrary(isForEverybody)));

const playingOnly = (library: TalkLibrary, plays: (line: LineId) => boolean): TalkLibrary => ({
  ...library,
  lengthOf: (clip) => (plays(clip.line) ? library.lengthOf(clip) : undefined),
});

const noCountry = { ownLines: { "from-uk": "country-not-chosen" } };

const toldWith = (library: TalkLibrary, learner: Partial<TalkWorld> = {}): readonly number[] =>
  street.evenings.flatMap(({ evening }) => {
    const world = worldOf({ evening, library, memory: memoryOf({ hello: 1 }), ...learner });
    const { record } = visit({ record: recordBefore(evening), world });
    return record.owed.some(({ kind }) => kind === "evening") ? [evening] : [];
  });

const heldWith = (library: TalkLibrary, learner: Partial<TalkWorld> = {}): readonly string[] => {
  const steps = Object.fromEntries(own.map((line) => [line, 3]));
  return street.bigTalks.flatMap(({ id, evening }) => {
    const held = new Set(street.bigTalks.flatMap((one) => (one.id === id ? [] : [one.id])));
    const memory = memoryOf(steps);
    const world = worldOf({ evening: evening + 1, held, library, memory, ...learner });
    const record = recordBefore(evening + 1);
    const talk = play(startOneMore({ record, world, minutes: 3, random: chanceOf(0.5) }));
    return talk.record.owed.some((fact) => fact.kind === "big-talk" && fact.talk === id)
      ? [id]
      : [];
  });
};

describe("every line of every script", () => {
  test("is in the library, or on the list of lines that are still to be recorded", () => {
    const nowhere = ids.filter((id) => !(id in talkLineMeanings) && !(id in linesToRecord));
    expect(ids.length).toBeGreaterThan(300);
    expect(nowhere).toEqual([]);
  });

  test("has a voice for whoever says it, once it is published", () => {
    const silent = named.filter(({ line, voice }) => {
      const recorded = (["female", "male"] as const).filter((one) => published.find(line, one));
      const needed = voice === undefined ? (["female", "male"] as const) : [voice];
      return recorded.length > 0 && !needed.every((one) => recorded.includes(one));
    });
    expect(silent).toEqual([]);
  });

  test("is known as a question when the Learner asks with it", () => {
    const asked = own.filter((line) => today.isQuestion(line));
    expect(asked).toEqual(expect.arrayContaining(["eaten-yet", "and-you"]));
    expect(["hello", "im-good#1", "not-spicy"].some((line) => asked.includes(line))).toBe(false);
  });

  test("says bpâa or lung only when somebody else says it", () => {
    const calls = own.filter((line) =>
      (published.find(line, "female")?.spoken.syllables ?? []).some(({ soundSpelling }) =>
        ["bpâa", "lung"].includes(soundSpelling),
      ),
    );
    expect(calls).toEqual([]);
  });

  test("is free of allergies", () => {
    const meanings: Readonly<Record<LineId, string>> = { ...talkLineMeanings, ...linesToRecord };
    expect(ids.filter((id) => /allerg/i.test(`${id} ${meanings[id] ?? ""}`))).toEqual([]);
  });
});

describe("with the lines that are published today", () => {
  test("the whole story can be told, and every Big Talk can be held", () => {
    expect(toldWith(today)).toEqual(street.evenings.map(({ evening }) => evening));
    expect(heldWith(today)).toEqual(street.bigTalks.map(({ id }) => id));
  });

  test("the story goes on for whoever hasn't said which country they are from", () => {
    const library = playingOnly(today, (line) => line !== "country-not-chosen");
    expect(toldWith(library, noCountry)).toEqual(street.evenings.map(({ evening }) => evening));
    expect(heldWith(library, noCountry)).toContain("dinner-at-the-stall");
  });

  test("the whole story can be told without a signal, too, when the phone has no line of the Pass", () => {
    expect(toldWith(offline)).toEqual(street.evenings.map(({ evening }) => evening));
  });

  test("without a signal four Big Talks wait for the Core Words, and then all can be held", () => {
    const waiting = street.bigTalks.filter(({ id }) => !heldWith(offline).includes(id));
    expect(waiting.map(({ id }) => id)).toEqual([
      "ride-in-the-rain",
      "air-con-is-broken",
      "you-are-late",
      "dinner-at-ploys-home",
    ]);
    expect(heldWith(offlineLater)).toEqual(street.bigTalks.map(({ id }) => id));
  });

  test("every question about the day has more than one true answer, with and without a signal", () => {
    const questions = [today, offline, offlineLater].flatMap((library) =>
      street.evenings.flatMap(({ evening }) =>
        ([1, 3, 6] as const).flatMap((minutes) => {
          const world = worldOf({ evening, library, memory: memoryOf({ hello: 1 }) });
          return of(visit({ minutes, record: recordBefore(evening), world }), "your-day");
        }),
      ),
    );
    const only = questions.filter(
      (one) => one.own === undefined && one.pictures.length + one.sentences.length < 2,
    );
    expect(questions.length).toBeGreaterThan(80);
    expect(new Set(only.map(({ questionId }) => questionId))).toEqual(new Set());
  });

  test("no visit without a signal plays a line that the phone doesn't have", () => {
    const missing = street.evenings.flatMap(({ evening }) => {
      const world = worldOf({ evening, library: offline, memory: memoryOf({ hello: 1 }) });
      const played = visit({ minutes: 6, record: recordBefore(evening), world });
      const clips = [
        ...voicesOf(played),
        ...of(played, "grow"),
        ...of(played, "line"),
        ...of(played, "say-after"),
      ].flatMap(({ clip }) => clip ?? []);
      return clips.filter(({ line, voice }) => published.find(line, voice)?.access === "pass");
    });
    expect(missing).toEqual([]);
  });
});

const wordsAround = (line: string) =>
  Object.fromEntries(today.near({ line, voice: "female" }).map((one) => [one.line, one.word]));

test("the wrong plate is the same dish with something else, and one word says what", () => {
  expect(wordsAround("order-khao-pad-chicken")).toEqual({
    "order-khao-pad-pork": "pork",
    "order-khao-pad-seafood": "seafood",
    "order-khao-pad-shrimp": "shrimp",
  });
});

test("a dish that comes in one way only is mixed up with others, by their whole names", () => {
  expect(wordsAround("order-som-tam")).toMatchObject({
    "order-pad-thai-seafood": "pad thai with seafood",
  });
  expect(wordsAround("order-mango-sticky-rice")).toMatchObject({
    "order-khao-man-gai": "khao man gai",
  });
});

test("a day has the English of an answer, and only where its line says something else by itself", () => {
  const days = Object.fromEntries(today.answersIn("days").map((one) => [one.id, one]));
  expect(days["market"]).toMatchObject({ line: "where-off-to#2", means: "I went to the market." });
  expect(days["sea"]?.line).toBeDefined();
  expect(days["sea"]).not.toHaveProperty("means");
});

describe("the scripts", () => {
  test("give each Evening, talk, question and errand an id of its own", () => {
    const lists = [
      street.evenings.map(({ evening }) => evening),
      street.bigTalks.map(({ id }) => id),
      street.smallTalks.map(({ id }) => id),
      street.dayQuestions.map(({ id }) => id),
      street.errands.map(({ id }) => id),
      ids.filter((id) => id in street.beliefs),
    ];
    for (const list of lists) expect(new Set<unknown>(list).size).toBe(list.length);
    expect(street.evenings.map(({ evening }) => evening)).toEqual(
      Array.from({ length: 26 }, (_, index) => index + 1),
    );
  });

  test("an Evening that is written whole has one place for its Big Talk, and no other Evening has one", () => {
    const places = street.evenings.flatMap((one) =>
      "whole" in one
        ? [
            [
              one.evening,
              one.whole.filter((turn) => typeof turn === "object" && turn.type === "big-talk-here")
                .length,
            ],
          ]
        : [],
    );
    const talks = street.bigTalks.map(({ evening }) => evening);
    expect(places.length).toBeGreaterThan(4);
    expect(places).toEqual(
      places.map(([evening = 0]) => [evening, talks.includes(evening) ? 1 : 0]),
    );
  });

  test("nobody asks how it is going when the answer is a place", () => {
    const places = street.dayQuestions.filter(({ list }) => list === "days");
    const ride = street.errands.flatMap(({ id, news }) => (id === "ride" ? [news] : []));
    const asked = [...places, ...ride].map(({ asks }) => JSON.stringify(asks));
    expect(asked).toHaveLength(3);
    expect(asked.filter((asks) => asks.includes('"hows-it-going"'))).toEqual([]);
  });

  test("no belief is the Learner's own line, and only whoever serves can be nearly right", () => {
    for (const [line, beliefs] of Object.entries(street.beliefs)) {
      expect(beliefs.map((belief) => belief.line)).not.toContain(line);
    }
    const near = Object.entries(street.beliefs).filter(([, all]) => all.some((one) => one.near));
    expect(near.map(([line]) => line)).toEqual(["have-this-one"]);
  });

  test("the plate that came instead has a name that fits into “So tonight you eat …”", () => {
    const { near } = talkLibrary({
      lines: published,
      voice: "female",
      days: [],
      plays: isForEverybody,
      dishes: [
        {
          id: "khao-pad",
          words: "fried rice",
          kinds: [
            { line: "order-khao-pad-chicken", name: "Chicken" },
            { line: "order-khao-pad-pork", name: "Pork" },
            { line: "order-khao-pad-shrimp", name: "Shrimp" },
          ],
        },
        {
          id: "pad-thai",
          words: "pad thai",
          kinds: [
            { line: "order-pad-thai-chicken", name: "Chicken" },
            { line: "order-pad-thai-plain", name: "Plain", words: "plain pad thai" },
          ],
        },
        { id: "som-tam", words: "som tam" },
      ],
    });
    const wordsNear = (line: LineId) => near({ line, voice: "female" }).map(({ word }) => word);
    expect(wordsNear("order-khao-pad-chicken")).toEqual(["pork", "shrimp"]);
    expect(wordsNear("order-pad-thai-chicken")).toEqual(["plain pad thai"]);
    expect(wordsNear("order-som-tam")).toEqual(
      expect.arrayContaining(["pad thai with chicken", "plain pad thai"]),
    );
  });
});
