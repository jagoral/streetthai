import { expect, test } from "vitest";
import coreWords from "../../../src/content/fixtures/core-words.json" with { type: "json" };
import talkOnlyLines from "../../../src/content/fixtures/talk-only-lines.json" with { type: "json" };
import { committedLibrary } from "../committed.ts";
import {
  createContentCatalog,
  hasBothVoices,
  libraryFrom,
  lineWords,
  parseStudioPack,
  voices,
} from "../index.ts";
import { talkLineMeanings } from "../talk-lines.ts";
import { pictureOf, picturedWords, wordPictures } from "../word-pictures.ts";
import picturedLines from "./pictured-talk-lines.json" with { type: "json" };

const packs = [
  ...(await Promise.all(
    committedLibrary.entries.map(async ({ load }) => parseStudioPack(await load())),
  )),
  parseStudioPack(coreWords),
  parseStudioPack(talkOnlyLines),
];
const ids = Object.keys(talkLineMeanings);
const { find } = await createContentCatalog("user-testing", libraryFrom(packs)).loadTalkLines(ids);
const talkLines = voices.flatMap((voice) =>
  ids.flatMap((id) => {
    const found = find(id, voice);
    return found === undefined ? [] : [{ id, meaning: found.meaning, line: found.spoken }];
  }),
);

test("these lines of the talks have a picture, and a person has read that each one fits", () => {
  const found = talkLines.flatMap(({ id, meaning, line }) => {
    const picture = pictureOf(line)?.picture;
    return picture === undefined ? [] : [[id, `${meaning} ${picture}`] as const];
  });
  expect(Object.fromEntries(found)).toEqual(picturedLines);
});

test("both voices of a line have the same picture", () => {
  const pictures = new Map<string, Set<string | undefined>>();
  for (const { id, line } of talkLines) {
    const seen = pictures.get(id) ?? new Set();
    pictures.set(id, seen.add(pictureOf(line)?.picture));
  }
  expect([...pictures].filter(([, seen]) => seen.size > 1).map(([id]) => id)).toEqual([]);
});

test("a picture covers whole words of its line, and no two cover the same one", () => {
  const wrong = talkLines.filter(({ line }) => {
    const starts = [...lineWords(line).map(({ from }) => from), line.syllables.length];
    const words = picturedWords(line);
    return words.some(
      ({ from, to }, index) =>
        !starts.includes(from) ||
        !starts.includes(to) ||
        from >= to ||
        from < (words[index - 1]?.to ?? 0),
    );
  });
  expect(wrong.map(({ id }) => id)).toEqual([]);
});

test("only these words sound like a pictured one and have no picture: another meaning, or a saying", () => {
  const others = new Set<string>();
  for (const { line } of talkLines) {
    const covered = picturedWords(line);
    for (const word of lineWords(line)) {
      if (covered.some(({ from, to }) => from <= word.from && word.from < to)) continue;
      const sound = word.syllables
        .map(({ soundSpelling, tone }) => `${soundSpelling}/${tone}`)
        .join("-");
      if (sounds.has(sound)) others.add(`${sound}: ${word.meaning}`);
    }
  }
  expect([...others].toSorted()).toEqual([
    "bpai/mid: go",
    "bpai/mid: too much",
    "bâan/falling: home",
    "maa/mid: before now",
    "mài/low: again",
    "mài/low: new",
    "mʉ̌an/rising-gan/mid: also",
    "sà/low-wàt/low-dii/mid: hello",
    "tùuk/low: correct",
  ]);
});

test.each(["Not spicy, please.", "The rain has stopped."])(
  "“%s” does not stand with a picture that says the opposite",
  (meaning) => {
    const line = talkLines.find((one) => one.meaning === meaning)?.line;
    if (line === undefined) throw new Error(`no line says ${meaning}`);
    expect(pictureOf(line)).toBeUndefined();
    expect(picturedWords(line).map(({ isDenied }) => isDenied)).toEqual([true]);
  },
);

test("a picture with the id of a word sounds like the card of that word", () => {
  const cards = packs.flatMap(({ words }) => words).filter(hasBothVoices);
  const wrong = cards.flatMap(({ id, lines }) => {
    const rows = wordPictures.filter(([picture]) => picture === id);
    const said = lines.male.syllables
      .map(({ soundSpelling, tone }) => `${soundSpelling}/${tone}`)
      .join(" ");
    return rows.length === 0 || rows.some(([, sound]) => sound.replaceAll("-", " ") === said)
      ? []
      : [`${id}: ${said}`];
  });
  expect(wrong).toEqual([]);
});

const sounds: ReadonlySet<string> = new Set(wordPictures.map(([, sound]) => sound));
