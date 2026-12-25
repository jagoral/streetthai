import { freeTopics, parseStudioPack, voices, type PhraseLine } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import frozenLibrary from "../../../src/content/fixtures/frozen-library.json";
import {
  cardsOf,
  numberReadings,
  publishedIndex,
  readLibrary,
  refreshedPacks,
  repoRoot,
  saidWords,
  soundSpellingProblems,
  unlisted,
  workingCopy,
  type Library,
} from "../index.ts";
import { topics } from "../library-map.ts";

const library = await readLibrary(workingCopy(repoRoot));
const pack = {
  phrases: library.published.flatMap(({ phrases }) => phrases),
  prices: library.published.flatMap(({ prices }) => prices),
  dishes: library.published.flatMap(({ dishes }) => dishes),
};
const spoken = voices.flatMap((voice) =>
  [
    ...pack.phrases.flatMap((card) => [
      card.lines,
      ...card.replyVariants.map(({ lines }) => lines),
    ]),
    ...pack.prices.map(({ lines }) => lines),
    ...pack.dishes.map(({ sentences }) => sentences),
  ].flatMap((lines) => {
    const line = lines[voice];
    return line === undefined ? [] : [{ ...line, voice }];
  }),
);

test("kept items still pass today's Sound Spelling rules", () => {
  expect(spoken.length).toBeGreaterThan(0);
  const problems = spoken.flatMap(({ thai, syllables }) =>
    syllables.flatMap(({ soundSpelling, tone }) =>
      soundSpellingProblems(soundSpelling, tone).map((problem) => `${thai}: ${problem}`),
    ),
  );
  expect(problems).toEqual([]);
});

test("each pack is what the manifest and the decisions make of it; if not, run content:topics", () => {
  expect(byId(library.published)).toEqual(byId(refreshedPacks(library)));
});

test("the index says what the packs say, in the order of the map; if not, run content:topics", () => {
  expect(committedLibrary.index).toEqual(publishedIndex(library));
});

test("a pack that packs.ts does not import is named", () => {
  const list = 'await import("../../../src/content/packs/first-days.json")';
  expect(unlisted(["first-days", "greetings"], list)).toEqual(["greetings"]);
});

test("Learners have every item from before the map that nobody cut", () => {
  const published = new Set(library.published.flatMap(cardsOf).map(([id]) => id));
  const lost = frozenLibrary
    .map(parseStudioPack)
    .flatMap(cardsOf)
    .map(([id]) => id)
    .filter((id) => !published.has(id) && library.decisions[id]?.decision !== "cut");
  expect(lost).toEqual([]);
});

test("packages/content/lib/packs.ts has every published pack, in the order of the library map", () => {
  const published = new Set(library.published.map(({ id }) => id));
  const inMapOrder = library.manifest.topics.map(({ id }) => id).filter((id) => published.has(id));
  expect(committedLibrary.entries.map(({ id }) => id)).toEqual(inMapOrder);
});

test("exactly the Topics the map gives away are free", () => {
  const free = topics.filter(({ access }) => access === "free").map(({ id }) => id);
  expect(freeTopics).toEqual(free);
});

test("kept lines end with the particle of their voice, high after a softener or a question word that ว่า does not embed", () => {
  const wrong = spoken.filter(({ thai, voice, particle }) => {
    if (particle === undefined) return /(?:ครับ|ค่ะ|คะ)$/u.test(thai);
    if (voice === "male") return particle !== "kráp" || !thai.endsWith("ครับ");
    const embedded = /(?<!ก)ว่า(?!ง).*(?:ไหม|เหรอ)(?:ค่ะ|คะ)$/u.test(thai);
    const high = !embedded && /(?:ไหม|เหรอ|นะ|สิ|ล่ะ)(?:ค่ะ|คะ)$/u.test(thai);
    return !thai.endsWith(particle === "ká" ? "คะ" : "ค่ะ") || (high && particle !== "ká");
  });
  expect(wrong.map(({ thai }) => thai)).toEqual([]);
});

test("kept lines hold no allergy copy", () => {
  expect(spoken.filter(({ thai }) => thai.includes("แพ้"))).toEqual([]);
});

test("no woman says ผม for herself, and she may say it in the word for a haircut", () => {
  const hair = { soundSpelling: "pǒm", tone: "rising", joinsNext: false } as const;
  const go = { soundSpelling: "bpai", tone: "mid", joinsNext: false } as const;
  const cut = { soundSpelling: "dtàt", tone: "low", joinsNext: true } as const;
  expect(saysPronoun({ thai: "ผมไป", syllables: [hair, go] })).toBe(true);
  expect(saysPronoun({ thai: "ตัดผม", syllables: [cut, hair] })).toBe(false);
  expect(spoken.filter((line) => line.voice === "female" && saysPronoun(line))).toEqual([]);
});

test("kept prices still say their amount", () => {
  const wrong = pack.prices.filter(({ amount, lines }) => {
    const readings = [...numberReadings(amount, "full"), ...numberReadings(amount, "short")];
    return !voices.every((voice) =>
      readings.some((reading) => lines[voice]?.thai.includes(reading) === true),
    );
  });
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

function saysPronoun(line: Pick<PhraseLine, "thai" | "syllables">): boolean {
  return saidWords(line).some(({ thai }) => thai === "ผม");
}

function byId(packs: Library["published"]) {
  return new Map(packs.map((one) => [one.id, one]));
}
