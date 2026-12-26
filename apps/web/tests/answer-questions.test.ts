import { createContentCatalog, type VendorLine } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import {
  answerQuestions,
  answersOf,
  areClearlyDifferent,
  choiceCount,
  hasTwoAnswers,
  needsTheEar,
  runLength,
  shortestRun,
  type AskedPhrase,
} from "../src/features/answer-drill/answer-questions.ts";
import { firstPhrases } from "../src/features/answer-drill/answers-words.ts";
import { believableAnswers } from "../src/features/answer-drill/believable-answers.ts";
import { loadAnswerSource } from "../src/features/answer-drill/met-phrases.ts";
import { randomFrom } from "./random-from.ts";

test("a run has six answers with three different choices each, and the right one is among them", () => {
  for (let seed = 1; seed <= 30; seed += 1) {
    const questions = answerQuestions({ met: library, starters: [] }, randomFrom(seed));
    expect(questions).toHaveLength(runLength);
    expect(new Set(questions.map(({ id }) => id)).size).toBe(runLength);
    for (const { choices, meaning } of questions) {
      expect(new Set(choices).size).toBe(choiceCount);
      expect(choices).toContain(meaning);
    }
  }
});

test("both answers to a phrase are choices when they differ clearly, so the ear has to decide", () => {
  const questions = answerQuestions({ met: library, starters: [] }, randomFrom(7));
  for (const { id, choices } of questions) {
    const own = library.find((met) => met.id === id)?.replyVariants ?? [];
    expect(own.every(({ meaning }) => choices.includes(meaning))).toBe(true);
  }
});

test("a Learner who met few phrases gets a shorter run, and every question is about one of them", () => {
  for (const count of [3, 4, 5]) {
    const met = library.slice(-count);
    const questions = answerQuestions({ met, starters: library }, randomFrom(3));
    expect(questions.map(({ id }) => id).toSorted()).toEqual(met.map(({ id }) => id).toSorted());
    for (const { choices } of questions) expect(new Set(choices).size).toBe(choiceCount);
  }
});

test("a phrase with one answer that the Learner met is asked before any that they did not meet", () => {
  const met = [0, 1, 2].map((index) =>
    phrase(`single-${index}`, [[`Only${index}.`, `only${index}`]]),
  );
  const questions = answerQuestions({ met, starters: library }, randomFrom(3));
  expect(questions.map(({ id }) => id).toSorted()).toEqual(met.map(({ id }) => id));
});

test("in the library a run opens after as many phrases as the page says, not before, and asks only about what was met", async () => {
  const content = createContentCatalog("user-testing", committedLibrary);
  const inOrder = content.topics.flatMap(({ scenes }) => scenes.flatMap(({ phrases }) => phrases));
  const questionsAfter = async (count: number) => {
    const opened = inOrder.slice(0, count).map(({ id }) => id);
    const places = { opened, recent: opened };
    const source = await loadAnswerSource({ content, places, access: undefined });
    return answerQuestions(source, randomFrom(5)).map(({ id }) => id);
  };
  const first = await questionsAfter(firstPhrases);
  expect(first).toHaveLength(shortestRun);
  const met = inOrder.slice(0, firstPhrases).map(({ id }) => id);
  expect(met).toEqual(expect.arrayContaining(first));
  expect(await questionsAfter(firstPhrases - 1)).toEqual([]);
});

test("a phrase that was only opened, and neither heard nor left with Next, is not asked", async () => {
  const content = createContentCatalog("user-testing", committedLibrary);
  const [firstScene] = content.topics[0]?.scenes ?? [];
  const opened = firstScene?.phrases.map(({ id }) => id) ?? [];
  const unheard = opened.slice(1);
  const places = { opened, recent: opened, unheard };
  const source = await loadAnswerSource({ content, places, access: undefined });
  expect(source.met.map(({ id }) => id)).toEqual(opened.slice(0, 1));
  expect(answerQuestions(source, randomFrom(5))).toEqual([]);
});

test("a wrong choice from another phrase does not come back in the run while there are others", () => {
  const met = [0, 1, 2].map((index) =>
    phrase(`single-${index}`, [[`Only${index}.`, `only${index}`]]),
  );
  for (let seed = 1; seed <= 20; seed += 1) {
    const wrong = answerQuestions({ met, starters: library }, randomFrom(seed)).flatMap(
      ({ choices, meaning }) => choices.filter((choice) => choice !== meaning),
    );
    expect(new Set(wrong).size).toBe(wrong.length);
  }
});

test("beside somebody who speaks of themselves stand others who do", () => {
  const met = [phrase("name", [["My name's Bee.", "bee"]]), ...library.slice(0, 2)];
  const starters = [
    phrase("from", [["I'm from Chiang Mai.", "mai"]]),
    phrase("ice", [["Ice?", "ice"]]),
    phrase("slow", [["I'll speak slowly.", "slow"]]),
    phrase("ok", [["Fine.", "fine"]]),
  ];
  const questions = answerQuestions({ met, starters }, randomFrom(2));
  expect(questions.find(({ id }) => id === "name")?.choices.toSorted()).toEqual([
    "I'll speak slowly.",
    "I'm from Chiang Mai.",
    "My name's Bee.",
  ]);
});

test("a question that only one kind of answer fits is not asked, because nobody has to listen", async () => {
  const content = createContentCatalog("user-testing", committedLibrary);
  const places = { opened: [], recent: [] };
  const { starters } = await loadAnswerSource({ content, places, access: undefined });
  const known = starters.filter((it) => answersOf(it).length > 0 && !needsTheEar(it));
  const ids = known.map(({ id }) => id);
  expect(ids).toEqual(expect.arrayContaining(["whats-your-name", "where-from", "what-do-you-do"]));
  expect(starters.filter(needsTheEar).map(({ id }) => id)).toContain("how-much");
});

test("a phrase with one short answer has two others that somebody could say there, all in the library", async () => {
  const content = createContentCatalog("user-testing", committedLibrary);
  const places = { opened: [], recent: [] };
  const { starters } = await loadAnswerSource({ content, places, access: undefined });
  const single = starters.filter(
    (it) => answersOf(it).length > 0 && !hasTwoAnswers(it) && needsTheEar(it),
  );
  const answers = starters.flatMap(answersOf);
  for (const one of single) {
    const found = (believableAnswers[one.id] ?? []).flatMap(
      (meaning) => answers.find((answer) => answer.meaning === meaning) ?? [],
    );
    for (const own of answersOf(one)) {
      const [first, ...rest] = found.filter((other) => areClearlyDifferent(own, other));
      const second = rest.find((other) => first !== undefined && areClearlyDifferent(first, other));
      expect(second, `${one.id}: ${own.meaning}`).toBeDefined();
    }
  }
});

test("a run does not open for a Learner who met one phrase or none", () => {
  expect(answerQuestions({ met: [], starters: library }, randomFrom(4))).toEqual([]);
  expect(answerQuestions({ met: library.slice(0, 1), starters: library }, randomFrom(4))).toEqual(
    [],
  );
});

test("the phrases that were asked before wait while there are others", () => {
  const first = answerQuestions({ met: library, starters: [] }, randomFrom(1));
  const heard = new Map(first.map(({ id, meaning }) => [id, { meaning, isMissed: false }]));
  const second = answerQuestions({ met: library, starters: [], heard }, randomFrom(2));
  expect(second.filter(({ id }) => heard.has(id))).toEqual([]);
});

test("new phrases with one answer take turns with the understood ones that have two", () => {
  const single = Array.from({ length: 6 }, (_, index) =>
    phrase(`single-${index}`, [[`Only${index}.`, `only${index}`]]),
  );
  const heard = new Map(library.map(({ id }) => [id, { meaning: "Heard.", isMissed: false }]));
  const questions = answerQuestions(
    { met: [...library, ...single], starters: [], heard },
    randomFrom(6),
  );
  const ids = questions.map(({ id }) => id);
  expect(ids.filter((id) => id.startsWith("single"))).toHaveLength(3);
  expect(ids).toEqual(expect.arrayContaining(library.slice(0, 3).map(({ id }) => id)));
});

test("a phrase that comes back gets its other answer, the one asked longest ago first", () => {
  const heard = new Map(
    library.map(({ id }, index) => [id, { meaning: `First${index}.`, isMissed: false }]),
  );
  const questions = answerQuestions({ met: library, starters: [], heard }, randomFrom(2));
  const oldest = library.slice(0, runLength);
  expect(questions.map(({ id }) => id).toSorted()).toEqual(oldest.map(({ id }) => id).toSorted());
  expect(questions.filter(({ meaning }) => meaning.startsWith("First"))).toEqual([]);
});

test("a missed answer opens the next run and is the same one", () => {
  const missed = library.slice(9, 11);
  const heard = new Map(
    missed.map(({ id, replyVariants }) => [
      id,
      { meaning: replyVariants[1]?.meaning ?? "", isMissed: true },
    ]),
  );
  const questions = answerQuestions({ met: library, starters: [], heard }, randomFrom(6));
  const meanings = questions.map(({ meaning }) => meaning);
  expect(meanings).toEqual(expect.arrayContaining(["Second9?", "Second10?"]));
});

test("an answer that was missed a moment ago waits, and is never asked with the same meaning", () => {
  const first = answerQuestions({ met: library, starters: [] }, randomFrom(1));
  const heard = new Map(
    first.map(({ id, meaning }) => [id, { meaning, isMissed: true, isHeld: true }]),
  );
  const second = answerQuestions({ met: library, starters: [], heard }, randomFrom(2));
  expect(second.filter(({ id }) => heard.has(id))).toEqual([]);
  const few = library.filter(({ id }) => heard.has(id));
  for (let seed = 1; seed <= 20; seed += 1) {
    const again = answerQuestions({ met: few, starters: [], heard }, randomFrom(seed));
    expect(again.filter(({ id, meaning }) => heard.get(id)?.meaning === meaning)).toEqual([]);
  }
});

test("a run opens with a phrase that was not asked before, while there is one", () => {
  const heard = new Map(
    library.slice(1).map(({ id }) => [id, { meaning: "Another", isMissed: false }]),
  );
  const [fresh] = library;
  for (let seed = 1; seed <= 20; seed += 1) {
    const [opening] = answerQuestions({ met: library, starters: [], heard }, randomFrom(seed));
    expect(opening?.id).toBe(fresh?.id);
  }
});

test("a missed answer to a phrase that the Learner did not meet is not asked again", () => {
  const [missed] = library.slice(12);
  const id = missed?.id ?? "";
  const heard = new Map([[id, { meaning: "First12.", isMissed: true }]]);
  const met = library.slice(0, runLength);
  const questions = answerQuestions({ met, starters: library, heard }, randomFrom(3));
  expect(questions).toHaveLength(runLength);
  expect(questions.map((one) => one.id)).not.toContain(id);
});

test("a phrase waits when its other answer is asked already, while there are others", () => {
  const same: AskedPhrase = {
    ...phrase("same", [
      ["Heard before.", "z"],
      ["First0.", "one0"],
    ]),
    id: "same",
  };
  const twin: AskedPhrase = {
    ...phrase("twin", [
      ["First0.", "one0"],
      ["Missed.", "y"],
    ]),
    id: "twin",
  };
  const heard = new Map([
    ["same", { meaning: "Heard before.", isMissed: false }],
    ["twin", { meaning: "First0.", isMissed: true }],
  ]);
  const others = library.slice(1, 5);
  const asked = answerQuestions(
    { met: [same, twin, ...others, phrase("extra", [["Later.", "x"]])], starters: [], heard },
    randomFrom(8),
  ).map(({ id }) => id);
  expect(asked).toContain("extra");
  expect(asked).not.toContain("same");
});

test("an answer is left out when it is long, has no clip in one voice, or repeats a word of the phrase", () => {
  const line = spoken("a b c d e");
  expect(
    answersOf({
      id: "bus",
      topicId: "taxi",
      meaning: "Where is the bus?",
      lines: said,
      replyVariants: [
        { meaning: "Turn left.", lines: { male: line, female: line } },
        { meaning: "Turn right.", lines: { male: line, female: spoken("a b c d e f") } },
        { meaning: "Over there.", lines: { male: line, female: { ...line, clip: undefined } } },
        { meaning: "No bus today.", lines: { male: line, female: line } },
      ],
    }).map(({ meaning }) => meaning),
  ).toEqual(["Turn left."]);
});

test("answers that share a word, a syllable or a meaning are too alike", () => {
  const alike = phrase("one", [
    ["Turn left here.", "a"],
    ["Go left.", "b"],
  ]);
  const soundsAlike = phrase("two", [
    ["Tomorrow.", "same"],
    ["Yesterday.", "same"],
  ]);
  const meansAlike = phrase("three", [
    ["You're welcome.", "c"],
    ["It's nothing.", "d"],
  ]);
  const bothAgree = phrase("five", [
    ["Great!", "g"],
    ["OK.", "h"],
  ]);
  const different = phrase("four", [
    ["Tomorrow.", "e"],
    ["Turn left.", "f"],
  ]);
  expect([alike, soundsAlike, meansAlike, bothAgree, different].map(hasTwoAnswers)).toEqual([
    false,
    false,
    false,
    false,
    true,
  ]);
});

test("a choice from another phrase never comes close to the right answer or to the other choice", () => {
  const every = library.flatMap(answersOf);
  const alike = Array.from({ length: 10 }, (_, seed) =>
    answerQuestions({ met: library, starters: [] }, randomFrom(seed + 1)),
  )
    .flat()
    .filter(({ choices }) => {
      const shown = every.filter(({ meaning }) => choices.includes(meaning));
      return shown.some((one) =>
        shown.some((other) => one !== other && !areClearlyDifferent(one, other)),
      );
    });
  expect(alike).toEqual([]);
});

test("a phrase that leans on what was said before is never asked alone", () => {
  const leaning = ["and-you", "sorry-what"].map((id) => phrase(id, twoAnswers(90)));
  const met = [...leaning, ...library.slice(0, 6)];
  const questions = answerQuestions({ met, starters: [] }, randomFrom(5));
  expect(questions).toHaveLength(runLength);
  expect(questions.filter(({ id }) => leaning.some((it) => it.id === id))).toEqual([]);
});

test("the first phrases of the library stay out once the Learner met enough", () => {
  const met = library.slice(0, runLength);
  const questions = answerQuestions({ met, starters: library }, randomFrom(4));
  expect(questions.map(({ id }) => id).toSorted()).toEqual(met.map(({ id }) => id).toSorted());
});

test("without enough phrases the run is shorter, and without any it is empty", () => {
  expect(answerQuestions({ met: library.slice(0, 3), starters: [] }, randomFrom(1))).toHaveLength(
    3,
  );
  expect(answerQuestions({ met: [], starters: [] }, randomFrom(1))).toEqual([]);
});

const ownLine = { thai: "", particle: "kráp", syllables: [] } as const;
const said: AskedPhrase["lines"] = {
  male: { ...ownLine, syllables: [] },
  female: { ...ownLine, syllables: [], particle: "kâ" },
};

const library: readonly AskedPhrase[] = Array.from({ length: 16 }, (_, index) =>
  phrase(`phrase-${index}`, twoAnswers(index)),
);

function twoAnswers(index: number): [string, string][] {
  return [
    [`First${index}.`, `one${index}`],
    [`Second${index}?`, `two${index}`],
  ];
}

function phrase(id: string, answers: readonly (readonly [string, string])[]): AskedPhrase {
  return {
    id,
    topicId: "taxi",
    meaning: `Said ${id}.`,
    lines: said,
    replyVariants: answers.map(([meaning, sound]) => {
      const line = spoken(sound);
      return { meaning, lines: { male: line, female: line } };
    }),
  };
}

function spoken(
  sounds: string,
): VendorLine & AskedPhrase["replyVariants"][number]["lines"]["male"] {
  return {
    thai: "",
    particle: "kráp",
    syllables: [...sounds.split(" "), "kráp"].map((soundSpelling) => ({
      soundSpelling,
      tone: "mid",
      joinsNext: false,
    })),
    clip: { url: "/clip.mp3", source: "preview" },
  };
}
