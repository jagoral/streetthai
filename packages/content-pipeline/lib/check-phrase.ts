import {
  parseStudioPack,
  StudioPackError,
  type Particle,
  type PhraseCard,
  type Syllable,
  type Voice,
} from "@streetthai/content";
import { bannedWords, particleWords, softenerWord } from "./data/thai-rules.ts";
import {
  parseGeneratedPhrase,
  type GeneratedPhrase,
  type GeneratedWord,
  type ReplyVariantDraft,
} from "./parse/generated-phrase.ts";
import type { PhraseBrief } from "./phrase-brief.ts";
import { soundSpellingProblems } from "./sound-spelling.ts";

export type PhraseCheck =
  | {
      readonly ok: true;
      readonly card: PhraseCard;
      readonly replyVariants: readonly ReplyVariantDraft[];
    }
  | { readonly ok: false; readonly problems: readonly string[] };

/**
 * Runs every automated check on one raw generation. A failing generation yields every problem found
 * and no card, so nothing downstream can use or patch it.
 */
export function checkPhrase(brief: PhraseBrief, text: string): PhraseCheck {
  const parsed = parseGeneratedPhrase(text);
  if (!parsed.ok) return parsed;
  const { phrase } = parsed;

  const problems = [
    ...lineProblems("male", "male", phrase.male),
    ...lineProblems("female", "female", phrase.female),
    ...endingProblems("male", phrase.male, "kráp"),
    ...endingProblems("female", phrase.female, femaleParticle(brief, phrase.female)),
    ...phrase.replyVariants.flatMap((reply, index) =>
      lineProblems(`replyVariants.${index}`, reply.voice, reply),
    ),
    ...(thaiScript.test(phrase.tip) ? ["tip: Thai script is not allowed here."] : []),
  ];
  const card = toCard(brief, phrase);
  problems.push(...schemaProblems(card));
  if (problems.length > 0) return { ok: false, problems };
  return { ok: true, card, replyVariants: phrase.replyVariants };
}

interface SpokenLine {
  readonly thai: string;
  readonly particle: Particle | null;
  readonly words: readonly GeneratedWord[];
}

function femaleParticle(brief: PhraseBrief, line: SpokenLine): Particle {
  const beforeParticle = line.words.at(-2)?.thai;
  return brief.sentence === "question" || beforeParticle === softenerWord ? "ká" : "kâ";
}

function endingProblems(where: Voice, line: SpokenLine, expected: Particle): string[] {
  const last = line.words.at(-1);
  const endsRight =
    line.particle === expected &&
    last?.thai === particleWords[expected] &&
    last.syllables.length === 1 &&
    last.syllables[0]?.soundSpelling === expected;
  return endsRight ? [] : [`${where}: the line must end with ${expected}.`];
}

function lineProblems(where: string, voice: Voice, line: SpokenLine): string[] {
  const problems: string[] = [];
  if (!onlyThaiAndSpaces.test(line.thai)) {
    problems.push(`${where}: the Thai holds something other than Thai script and spaces.`);
  }
  if (
    line.words
      .map((word) => word.thai)
      .join("")
      .replace(/\s/gu, "") !== line.thai.replace(/\s/gu, "")
  ) {
    problems.push(`${where}: the words do not add up to the Thai line.`);
  }
  for (const word of line.words) {
    if (bannedWords.includes(word.thai)) problems.push(`${where}: "${word.thai}" is banned.`);
    if (otherVoiceWords(voice).includes(word.thai)) {
      problems.push(`${where}: "${word.thai}" belongs to the other voice.`);
    }
    for (const syllable of word.syllables) {
      problems.push(
        ...soundSpellingProblems(syllable.soundSpelling, syllable.tone).map(
          (problem) => `${where}: ${problem}`,
        ),
      );
    }
    const particle = particleFor(word.thai);
    if (particle !== undefined && word.syllables[0]?.soundSpelling !== particle) {
      problems.push(`${where}: "${word.thai}" is spelled ${particle}.`);
    }
  }
  return problems;
}

function particleFor(thai: string): Particle | undefined {
  if (thai === particleWords.kráp) return "kráp";
  if (thai === particleWords.kâ) return "kâ";
  if (thai === particleWords.ká) return "ká";
  return undefined;
}

function otherVoiceWords(voice: Voice): readonly string[] {
  return voice === "male" ? [particleWords.kâ, particleWords.ká] : [particleWords.kráp];
}

function toCard(brief: PhraseBrief, phrase: GeneratedPhrase): PhraseCard {
  return {
    id: brief.id,
    status: "generated",
    meaning: phrase.meaning,
    tip: phrase.tip,
    lines: {
      male: {
        thai: phrase.male.thai,
        particle: phrase.male.particle,
        syllables: syllablesOf(phrase.male.words),
      },
      female: {
        thai: phrase.female.thai,
        particle: phrase.female.particle,
        syllables: syllablesOf(phrase.female.words),
      },
    },
  };
}

function syllablesOf(words: readonly GeneratedWord[]): Syllable[] {
  return words.flatMap((word) =>
    word.syllables.map((syllable, index) => ({
      ...syllable,
      joinsNext: index < word.syllables.length - 1,
    })),
  );
}

function schemaProblems(card: PhraseCard): readonly string[] {
  try {
    parseStudioPack({
      id: card.id,
      automatedChecksPassed: true,
      spotCheck: null,
      phrases: [card],
      prices: [],
      dishes: [],
    });
    return [];
  } catch (error) {
    if (error instanceof StudioPackError) return error.problems;
    throw error;
  }
}

const thaiScript = /\p{Script=Thai}/u;
const onlyThaiAndSpaces = /^[\p{Script=Thai} ]+$/u;
