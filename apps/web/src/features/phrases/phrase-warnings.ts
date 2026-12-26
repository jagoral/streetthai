import type { PhraseCard } from "@streetthai/content";

/**
 * When a phrase may be said, for one that a Learner must not say at any other time. These are the first words
 * of its tip, which a phone shows only under More.
 */
export function warningOf({ id }: Pick<PhraseCard, "id">): string | undefined {
  return warnings.get(id);
}

const warnings: ReadonlyMap<string, string> = new Map([["help-me", "Only for real danger"]]);
