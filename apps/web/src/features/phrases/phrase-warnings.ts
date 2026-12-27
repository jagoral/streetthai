import type { PhraseCard } from "@streetthai/content";
import { openedName } from "./opened-title.tsx";

/**
 * When a phrase may be said, for one that a Learner must not say at any other time. These are the first words
 * of its tip, which a phone shows only under More.
 */
export function warningOf({ id }: Pick<PhraseCard, "id">): string | undefined {
  return warnings.get(id);
}

/** What a screen reader says for a phrase in a list: its meaning, whether it is done, and its warning. */
export function nameInList(
  { id, meaning }: Pick<PhraseCard, "id" | "meaning">,
  isOpened: boolean,
): string {
  const name = openedName(meaning, isOpened);
  const warning = warningOf({ id });
  if (warning === undefined) return name;
  return `${/[.!?]$/.test(name) ? name : `${name}.`} ${warning}.`;
}

const warnings: ReadonlyMap<string, string> = new Map([["help-me", "Only for real danger"]]);
