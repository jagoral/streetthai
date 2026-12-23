import type { Syllable } from "@streetthai/content";

type Tone = Syllable["tone"];

/**
 * Checks one syllable against the chapter 06 Sound Spelling inventory: its onset, vowel and final,
 * at most one tone mark on the first vowel letter, and a mark that agrees with `tone`.
 */
export function soundSpellingProblems(spelling: string, tone: Tone): readonly string[] {
  if (spelling !== spelling.normalize("NFC")) return [`"${spelling}" is not Unicode NFC.`];
  const decomposed = spelling.normalize("NFD");
  const match = syllablePattern.exec(decomposed);
  if (match === null) return [`"${spelling}" is not a Sound Spelling syllable.`];

  const problems: string[] = [];
  const markedTone = toneByMark.get(match.groups?.["mark"] ?? "");
  if (markedTone !== tone) {
    problems.push(`"${spelling}" is marked ${markedTone ?? "with an unknown mark"}, not ${tone}.`);
  }
  if (
    stoppedPattern.test(decomposed.replace(/\p{M}/gu, "")) &&
    (tone === "mid" || tone === "rising")
  ) {
    problems.push(`"${spelling}" ends in a stop, so it cannot be ${tone}.`);
  }
  return problems;
}

const toneByMark: ReadonlyMap<string, Tone> = new Map([
  ["", "mid"],
  ["\u0300", "low"],
  ["\u0302", "falling"],
  ["\u0301", "high"],
  ["\u030c", "rising"],
]);

const onset =
  "(?:bp[rl]?|dtr?|g[rlw]?|p[rl]?|tr?|k[rlw]?|br?|bl|d|ng|j|ch|s|f[rl]?|h|m|n|y|r|l|w)?";
const mark = "(?<mark>\\p{M}?)";
const long = ["a", "i", "ʉ", "u", "e", "ɛ", "o", "ɔ", "ə"].map((v) => `${v}${mark}${v}?`);
const rhymes = [
  ...long.map((v) => `${v}(?:p|t|k|m|n|ng)?`),
  ...["i", "ʉ", "u"].map((v) => `${v}${mark}a(?:p|t|k|m|n|ng)?`),
  ...["a", "ɔ"].map((v) => `${v}${mark}${v}?i`),
  `a${mark}a?o`,
  `ə${mark}əi`,
  `o${mark}oi`,
  `u${mark}a?i`,
  `ʉ${mark}ai`,
  `i${mark}(?:u|ao)`,
  ...["e", "ɛ"].map((v) => `${v}${mark}${v}?o`),
];
const syllablePattern = new RegExp(`^${onset}(?:${rhymes.join("|")})$`, "u");
const stoppedPattern = /(?:[ptk]|(?:^|[^aiʉueɛoɔə])[aiʉueɛoɔə])$/u;
