import type { ContentCatalog, Syllable, Voice } from "@streetthai/content";
import type { StreetLight } from "./street-lights.ts";

/** One line of the talk in the lane, in one voice, with the light of each syllable. */
export interface StreetLine {
  readonly id: StreetLineId;
  readonly by: "lek" | "learner";
  readonly meaning: string;
  readonly url: string;
  readonly syllables: readonly StreetSyllable[];
}

export interface StreetSyllable {
  readonly spelling: string;
  readonly tone: Syllable["tone"];
  readonly joinsNext: boolean;
  readonly from: number;
  readonly to: number;
  readonly light: StreetLight;
}

/** The whole talk, for a Learner with one polite word. Lek has the other voice. */
export type StreetTalk = Readonly<Record<StreetLineId, StreetLine>>;

/** The lines as Lek and the Learner say them, one after the other. */
export const streetOrder = ["eaten", "hungry", "what", "order", "here", "thanks"] as const;

export type StreetLineId = keyof typeof sources;

/**
 * Finds the lines of the talk in the library, in both voices. `undefined` while one of them is missing,
 * has no clip, or has no time for each syllable.
 */
export async function loadStreetTalks(
  content: Pick<ContentCatalog, "getPhrase">,
): Promise<Readonly<Record<Voice, StreetTalk>> | undefined> {
  const [male, female] = await Promise.all([talkOf(content, "male"), talkOf(content, "female")]);
  return male === undefined || female === undefined ? undefined : { male, female };
}

/** The syllables of a line, word by word. */
export function streetWords({ syllables }: Pick<StreetLine, "syllables">): readonly StreetWord[] {
  const words: StreetSyllable[][] = [[]];
  for (const syllable of syllables) {
    words.at(-1)?.push(syllable);
    if (!syllable.joinsNext) words.push([]);
  }
  return words.filter((word) => word.length > 0);
}

export type StreetWord = readonly StreetSyllable[];

/** A short line is one row. A long one breaks once, between two words, where both rows are about as long. */
export function streetRows(line: Pick<StreetLine, "syllables">): readonly StreetRow[] {
  const words = streetWords(line);
  const half = line.syllables.length / 2;
  if (half <= 2.5) return [words];
  const breaks = words.slice(1).map((_, index) => {
    const first = words.slice(0, index + 1);
    return { rows: [first, words.slice(index + 1)], off: Math.abs(first.flat().length - half) };
  });
  return breaks.reduce((best, next) => (next.off < best.off ? next : best)).rows;
}

export type StreetRow = readonly StreetWord[];

const sources = {
  eaten: {
    by: "lek",
    phrase: "eaten-yet",
    lights: ["spoon", "plate", "table", "table", "tube"],
  },
  hungry: {
    by: "learner",
    phrase: "not-yet-hungry",
    lights: ["table", "ground", "cat", "stools", "bulb"],
  },
  bill: { by: "learner", phrase: "check-bill", lights: ["table", "plate", "stools"] },
  what: {
    by: "lek",
    phrase: "not-yet-hungry",
    reply: 1,
    lights: ["case", "case", "case", "case", "window"],
  },
  order: {
    by: "learner",
    phrase: "holy-basil-and-egg",
    lights: ["basil", "basil", "pork", "pork", "eggs", "eggs", "flame"],
  },
  delicious: {
    by: "learner",
    phrase: "delicious",
    lights: ["table", "plate", "plate", "stools"],
  },
  here: { by: "lek", phrase: "menu-please", reply: 0, lights: ["plate", "lamp"] },
  thanks: { by: "learner", phrase: "thank-you", lights: ["apron", "apron", "lane"] },
} as const satisfies Readonly<Record<string, LineSource>>;

interface LineSource {
  readonly by: StreetLine["by"];
  readonly phrase: string;
  /** Which recorded reply of the phrase it is. Without it, the phrase itself. */
  readonly reply?: number;
  readonly lights: readonly StreetLight[];
}

const lineIds = [...streetOrder, "bill", "delicious"] as const satisfies readonly StreetLineId[];

async function talkOf(
  content: Pick<ContentCatalog, "getPhrase">,
  voice: Voice,
): Promise<StreetTalk | undefined> {
  const [eaten, hungry, what, order, here, thanks, bill, delicious] = await Promise.all(
    lineIds.map((id) => lineOf(content, id, voice)),
  );
  if (!eaten || !hungry || !what || !order || !here || !thanks || !bill || !delicious)
    return undefined;
  return { eaten, hungry, what, order, here, thanks, bill, delicious };
}

async function lineOf(
  content: Pick<ContentCatalog, "getPhrase">,
  id: StreetLineId,
  learner: Voice,
): Promise<StreetLine | undefined> {
  const { by, phrase, reply, lights }: LineSource = sources[id];
  const card = await content.getPhrase(phrase);
  const said = reply === undefined ? card : card?.replyVariants[reply];
  const lek = learner === "male" ? "female" : "male";
  const line = said?.lines[by === "lek" ? lek : learner];
  const { url, timing } = line?.clip ?? {};
  if (said === undefined || line === undefined || url === undefined || timing === undefined)
    return undefined;
  const syllables = line.syllables.flatMap(({ soundSpelling, tone, joinsNext }, index) => {
    const [from, to, light] = [timing.starts[index], timing.ends[index], lights[index]];
    if (from === undefined || to === undefined || light === undefined) return [];
    return [{ spelling: soundSpelling, tone, joinsNext, from, to, light }];
  });
  if (syllables.length !== lights.length || syllables.length !== line.syllables.length)
    return undefined;
  return { id, by, meaning: said.meaning, url, syllables };
}
