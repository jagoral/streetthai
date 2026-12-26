import { sentenceStarts, type Syllable } from "@streetthai/content";
import { fitLineBySentence } from "@streetthai/ui";
import { useMemo } from "react";
import type { LineFit } from "./stage-words.tsx";

/** Sets a line of `StageWords` so that its second row starts with its second sentence, if the words allow it. */
export function useSentenceFit(line: SaidLine): LineFit {
  const { thai, syllables } = line;
  return useMemo(() => {
    const sentences = sentenceStarts({ thai, syllables });
    return (options) => fitLineBySentence(options, sentences);
  }, [thai, syllables]);
}

interface SaidLine {
  readonly thai: string;
  readonly syllables: readonly Syllable[];
}
