import type { DishSentence } from "@streetthai/content";
import { useState } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { helpWith, type NewVowel } from "../sounds/vowel-help.ts";

export interface NewLettersProps {
  readonly sentence: DishSentence;
}

/** For a sentence with vowel letters that English does not have: a press says how to read them, in the words of the sound intro. */
export function NewLetters({ sentence }: NewLettersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const spelling = sentence.syllables.map(({ soundSpelling }) => soundSpelling).join(" ");
  const letters = newVowels.filter((letter) => spelling.includes(letter));
  if (letters.length === 0) return null;
  return (
    <div data-slot="new-letters" className="flex flex-col items-center text-center text-ui-md">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((last) => !last)}
        className="flex min-h-11 items-center gap-1.5 rounded-full px-3 text-muted-foreground hover:text-foreground"
      >
        New letters
        <span className="font-sound text-ui-lead-lg font-semibold [word-spacing:0.2em]">
          {letters.join(" ")}
        </span>
        <Chevron direction="down" className={cn("size-4", isOpen && "rotate-180")} />
      </button>
      {isOpen &&
        letters.map((letter) => (
          <p key={letter} className="added-word max-w-[24rem] pb-2 text-pretty">
            <span className="font-sound font-semibold">{letter}</span>: {helpWith(letter)}
          </p>
        ))}
    </div>
  );
}

const newVowels = ["ʉ", "ɛ", "ɔ", "ə"] as const satisfies readonly NewVowel[];
