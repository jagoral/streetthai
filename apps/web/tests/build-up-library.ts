import {
  createContentCatalog,
  libraryFrom,
  parseStudioPack,
  type PhraseCard,
  type TopicPhrase,
} from "@streetthai/content";
import fixture from "../../../src/content/fixtures/build-ups.json";
import { allPhrases } from "./all-phrases.ts";

/**
 * The Topics of the eight Build-ups with their Scenes, Word Meanings and steps, and the words of the intro,
 * as the library had them on 24 December 2026. Every line has the fixture clip, timed evenly. It never
 * changes, so a test can name a word while the library is still being read and approved.
 */
export const buildUpPacks = fixture.map(parseStudioPack);

export const buildUpCatalog = createContentCatalog("internal", libraryFrom(buildUpPacks));

const cards = await allPhrases(buildUpCatalog);

/** A phrase whose words have meanings. */
export function meantCard(id: string): TopicPhrase {
  const card = cards.find((one) => one.id === id);
  if (card === undefined) throw new Error(`the fixture has no ${id}`);
  return card;
}

/** The library in which the first reply to "Can I pay by scanning a QR code?" has Word Meanings, and no other. */
export const meantReplyCatalog = createContentCatalog(
  "internal",
  libraryFrom(
    buildUpPacks.map((pack) => ({
      ...pack,
      phrases: pack.phrases.map((card) =>
        card.id === "pay-by-scan" ? withMeantReply(card) : card,
      ),
    })),
  ),
);

/** The same phrase with a clip that nobody has timed. */
export function withoutTimes<Card extends PhraseCard>(card: Card): Card {
  const { male, female } = card.lines;
  return { ...card, lines: { male: untimed(male), female: untimed(female) } };
}

function withMeantReply<Card extends PhraseCard>(card: Card): Card {
  const [first, ...others] = card.replyVariants;
  if (first === undefined) throw new Error(`${card.id} has no reply`);
  const wordMeanings = ["scan", "here", "can", "go ahead"];
  const { male, female } = first.lines;
  const lines = { male: { ...male, wordMeanings }, female: { ...female, wordMeanings } };
  return { ...card, replyVariants: [{ ...first, lines }, ...others] };
}

function untimed(line: PhraseCard["lines"]["male"]): PhraseCard["lines"]["male"] {
  if (line.clip === undefined) return line;
  const { timing: _timing, ...clip } = line.clip;
  return { ...line, clip };
}
