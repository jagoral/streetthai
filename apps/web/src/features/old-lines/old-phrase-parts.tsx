import type { PhraseSummary, Voice } from "@streetthai/content";
import { useMemo, useState } from "react";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import { oldLinesBefore } from "./offer.ts";
import type { OldPhrases } from "./use-old-phrases.ts";

/**
 * Hides the Thai of the large line and what each word means, also from a screen reader, and leaves the strokes.
 * Everything keeps its place.
 */
export const hiddenWordsClassName =
  "[&_[data-slot=tone-syllable-text]]:invisible [&_[data-slot=word-meaning]]:invisible [&_[data-slot=stage-words]_.sr-only]:invisible [&_[data-slot=tone-syllables]_.sr-only]:invisible";

/** One stroke for each phrase, the same as in its Scene. */
export function useTrail(phrases: readonly PhraseSummary[], voice: Voice) {
  return useMemo(
    () => phrases.map(({ meaning, tones }) => ({ name: meaning, tone: tones[voice] })),
    [phrases, voice],
  );
}

/** Whether there are more phrases than come before the new ones, so that their strokes have to be shorter. */
export function isLongTrail(phrases: readonly PhraseSummary[]): boolean {
  return phrases.length > oldLinesBefore;
}

/** What a screen reader hears when another phrase opens. */
export function placeText({ phrases, at }: Pick<OldPhrases, "phrases" | "at">): string | undefined {
  const phrase = at === undefined ? undefined : phrases[at];
  if (at === undefined || phrase === undefined) return undefined;
  return `Phrase ${at + 1} of ${phrases.length}: ${asTitle(phrase.meaning)}`;
}

export interface OneOfTwoProps {
  isSecond: boolean;
  first: string;
  second: string;
  className?: string;
}

/** One of two texts in a place that is large enough for both, so that nothing around it moves. */
export function OneOfTwo({ isSecond, first, second, className }: OneOfTwoProps) {
  return (
    <span className={cn("grid *:col-start-1 *:row-start-1", className)}>
      <span className={isSecond ? "invisible" : undefined}>{first}</span>
      <span className={isSecond ? undefined : "invisible"}>{second}</span>
    </span>
  );
}

export interface WhatToDoProps {
  isHeard: boolean;
  /** What to know about the phrase, once its words are there. */
  note?: string | undefined;
  className?: string;
}

/** What the Learner does with an old phrase, before Play and after it. */
export function WhatToDo({ isHeard, note, className }: WhatToDoProps) {
  return (
    <p className={cn("text-muted-foreground", className)}>
      <OneOfTwo
        isSecond={isHeard}
        first="Say it aloud in Thai, then press Play."
        second={note ?? "Listen, then say it again."}
      />
    </p>
  );
}

export interface MissedKeyProps {
  /** Whether the phrase was heard. Before that the button is not there, but keeps its place. */
  isHeard: boolean;
  /** Whether a forgotten phrase comes back on the next day already. */
  comesTomorrow: boolean;
  onMiss: (isMissed: boolean) => void;
  className?: string;
}

/** Lets the Learner say that they did not remember the phrase, so that it comes back soon. Quiet, because nobody has to. */
export function MissedKey({ isHeard, comesTomorrow, onMiss, className }: MissedKeyProps) {
  const [isMissed, setMissed] = useState(false);
  const when = comesTomorrow ? "tomorrow" : "in a few days";
  const first = `I forgot it. Show it again ${when}`;
  return (
    <button
      type="button"
      data-practice=""
      aria-label={first}
      aria-pressed={isMissed}
      onMouseDown={keepFocus}
      onClick={() => {
        onMiss(!isMissed);
        setMissed(!isMissed);
      }}
      className={cn(
        "min-h-11 touch-control rounded-full px-5 text-center text-ui-md font-medium bg-card text-card-foreground transition-colors duration-120 ease-settle hover:bg-muted active:bg-tab-pill",
        !isHeard && "invisible",
        className,
      )}
    >
      <OneOfTwo isSecond={isMissed} first={first} second={`You'll see it again ${when}`} />
    </button>
  );
}
