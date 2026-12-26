import { lineWords, type ReplyVariant } from "@streetthai/content";
import { isWanted, libraryItems, type LibraryItem } from "./library-item.ts";
import type { Library } from "./library.ts";
import type { LibraryCard } from "./map-lines.ts";
import type { ReplyMeanings } from "./parse/reply-meanings.ts";
import { saidWords } from "./said-words.ts";
import { hashOf, withoutMeanings } from "./text-hash.ts";

/**
 * A hash of what a reply says: its English, and its Thai and Sound Spelling in both voices. Word
 * Meanings are tied to it, so a changed reply has none until somebody writes and checks new ones.
 */
export function replyHash({ meaning, lines }: ReplyVariant): string {
  const said = [lines.male, lines.female].map(({ thai, syllables }) => ({ thai, syllables }));
  return hashOf({ meaning, said });
}

/** The card with the checked Word Meanings of its replies, and without any other. */
export function withReplyMeanings<Card extends LibraryCard>(
  card: Card,
  checked: ReplyMeanings,
): Card {
  if (!("replyVariants" in card)) return card;
  const replyVariants = card.replyVariants.map((reply) => {
    const bare = withoutMeanings(reply);
    const found = checked[replyHash(reply)];
    if (found === undefined) return bare;
    const wordMeanings = [...found.wordMeanings];
    const { male, female } = bare.lines;
    return {
      ...bare,
      lines: { male: { ...male, wordMeanings }, female: { ...female, wordMeanings } },
    };
  });
  return { ...card, replyVariants };
}

/** A reply whose words nobody has explained yet. One of only a polite particle never is one. */
export interface OpenReply {
  readonly hash: string;
  /** A short name for the request, which stays the same while the reply does. */
  readonly code: string;
  /** What the learner says before it, in English. */
  readonly learnerSays: string;
  readonly meaning: string;
  readonly thai: string;
  /** Its words in order, without the polite particle. */
  readonly words: readonly OpenWord[];
}

export interface OpenWord {
  readonly thai: string;
  readonly soundSpelling: string;
  /** What the word means on other cards, the most common meaning first. */
  readonly elsewhere: readonly string[];
}

/**
 * The replies of a Topic that wait for Word Meanings, each once. Held and cut items wait, and
 * a phrase the map replaces gets none, because it leaves the app.
 */
export function repliesWithoutMeanings(library: Library, topicId: string): readonly OpenReply[] {
  const elsewhere = meaningsByWord(library);
  const open = libraryItems(library).flatMap((item): readonly OpenReply[] => {
    const { card, topic } = item;
    if (topic.id !== topicId || card === undefined || !isWanted(item) || leaves(item)) return [];
    if (!("replyVariants" in card)) return [];
    return card.replyVariants.flatMap((reply) => {
      const hash = replyHash(reply);
      const words = wordsOf(reply.lines.male).map(({ thai, soundSpelling }) => ({
        thai,
        soundSpelling,
        elsewhere: elsewhere.get(thai) ?? [],
      }));
      if (words.length === 0 || library.replyMeanings[hash] !== undefined) return [];
      const { thai } = reply.lines.male;
      const code = hash.slice(0, 10);
      return [{ hash, code, learnerSays: card.meaning, meaning: reply.meaning, thai, words }];
    });
  });
  return [...new Map(open.map((reply) => [reply.hash, reply])).values()];
}

/** The stored Word Meanings with `added`, and without those of replies that only a leaving card has, or none. */
export function storedMeanings(library: Library, added: ReplyMeanings): ReplyMeanings {
  const used = new Set(
    libraryItems(library)
      .filter((item) => !leaves(item))
      .flatMap(({ card, published }) =>
        [...repliesOf(card), ...repliesOf(published)].map(replyHash),
      ),
  );
  return Object.fromEntries(
    Object.entries({ ...library.replyMeanings, ...added })
      .filter(([hash]) => used.has(hash))
      .toSorted(([one], [other]) => (one < other ? -1 : 1)),
  );
}

/** Whether the map has another phrase in the place of this one. */
function leaves({ brief }: Pick<LibraryItem, "brief">): boolean {
  return brief.kind === "phrase" && brief.replacedBy !== undefined;
}

function repliesOf(card: LibraryCard | undefined): readonly ReplyVariant[] {
  return card !== undefined && "replyVariants" in card ? card.replyVariants : [];
}

interface ExplainedWord {
  readonly thai: string;
  readonly soundSpelling: string;
  readonly meaning: string | undefined;
}

function wordsOf(line: ReplyVariant["lines"]["male"]): readonly ExplainedWord[] {
  const said = saidWords(line);
  return lineWords(line).flatMap(({ isParticle, syllables, meaning }, index) =>
    isParticle
      ? []
      : [
          {
            thai: said[index]?.thai ?? "",
            soundSpelling: syllables.map(({ soundSpelling }) => soundSpelling).join("-"),
            meaning,
          },
        ],
  );
}

/** Every meaning a Thai word has on the cards of the library, the most common first, worked out once for a library. */
function meaningsByWord(library: Library): MeaningsByWord {
  const known = meaningsOf.get(library) ?? allMeaningsByWord(library);
  meaningsOf.set(library, known);
  return known;
}

type MeaningsByWord = ReadonlyMap<string, readonly string[]>;

const meaningsOf = new WeakMap<Library, MeaningsByWord>();

function allMeaningsByWord(library: Library): MeaningsByWord {
  const counts = new Map<string, Map<string, number>>();
  for (const { card: bare } of libraryItems(library)) {
    if (bare === undefined || !("lines" in bare) || bare.lines.male === undefined) continue;
    const card = withReplyMeanings(bare, library.replyMeanings);
    for (const line of [bare.lines.male, ...repliesOf(card).map(({ lines }) => lines.male)]) {
      for (const { thai, meaning } of wordsOf(line)) {
        if (meaning === undefined) continue;
        const meanings = counts.get(thai) ?? new Map<string, number>();
        counts.set(thai, meanings.set(meaning, (meanings.get(meaning) ?? 0) + 1));
      }
    }
  }
  return new Map(
    [...counts].map(([thai, meanings]) => [
      thai,
      [...meanings].toSorted(([, one], [, other]) => other - one).map(([meaning]) => meaning),
    ]),
  );
}
