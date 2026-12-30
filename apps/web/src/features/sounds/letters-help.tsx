import type { Syllable } from "@streetthai/content";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { SoundsLink, soundsTitle } from "./sounds-link.tsx";
import { vowelHelp } from "./vowel-help.ts";

export interface LettersHelpProps {
  /** Names the link, so that it takes the focus back when the intro closes. */
  name: string;
  /** The line on the screen. */
  syllables: readonly Syllable[];
  /** Hears a tap that opens the intro here. */
  onOpen?: () => void;
  className?: string;
}

/**
 * The way to "How to read the sounds" where a line has a vowel letter that English does not have. It shows the letters
 * of this line, and the intro then leads straight to them. A very short phone has no room for it.
 */
export function LettersHelp({ name, syllables, onOpen, className }: LettersHelpProps) {
  const text = syllables.map(({ soundSpelling }) => soundSpelling.normalize("NFD")).join("");
  const letters = Object.keys(vowelHelp).filter((letter) => text.includes(letter));
  if (letters.length === 0) return null;
  return (
    <SoundsLink
      name={name}
      offersLetters
      onOpen={onOpen}
      className={cn(
        "group/way flex min-h-11 w-fit items-center gap-1.5 text-ui-sm font-medium touch-control short:hidden",
        className,
      )}
    >
      <span className="flex items-baseline gap-1.5">
        <span className="font-sound text-ui-lead font-semibold">{letters.join(" ")}</span>
        <span className="underline-offset-4 group-hover/way:underline">{soundsTitle}</span>
      </span>
      <Chevron direction="forward" className="size-4" />
    </SoundsLink>
  );
}
