import { lineWords, sameWordKey, type WordedLine } from "@streetthai/content";
import type { WordPicture } from "@streetthai/content/word-pictures";
import { linePictures } from "./data/line-pictures.ts";
import { smallWords, whoActs, type SmallWord, type WhoActs } from "./data/who-acts.ts";
import type { LineId } from "./lines.ts";

/** What a word does in a picture. The polite word at the end of the Learner's own line is a nod. */
export type WordAct = SmallWord | "nod";

/** Missing: nobody acts, and this is so for every line that nobody has read for it. */
export function whoActsIn(line: LineId): WhoActs | undefined {
  return whoActs[line];
}

/** The Moving Picture that says the same as the line. Missing: none does, or nobody has read the line for it. */
export function pictureBeside(line: LineId): WordPicture | undefined {
  return pictures.get(line);
}

/** For each word of a line of the Learner what it does, and nothing for a word that only sounds. */
export function actsOfWords(
  line: WordedLine,
  who: WhoActs | undefined,
): readonly (WordAct | undefined)[] {
  const does = who?.does ?? [];
  return lineWords(line).map((word) => {
    if (word.isParticle) return does.length > 0 ? "nod" : undefined;
    const sound = sameWordKey(word);
    return does.find((act) => soundsOf(act).some((one) => one === sound));
  });
}

function soundsOf(act: SmallWord): readonly string[] {
  return smallWords[act];
}

const pictures: ReadonlyMap<LineId, WordPicture> = new Map(
  linePictures.flatMap(([picture, lines]) => lines.map((line) => [line, picture] as const)),
);
