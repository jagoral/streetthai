import type { SpokenLine } from "@streetthai/content";
import { useEffect, useState } from "react";
import { helpWith, vowelHelp, type NewVowel } from "../sounds/vowel-help.ts";
import type { LettersTold } from "./letters-told.ts";

export interface LetterNoteProps {
  /** The line that stands there with its words. Another line needs another `key`. */
  line: Pick<SpokenLine, "syllables">;
  told: LettersTold;
}

/**
 * How to say the first vowel letter of a line that English does not have and that this phone has not explained yet. It
 * goes with the screen and holds nobody up.
 */
export function LetterNote({ line, told }: LetterNoteProps) {
  const [letter] = useState(() => newLetterIn(line, told.read()));

  useEffect(() => {
    if (letter !== undefined) told.tell(letter);
  }, [letter, told]);

  if (letter === undefined) return null;
  return (
    <LetterHint letter={letter}>
      <span className="sr-only">{`The letter ${letter}: `}</span>
      {helpWith(letter)}
    </LetterHint>
  );
}

export interface LetterHintProps {
  letter: string;
  children: React.ReactNode;
}

/** One letter on a small card, and how it sounds beside it. */
export function LetterHint({ letter, children }: LetterHintProps) {
  return (
    <div data-slot="letter-note" className="flex items-center gap-3 pt-1">
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card font-sound text-[min(1.25rem,26px)] font-semibold text-card-foreground"
      >
        {letter}
      </span>
      <p className="max-w-80 min-w-0 text-ui-note text-balance">{children}</p>
    </div>
  );
}

function newLetterIn(
  { syllables }: LetterNoteProps["line"],
  told: ReadonlySet<string>,
): NewVowel | undefined {
  const spelling = syllables.map(({ soundSpelling }) => soundSpelling.normalize("NFD")).join("");
  return [...spelling].filter(isNewVowel).find((letter) => !told.has(letter));
}

function isNewVowel(letter: string): letter is NewVowel {
  return letter in vowelHelp;
}
