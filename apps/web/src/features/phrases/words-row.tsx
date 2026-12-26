import { Link, linkOptions } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import type { StageMemory } from "../../stage/stage-memory.ts";
import type { PhraseWords } from "../words/phrase-words.ts";
import { AlsoSayParts, alsoSayClassName, alsoSaySlot, useRowFocus } from "./also-say.tsx";
import { LineRowParts, lineRowClassName } from "./line-row.tsx";

export interface WordsRowProps {
  words: PhraseWords;
  /** The id of the phrase. */
  phrase: string;
  /** Only for the open phrase, as in `AlsoSayRow`. */
  memory: StageMemory | undefined;
}

/**
 * The row on a phone from a phrase to the words that help with it, such as Countries under "I'm from the UK".
 * It has the place and the look of "You can also say". Back from the words puts the focus on it.
 */
export function WordsRow({ words, phrase, memory }: WordsRowProps) {
  return (
    <Link
      ref={useRowFocus(phrase, memory)}
      {...wordsLink(words)}
      data-slot={alsoSaySlot}
      data-practice=""
      draggable={false}
      className={cn("mt-1 scroll-mb-56 text-pretty", lineRowClassName)}
    >
      <LineRowParts
        label={words.label}
        sentence={words.set.title}
        sign={<Chevron direction="forward" className="size-5" />}
      />
    </Link>
  );
}

export interface WordsLineProps extends WordsRowProps {
  memory: StageMemory;
  /** Whether it is lower, so that it keeps clear of the title in a low window. */
  isLow: boolean;
}

/** The same row on a desktop. */
export function WordsLine({ words, phrase, memory, isLow }: WordsLineProps) {
  return (
    <Link
      ref={useRowFocus(phrase, memory)}
      {...wordsLink(words)}
      resetScroll={false}
      data-slot={alsoSaySlot}
      data-stage-keys=""
      className={alsoSayClassName(isLow)}
    >
      <AlsoSayParts label={words.label} sentence={words.set.title} gate="open" />
    </Link>
  );
}

function wordsLink({ label, set }: PhraseWords) {
  return linkOptions({
    to: "/phrases/words/$id",
    params: { id: set.id },
    search: { from: "phrase" },
    "aria-label": `${label} ${set.title}`,
  });
}
