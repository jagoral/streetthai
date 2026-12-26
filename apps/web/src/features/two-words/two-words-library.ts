import type { ContentCatalog, Syllable, Voice, WordCard } from "@streetthai/content";

/** A recorded word or line in one voice, with the time of each syllable. */
export interface Spoken {
  readonly id: SpokenId;
  readonly meaning: string;
  readonly url: string;
  readonly syllables: readonly SpokenSyllable[];
}

export interface SpokenSyllable {
  readonly spelling: string;
  readonly tone: Syllable["tone"];
  readonly joinsNext: boolean;
  readonly from: number;
  readonly to: number;
}

/** Every word and line of the street in one voice. */
export type SpokenLibrary = Readonly<Record<SpokenId, Spoken>>;

export type Animal = keyof typeof animalWords;

export type Quality = keyof typeof qualityWords;

export type StallLine = keyof typeof stallLines;

export type SpokenId = Animal | Quality | StallLine;

export const animals = ["cat", "elephant", "dog"] as const satisfies readonly Animal[];

/** Finds the words and lines in the library, in both voices. `undefined` while one is missing or has no clip. */
export async function loadSpokenLibraries(
  content: Pick<ContentCatalog, "getPhrase" | "loadWordSet">,
): Promise<Readonly<Record<Voice, SpokenLibrary>> | undefined> {
  const [animalSet, qualitySet, tooSmall, bigger, cute] = await Promise.all([
    content.loadWordSet("animals"),
    content.loadWordSet("size-weight-age-speed"),
    content.getPhrase(stallLines.tooSmall),
    content.getPhrase(stallLines.bigger),
    content.getPhrase(stallLines.cute),
  ]);
  const libraryOf = (voice: Voice): SpokenLibrary | undefined => {
    const say = (id: SpokenId, card: Card | undefined, meaning = card?.meaning) =>
      spokenOf(id, card, voice, meaning);
    const cat = say("cat", word(animalSet, animalWords.cat));
    const elephant = say("elephant", word(animalSet, animalWords.elephant));
    const dog = say("dog", word(animalSet, animalWords.dog));
    const big = say("big", word(qualitySet, qualityWords.big));
    const small = say("small", word(qualitySet, qualityWords.small));
    const long = say("long", word(qualitySet, qualityWords.long));
    const light = say("light", word(qualitySet, qualityWords.light), "light, not heavy");
    const heavy = say("heavy", word(qualitySet, qualityWords.heavy));
    const fast = say("fast", word(qualitySet, qualityWords.fast));
    const slow = say("slow", word(qualitySet, qualityWords.slow));
    const small2 = say("tooSmall", tooSmall);
    const bigger2 = say("bigger", bigger);
    const cute2 = say("cute", cute);
    if (!cat || !elephant || !dog || !big || !small || !long || !light || !heavy) return undefined;
    if (!fast || !slow || !small2 || !bigger2 || !cute2) return undefined;
    const words = { cat, elephant, dog, big, small, long, light, heavy, fast, slow };
    return { ...words, tooSmall: small2, bigger: bigger2, cute: cute2 };
  };
  const [male, female] = [libraryOf("male"), libraryOf("female")];
  return male === undefined || female === undefined ? undefined : { male, female };
}

const animalWords = { cat: "word-cat", elephant: "word-elephant", dog: "word-dog" } as const;

const qualityWords = {
  big: "word-big",
  small: "word-small",
  long: "word-long-length",
  light: "word-light-weight",
  heavy: "word-heavy",
  fast: "word-fast",
  slow: "word-slow",
} as const;

const stallLines = { tooSmall: "too-tight", bigger: "have-a-bigger-one", cute: "so-cute" } as const;

type Card = Pick<WordCard, "meaning" | "lines">;

function word(set: readonly WordCard[] | undefined, id: string): WordCard | undefined {
  return set?.find((card) => card.id === id);
}

function spokenOf(
  id: SpokenId,
  card: Card | undefined,
  voice: Voice,
  meaning: string | undefined,
): Spoken | undefined {
  const line = card?.lines[voice];
  const { url, timing } = line?.clip ?? {};
  if (meaning === undefined || line === undefined || !url || timing === undefined) return undefined;
  const syllables = line.syllables.flatMap(({ soundSpelling, tone, joinsNext }, index) => {
    const [from, to] = [timing.starts[index], timing.ends[index]];
    if (from === undefined || to === undefined) return [];
    return [{ spelling: soundSpelling, tone, joinsNext, from, to }];
  });
  return syllables.length === line.syllables.length && syllables.length > 0
    ? { id, meaning, url, syllables }
    : undefined;
}
