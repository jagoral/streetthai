import { linesToRecord, talkLineMeanings, talkLinesOf } from "@streetthai/content/talk-lines";
import { expect, test } from "vitest";
import { libraryItems, manifestOfMap } from "../index.ts";
import {
  buildUps,
  coreLines,
  coreUses,
  introWords,
  newCoreWords,
  talkOnlyLines,
  wordSets,
} from "../library-map.ts";
import { committed } from "./committed-library.ts";

const items = manifestOfMap(committed.manifest).topics.flatMap((topic) => topic.items);
const idsOf = (wanted: string) =>
  new Set(items.flatMap(({ kind, id }) => (kind === wanted ? [id] : [])));
const phraseIds = idsOf("phrase");
const wordIds = idsOf("word");
const lineIds = new Set<string>(coreLines.map(({ id }) => id));
const newWordIds = new Set<string>(newCoreWords.map(({ id }) => id));
const answers = new Map(
  libraryItems(committed).flatMap(({ id, card }) =>
    card !== undefined && "replyVariants" in card
      ? [[id, card.replyVariants.map(({ meaning }) => meaning)] as const]
      : [],
  ),
);
const uses = Object.entries(coreUses);

test("the 162 core words of the owner each have two or three different uses", () => {
  expect(uses).toHaveLength(162);
  const wrong = uses.filter(
    ([, own]) =>
      own.length < 2 ||
      own.length > 3 ||
      new Set(own.map((use) => JSON.stringify(use))).size !== own.length,
  );
  expect(wrong.map(([id]) => id)).toEqual([]);
});

test("each core word is a word of the library, and only two small words have no card of their own", () => {
  const withoutCard = Object.keys(coreUses).filter((id) => !wordIds.has(id));
  expect(withoutCard.toSorted()).toEqual(["too-much", "yes-or-no"]);
  expect(newCoreWords.filter(({ id }) => coreUses[id] === undefined)).toEqual([]);
});

test("each use is in the library", () => {
  const lost = uses.flatMap(([id, own]) =>
    own
      .filter((use) => {
        if ("line" in use) return !lineIds.has(use.line);
        if ("phrase" in use) return !phraseIds.has(use.phrase);
        if ("word" in use) return !wordIds.has(use.word);
        return !(answers.get(use.to) ?? []).includes(use.answer);
      })
      .map((use) => [id, use]),
  );
  expect(lost).toEqual([]);
});

test("a line that the talks name is published, on the list to record, or a core word, and means the same here", () => {
  const meanings = new Map(
    libraryItems(committed).flatMap(({ id, card }) =>
      card !== undefined && "meaning" in card ? [[id, card.meaning] as const] : [],
    ),
  );
  const named: Readonly<Record<string, string>> = { ...linesToRecord, ...talkLineMeanings };
  const waiting = talkLinesOf(committed.published).notPublished.filter(
    (id) => meanings.has(id) || !(id in linesToRecord),
  );
  const ownIds = new Set([...lineIds, ...newWordIds, ...talkOnlyLines.map(({ id }) => id)]);
  expect(waiting.filter((id) => !ownIds.has(id))).toEqual([]);
  expect(waiting.filter((id) => meanings.get(id) !== named[id])).toEqual([]);
});

test("each line of the core words stands under one of them, and no other line or word says the same", () => {
  const used = new Set(
    uses.flatMap(([, own]) => own.flatMap((use) => ("line" in use ? use.line : []))),
  );
  expect(coreLines.filter(({ id }) => !used.has(id)).map(({ id }) => id)).toEqual([]);
  const said = libraryItems(committed).flatMap(({ id, card }) =>
    card !== undefined && "meaning" in card && !lineIds.has(id) ? [card.meaning.toLowerCase()] : [],
  );
  const meanings = coreLines.map(({ meaning }) => meaning.toLowerCase());
  const all = [...said, ...meanings];
  expect(meanings.filter((meaning) => all.indexOf(meaning) !== all.lastIndexOf(meaning))).toEqual(
    [],
  );
});

test("a new core word has the English of no other word", () => {
  const others = [
    ...wordSets.flatMap(({ words }) => words),
    ...introWords,
    ...buildUps.flatMap(({ steps }) => steps.flatMap((step) => ("id" in step ? [step] : []))),
  ].map(({ meaning }) => meaning);
  expect(newCoreWords.filter(({ meaning }) => others.includes(meaning))).toEqual([]);
});
