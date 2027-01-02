import { sameWordKey, type LineWord, type WordedLine } from "@streetthai/content";
import type { WordPicture } from "@streetthai/content/word-pictures";
import { smallWords, type SmallWord } from "../lib/data/who-acts.ts";
import type { LineId } from "../index.ts";

export interface LineToAsk {
  readonly id: LineId;
  readonly meaning: string;
  /** Missing while the line is not recorded. */
  readonly words?: readonly LineWord[];
  readonly spoken?: WordedLine;
  /** The Moving Picture of one of its words. */
  readonly picture?: WordPicture | undefined;
}

export type Proposal =
  | { readonly nobody: "health" | "feelings" | "people" | "nothing" }
  | { readonly does: readonly SmallWord[] };

/**
 * The questions of who acts in a line, from the top: the first yes decides. It knows words and not situations, so it
 * only proposes, and somebody reads each line.
 */
export function proposalFor({ meaning, words = [] }: LineToAsk): Proposal {
  const reason = delicate.find(([, about]) => about.test(meaning));
  if (reason !== undefined) return { nobody: reason[0] };
  const does = [...new Set(words.flatMap((word) => actsSounding(word)))];
  if (does.includes("not"))
    return refuses.test(meaning) ? { does: ["not"] } : { nobody: "nothing" };
  return does.length > 0 ? { does } : { nobody: "nothing" };
}

/** A small word that also has to mean in this line what its picture shows. */
function actsSounding(word: LineWord): readonly SmallWord[] {
  const sound = sameWordKey(word);
  return meanings.flatMap(([act, meaning]) => {
    const sounds: readonly string[] = smallWords[act];
    return sounds.some((one) => one === sound) && word.meaning === meaning ? [act] : [];
  });
}

const meanings = [
  ["come", "come"],
  ["too-much", "too much"],
  ["not", "not"],
  ["a-lot", "very much"],
  ["a-lot", "a lot"],
  ["like", "like"],
  ["as-a-gift", "as a gift"],
  ["not-yet", "not yet"],
  ["already", "already"],
] as const satisfies readonly (readonly [SmallWord, string])[];

const delicate = [
  [
    "health",
    /allerg|\bill\b|sick|\bhurts?\b|\bpain|headache|medicine|doctor|hospital|ambulance|police|careful|help me|feel (?:well|better)|can't (?:eat|sleep)|don't eat|vegan|\bfell\b|\bpray|temple|\bdied?\b|\bking\b/i,
  ],
  [
    "feelings",
    /hungry|tired|worn out|sleepy|\bsad\b|happy|glad|bored|nervous|\bi'm (?:good|so full)|how's it going|\b(?:do|did|does) (?:you|he|she|they) (?:like|feel)|didn't like/i,
  ],
  [
    "people",
    /\b(?:he|she|they)\b|married|partner|children|daughter|friend|\bname|birthday|\bold enough|retired|teacher|where are you from|i'm from|\blive\b|alone|on your own|company|i work\b/i,
  ],
] as const;

const refuses = /^(?:no|not|i don't want)\b(?! (?:yet|so|at all|much|long|reason))/i;
