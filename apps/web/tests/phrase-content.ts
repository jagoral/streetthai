import {
  type Clip,
  type Particle,
  type TopicPhrase,
  type PhraseLine,
  type Syllable,
  type Voice,
} from "@streetthai/content";
import { tones, type Tone } from "@streetthai/ui";
import clipUrl from "../../../src/content/fixtures/fixture-clip.mp3?url";
import goldenCorpus from "../../../src/content/fixtures/g2p-golden-corpus.json";
import { allPhrases } from "./all-phrases.ts";
import { placeholderCatalog } from "./placeholder-catalog.ts";

export const fixtureClipUrl = clipUrl;

const seededPhrases = await allPhrases(placeholderCatalog);

/** The placeholder fixture Phrase Cards. */
export function seedPhrases(): readonly TopicPhrase[] {
  return seededPhrases;
}

/** A seeded card with the fixture clip on one voice's line. */
export function cardWithClip(voice: Voice, source: Clip["source"] = "preview"): TopicPhrase {
  const [card] = seedPhrases();
  if (card === undefined) throw new Error("the seed has no phrase cards");
  return {
    ...card,
    lines: { ...card.lines, [voice]: { ...card.lines[voice], clip: { url: clipUrl, source } } },
  };
}

/**
 * A worst-case card built only from the G2P golden corpus: its two longest street-survival
 * sentences, long Thai with stacked tone marks, and their long glosses and notes as the meaning
 * and Tip.
 */
export function worstCaseCard(): TopicPhrase {
  const male = corpusEntry("SS-10");
  const female = corpusEntry("SS-13");
  return {
    id: "worst-case",
    status: "placeholder",
    topicId: "placeholder",
    access: "free",
    meaning: `${male.gloss} ${female.gloss}`,
    tip: `${male.notes} ${female.notes}`,
    lines: { male: corpusLine(male, "kráp"), female: corpusLine(female, "ká") },
    replyVariants: [],
  };
}

interface CorpusEntry {
  id: string;
  rawThai: string;
  soundSpelling: string;
  tones: string[];
  gloss: string;
  notes: string;
}

function corpusEntry(id: string): CorpusEntry {
  const entries: CorpusEntry[] = goldenCorpus;
  const entry = entries.find((candidate) => candidate.id === id);
  if (entry === undefined) throw new Error(`golden corpus entry ${id} is missing`);
  return entry;
}

function corpusLine(entry: CorpusEntry, particle: Particle): PhraseLine {
  const parts = entry.soundSpelling
    .split(" ")
    .flatMap((word) =>
      word.split("-").map((part, index, all) => ({ part, joinsNext: index < all.length - 1 })),
    );
  const syllables: Syllable[] = parts.map(({ part, joinsNext }, index) => ({
    soundSpelling: part,
    tone: toTone(entry.tones[index]),
    joinsNext,
  }));
  return { thai: entry.rawThai, particle, syllables };
}

function toTone(value: string | undefined): Tone {
  const tone = tones.find((candidate) => candidate === value);
  if (tone === undefined) throw new Error(`"${value}" is not a tone`);
  return tone;
}
