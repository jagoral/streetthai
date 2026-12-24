import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseStudioPack, voices } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  cardsOf,
  numberReadings,
  packFile,
  readLibrary,
  repoRoot,
  soundSpellingProblems,
  workingCopy,
} from "../index.ts";

const pack = parseStudioPack(
  JSON.parse(await readFile(join(repoRoot, packFile("thin-slice")), "utf8")),
);
const library = await readLibrary(workingCopy(repoRoot));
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

test("each phrase is free or locked as its brief says", () => {
  const briefed = new Map(
    library.manifest.topics
      .flatMap(({ items }) => items)
      .flatMap((item) => (item.kind === "phrase" ? [[item.id, item.access] as const] : [])),
  );
  const wrong = pack.phrases.filter(({ id, access }) => briefed.get(id) !== access);
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

test("the pack holds every item from before the map that nobody cut", () => {
  const kept = new Set(cardsOf(pack).map(([id]) => id));
  const missing = library.manifest.topics
    .filter(({ id }) => id === pack.id)
    .flatMap(({ items }) => items.map(({ id }) => id))
    .filter((id) => !kept.has(id) && library.decisions[id]?.decision !== "cut");
  expect(missing).toEqual([]);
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

test("kept lines hold no allergy copy, and no woman says ผม", () => {
  const wrong = spoken.filter(
    ({ thai, voice }) => thai.includes("แพ้") || (voice === "female" && thai.includes("ผม")),
  );
  expect(wrong).toEqual([]);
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
