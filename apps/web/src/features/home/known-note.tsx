import { conversationPhrases } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import type { NextPhrase } from "../topics/next-phrase.ts";

export interface KnownNoteProps {
  next: NextPhrase | undefined;
  done: ReadonlySet<string>;
  /** Whether the Learner has said all their lines to Bee, with or without the talk after them. */
  hasSaidLines: boolean;
}

/**
 * Says after the lines of the first conversation why Home begins with lines that the Learner has just said. It stands until
 * the first phrase is done, and goes with that phrase, so that nothing moves while its sound plays. A phone held
 * sideways has no room for it over the button.
 */
export function KnownNote({ next, done, hasSaidLines }: KnownNoteProps) {
  const [shownFor, setShownFor] = useState<string | undefined>(undefined);
  const id = next?.phrase.id;
  const isDue =
    useHydrated() && hasSaidLines && done.size === 0 && id !== undefined && isInTalk(id);
  if (isDue && shownFor !== id) setShownFor(id);
  if (id === undefined || shownFor !== id) return undefined;
  return (
    <p className="shrink-0 pt-2 text-ui-sm text-pretty text-muted-foreground sideways:hidden lg:text-ui-md">
      You have already said the first lines to Bee. Here you learn them one by one. Under Phrases
      you can look up any phrase or word.
    </p>
  );
}

function isInTalk(id: string): boolean {
  return Object.values(conversationPhrases).some((phrase) => phrase === id);
}
