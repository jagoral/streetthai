import { sentenceStarts, type WordLine } from "@streetthai/content";
import { sentenceRows } from "@streetthai/ui";
import { useMemo } from "react";
import {
  advancesAt,
  areWithin,
  fitWords,
  withSpare,
  type WordsFit,
} from "../daily-talk/fit-words.ts";

/** Sets a large line so that a row starts with its second sentence, if the words allow it. */
export function useFitBySentence(line: WordLine): WordsFit {
  return useMemo(() => fitBySentence(sentenceStarts(line)), [line]);
}

/**
 * `fitWords` for a line that may hold a second sentence. `sentences` are the words that open one. In as many rows as
 * before, one starts there when the words lose no more than a tenth of their size, which nobody sees.
 */
export function fitBySentence(sentences: readonly number[]): WordsFit {
  return (asked) => {
    const options = { ...asked, spare: undefined };
    const even = fitWords(options);
    if (even.rows.length < 2 || sentences.length === 0) return withSpare(asked, even);
    const evenStarts = even.rows.flatMap(([first]) => (first === undefined ? [] : [first]));
    for (let word = even.word; word >= even.word * leastBySentence; word -= 1) {
      const gap = options.wordGap * word;
      const advances = advancesAt(options, word);
      const line = { words: advances.map((width) => width - gap), gap };
      const starts = sentenceRows(line, evenStarts, sentences, options.width);
      const rows = starts?.map((from, row) =>
        options.words.flatMap((_, index) =>
          index >= from && index < (starts[row + 1] ?? options.words.length) ? [index] : [],
        ),
      );
      if (rows !== undefined && areWithin(options, rows, word)) {
        return withSpare(asked, { word, rows, advances });
      }
    }
    return withSpare(asked, even);
  };
}

const leastBySentence = 0.9;
