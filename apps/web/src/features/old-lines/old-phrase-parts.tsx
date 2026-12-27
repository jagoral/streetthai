import type { PhraseSummary, Voice } from "@streetthai/content";
import { useMemo, useState } from "react";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { keepFocus } from "../../stage/stage-keys.ts";
import type { NextPhrase } from "../topics/next-phrase.ts";
import type { OldPhrases } from "./use-old-phrases.ts";

/** What the page of the old phrases, and their place on Home, is called. */
export const earlierTitle = "Phrases from earlier days";

/**
 * Hides the Thai of the large line and what each word means, also from a screen reader, and leaves the strokes.
 * Everything keeps its place.
 */
export const hiddenWordsClassName =
  "[&_[data-slot=tone-syllable-text]]:invisible [&_[data-slot=word-meaning]]:invisible [&_[data-slot=stage-words]_.sr-only]:invisible [&_[data-slot=tone-syllables]_.sr-only]:invisible";

/** What the way out of the old phrases is called. Somebody who has done every phrase has no new ones. */
export function nameOfNext(next: Pick<NextPhrase, "isRepeat"> | undefined): string {
  return next?.isRepeat === false ? "New phrases" : "Go on";
}

/** One stroke for each phrase, the same as in its Scene. */
export function useTrail(phrases: readonly PhraseSummary[], voice: Voice) {
  return useMemo(
    () => phrases.map(({ meaning, tones }) => ({ name: meaning, tone: tones[voice] })),
    [phrases, voice],
  );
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
  className?: string;
}

/** What the Learner does with an old phrase, before Play and after it. */
export function WhatToDo({ isHeard, className }: WhatToDoProps) {
  return (
    <p className={cn("text-muted-foreground", className)}>
      <OneOfTwo
        isSecond={isHeard}
        first="Say it aloud in Thai, then press Play."
        second="Listen, then say it again."
      />
    </p>
  );
}

export interface MissedKeyProps {
  /** Whether the phrase was heard. Before that the button is not there, but keeps its place. */
  isHeard: boolean;
  onMiss: (isMissed: boolean) => void;
  className?: string;
}

/** Lets the Learner say that they did not remember the phrase, so that it comes back soon. Quiet, because nobody has to. */
export function MissedKey({ isHeard, onMiss, className }: MissedKeyProps) {
  const [isMissed, setMissed] = useState(false);
  return (
    <button
      type="button"
      data-practice=""
      aria-label="I didn't remember it"
      aria-pressed={isMissed}
      onMouseDown={keepFocus}
      onClick={() => {
        onMiss(!isMissed);
        setMissed(!isMissed);
      }}
      className={cn(
        "min-h-11 touch-control rounded-full px-5 text-center text-ui-md font-medium text-muted-foreground transition-colors duration-120 ease-settle hover:text-foreground active:text-foreground aria-pressed:text-foreground",
        !isHeard && "invisible",
        className,
      )}
    >
      <OneOfTwo
        isSecond={isMissed}
        first="I didn't remember it"
        second="You'll see it again another day"
      />
    </button>
  );
}
