import type { WordedLine } from "@streetthai/content";
import { pictureOf, type PicturedWord } from "@streetthai/content/word-pictures";
import { linesWithPicture } from "./data/line-pictures.ts";
import type { LineId } from "./lines.ts";

/**
 * The word of a line of the Learner whose Moving Picture may stand beside it. Missing where the line has no such word, or
 * where nobody has read it for its picture.
 */
export function pictureBeside(id: LineId, line: WordedLine): PicturedWord | undefined {
  return linesWithPicture.includes(id) ? pictureOf(line) : undefined;
}
