import { createContentCatalog, type SpokenLine } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import type { RowCard } from "../src/features/phrases/phrase-row.tsx";
import {
  UnpackableSpellingError,
  packCard,
  unpackCard,
} from "../src/features/topics/packed-cards.ts";
import { loadRowCards, phraseIds } from "../src/features/topics/topic-cards.ts";

const content = createContentCatalog("internal", committedLibrary);

test("every card of every Topic comes out of the page as it went in", async () => {
  const cards = await loadRowCards(content, content.topics.flatMap(phraseIds));
  expect(cards.length).toBeGreaterThan(0);
  expect(cards.map(packCard).map(unpackCard)).toEqual(cards);
});

test("a line without a clip, or with a clip that nobody timed, stays that way", () => {
  const syllables = [
    { soundSpelling: "kâw", tone: "falling", joinsNext: true },
    { soundSpelling: "tôot", tone: "falling", joinsNext: false },
  ] as const;
  const silent: SpokenLine = { syllables };
  const untimed: SpokenLine = { syllables, clip: { url: "/sorry.mp3", source: "preview" } };
  const card: RowCard = {
    id: "sorry",
    meaning: "Sorry.",
    lines: { male: silent, female: untimed },
  };
  expect(unpackCard(packCard(card))).toEqual(card);
});

test("a syllable that would come out as two stops the build", () => {
  const syllables = [{ soundSpelling: "kâw-tôot", tone: "falling", joinsNext: false }] as const;
  const card: RowCard = {
    id: "sorry",
    meaning: "Sorry.",
    lines: { male: { syllables }, female: { syllables } },
  };
  expect(() => packCard(card)).toThrow(UnpackableSpellingError);
});
