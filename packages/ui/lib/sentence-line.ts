import { sentenceRows } from "./sentence-rows.ts";
import {
  fitLine,
  lineWidth,
  lineWordGap,
  spokenWords,
  type FitLineOptions,
  type FittedLine,
} from "./word-line.ts";

/**
 * `fitLine` for a line that may hold a second sentence. `sentences` are the words that open one, by their place
 * in the line. The second row starts there when the words lose no more than a tenth of their size, which nobody
 * sees. It stands apart from `fitLine`, so that a page without such lines does not load it.
 */
export function fitLineBySentence(
  options: FitLineOptions,
  sentences: readonly number[],
): FittedLine {
  const even = fitLine(options);
  const [, second] = even.rows;
  if (second === undefined) return even;
  const { word } = second.size;
  const least = Math.ceil(word * leastBySentence);
  const firstRow = sentenceCut(options, second.from, sentences, least);
  if (firstRow === undefined) return even;
  const line = fitLine({ ...options, firstRow, largestInTwoRows: word });
  return (line.rows[1]?.size.word ?? 0) >= least ? line : even;
}

const leastBySentence = 0.9;

/** How many syllables the first row holds when the second one starts with a sentence. */
function sentenceCut(
  { syllables, width, meanings }: FitLineOptions,
  cut: number,
  sentences: readonly number[],
  word: number,
): number | undefined {
  const said = spokenWords(syllables);
  const gap = lineWordGap * word;
  const words = said.map((one, index) =>
    Math.max(
      lineWidth(one) * word,
      (meanings?.widths[index] ?? 0) + Math.max(0, (meanings?.gap ?? 0) - gap),
    ),
  );
  const wordsBefore = (at: number) => spokenWords(syllables.slice(0, at)).length;
  const starts = sentenceRows({ words, gap }, [0, wordsBefore(cut)], sentences, width);
  return starts && said.slice(0, starts[1]).flat().length;
}
