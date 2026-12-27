import { createContentCatalog, type VendorLine } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import {
  answerQuestions,
  answersOf,
  areClearlyDifferent,
  hasTwoAnswers,
  needsTheEar,
  runLength,
  shortestRun,
  type AskedPhrase,
} from "../src/features/answer-drill/answer-questions.ts";
import { firstPhrases } from "../src/features/answer-drill/answers-words.ts";
import { believableAnswers } from "../src/features/answer-drill/believable-answers.ts";
import { choiceCount } from "../src/features/answer-drill/choice-count.ts";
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

test("a phrase with one answer is not asked, because the Learner has read that answer on its page", () => {
  const single = phrase("single", [["Only.", "only"]]);
  for (let seed = 1; seed <= 20; seed += 1) {
    const met = [single, ...library.slice(0, 3)];
    const questions = answerQuestions({ met, starters: library }, randomFrom(seed));
    expect(questions.map(({ id }) => id)).not.toContain("single");
  }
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

test("a choice from another phrase does not come back in the run while there are others", () => {
  const met = library.slice(0, 3);
  for (let seed = 1; seed <= 20; seed += 1) {
    const third = answerQuestions({ met, starters: library }, randomFrom(seed)).flatMap(
      ({ id, choices }) => {
        const own = met.find((it) => it.id === id)?.replyVariants.map(({ meaning }) => meaning);
        return choices.filter((choice) => own?.includes(choice) !== true);
      },
    );
    expect(third).toHaveLength(3);
    expect(new Set(third).size).toBe(3);
  }
});

test("beside somebody who speaks of themselves stands another who does", () => {
  const name = phrase("name", [
    ["My name's Bee.", "bee"],
    ["I live here.", "live"],
  ]);
  const starters = [
    phrase("from", [["I'm from Chiang Mai.", "mai"]]),
    phrase("ice", [["Ice?", "ice"]]),
    phrase("ok", [["Fine.", "fine"]]),
  ];
  const met = [name, ...library.slice(0, 2)];
  const questions = answerQuestions({ met, starters }, randomFrom(2));
  expect(questions.find(({ id }) => id === "name")?.choices.toSorted()).toEqual([
    "I live here.",
    "I'm from Chiang Mai.",
    "My name's Bee.",
  ]);
});

test("in the free Topics a phrase is asked only with two clearly different answers", async () => {
  const ids = (await freeCards()).filter(needsTheEar).map(({ id }) => id);
  expect(ids).toEqual(expect.arrayContaining(["my-name-sam", "thank-you", "how-much"]));
  expect(ids).not.toContain("whats-your-name");
  expect(ids).not.toContain("sorry");
});

test("every phrase asked in the free Topics has a third choice that somebody could say there", async () => {
  const cards = await freeCards();
  const answers = cards.flatMap(answersOf).filter(({ isShort }) => isShort);
  const without = cards.filter(needsTheEar).filter((card) => {
    const own = answersOf(card);
    return !(believableAnswers[card.id] ?? []).some((meaning) =>
      answers.some(
        (answer) =>
          answer.meaning === meaning && own.every((one) => areClearlyDifferent(one, answer)),
      ),
    );
  });
  expect(without.map(({ id }) => id)).toEqual([]);
});

test("every third choice that the code names is still an answer in the free Topics", async () => {
  const answers = new Set((await freeCards()).flatMap(answersOf).map(({ meaning }) => meaning));
  const gone = Object.values(believableAnswers)
    .flat()
    .filter((meaning) => !answers.has(meaning));
  expect(gone).toEqual([]);
});

test("on every day of the free phrases the third choice is one that somebody could well say there", async () => {
  const content = createContentCatalog("user-testing", committedLibrary);
  const ids = content.phrases.filter(({ access }) => access === "free").map(({ id }) => id);
  const odd = new Set<string>();
  for (let count = firstPhrases; count <= ids.length; count += 3) {
    const opened = ids.slice(0, count);
    const places = { opened, recent: opened };
    const source = await loadAnswerSource({ content, places, access: undefined });
    for (let seed = 1; seed <= 12; seed += 1) {
      for (const { id, choices } of answerQuestions(source, randomFrom(seed))) {
        const card = source.met.find((met) => met.id === id);
        if (card === undefined || !needsTheEar(card)) continue;
        const fitting = [
          ...card.replyVariants.map(({ meaning }) => meaning),
          ...(believableAnswers[id] ?? []),
        ];
        for (const choice of choices)
          if (!fitting.includes(choice)) odd.add(`${id}: ${choice}, after ${count} phrases`);
      }
    }
  }
  expect([...odd]).toEqual([]);
});

test("wherever a Learner begins in the free Topics, a run opens after the phrases that its row names", async () => {
  const cards = await freeCards();
  const closed = cards.slice(firstPhrases - 1).flatMap((_, index) => {
    const met = cards.slice(index, index + firstPhrases);
    const run = answerQuestions({ met, starters: cards }, randomFrom(index + 1));
    return run.length < shortestRun ? [met[0]?.id] : [];
  });
  expect(closed).toEqual([]);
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
    { met: [same, twin, ...others, phrase("extra", twoAnswers(91))], starters: [], heard },
    randomFrom(8),
  ).map(({ id }) => id);
  expect(asked).toContain("extra");
  expect(asked).not.toContain("same");
});

test("an answer without a clip in one voice is left out, and a long one is only a choice", () => {
  const line = spoken("a b c d e");
  const card: AskedPhrase = {
    id: "bus",
    topicId: "taxi",
    meaning: "Where is the bus?",
    lines: said,
    replyVariants: [
      { meaning: "Turn left.", lines: { male: line, female: line } },
      {
        meaning: "Over there.",
        lines: { male: spoken("k l m n o p"), female: spoken("k l m n o p") },
      },
      { meaning: "No bus.", lines: { male: line, female: { ...line, clip: undefined } } },
    ],
  };
  expect(answersOf(card).map(({ meaning, isShort }) => [meaning, isShort])).toEqual([
    ["Turn left.", true],
    ["Over there.", false],
  ]);
  for (let seed = 1; seed <= 20; seed += 1) {
    const met = [card, ...library.slice(0, 2)];
    const bus = answerQuestions({ met, starters: library }, randomFrom(seed)).find(
      ({ id }) => id === "bus",
    );
    expect(bus?.meaning).toBe("Turn left.");
    expect(bus?.choices).toContain("Over there.");
  }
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

async function freeCards(): Promise<readonly AskedPhrase[]> {
  const content = createContentCatalog("user-testing", committedLibrary);
  const places = { opened: [], recent: [] };
  return (await loadAnswerSource({ content, places, access: undefined })).starters;
}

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
