import type { Syllable } from "@streetthai/content";
import { lineWidth } from "@streetthai/ui";

export interface NamedLine {
  readonly name: string;
  readonly syllables: readonly Syllable[];
}

/**
 * The few lines that stand for all of them in a browser test: the longest line, the line with the
 * widest word, and for each two tones that meet the line where they stand closest together.
 */
export function lineExtremes(lines: readonly NamedLine[]): readonly NamedLine[] {
  const longest = widestBy(lines, ({ syllables }) => lineWidth(syllables));
  const widestWord = widestBy(lines, ({ syllables }) =>
    Math.max(...wordsOf(syllables).map(lineWidth)),
  );
  const closest = new Map<string, Meeting>();
  for (const line of lines) {
    for (const [index, syllable] of line.syllables.slice(1).entries()) {
      const before = line.syllables[index];
      if (before === undefined) continue;
      const pair = `${before.tone} ${syllable.tone}`;
      const width = lineWidth([before, syllable]);
      if (width < (closest.get(pair)?.width ?? Number.POSITIVE_INFINITY)) {
        closest.set(pair, { line, width });
      }
    }
  }
  return [
    ...new Set([...longest, ...widestWord, ...[...closest.values()].map(({ line }) => line)]),
  ];
}

export function wordsOf(syllables: readonly Syllable[]): readonly (readonly Syllable[])[] {
  const words: Syllable[][] = [];
  for (const [index, syllable] of syllables.entries()) {
    if (index > 0 && syllables[index - 1]?.joinsNext === true) words.at(-1)?.push(syllable);
    else words.push([syllable]);
  }
  return words;
}

function widestBy(
  lines: readonly NamedLine[],
  widthOf: (line: NamedLine) => number,
): readonly NamedLine[] {
  return lines.toSorted((line, other) => widthOf(other) - widthOf(line)).slice(0, 1);
}

interface Meeting {
  readonly line: NamedLine;
  readonly width: number;
}
