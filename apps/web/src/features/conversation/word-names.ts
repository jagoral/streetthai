import type { Syllable } from "@streetthai/content";
import type { ConversationStep, StepWord } from "./conversation-steps.ts";

/** How the words of two lines that follow each other are called, so that a word glides to its next place. */
export interface WordNames {
  /** The words of the large line. */
  readonly line: readonly string[];
  /** The words of the small line above it. */
  readonly before: readonly string[];
}

/**
 * Names the words of every line. A word that the next line says too keeps its name, so it stays large and
 * goes on, and its copy in the small line has another. Every other word takes its name into the small line.
 */
export function nameWords(steps: readonly ConversationStep[]): readonly WordNames[] {
  const named: WordNames[] = [];
  for (const [at, { key, words }] of steps.entries()) {
    const last = steps[at - 1];
    const lastNames = named[at - 1]?.line ?? [];
    const free = last?.words.map(sayingOf) ?? [];
    const line = words.map((word, index) => {
      const from = free.indexOf(sayingOf(word));
      if (word.isGap || from === -1) return `${key}-${index}`;
      free[from] = "";
      return lastNames[from] ?? `${key}-${index}`;
    });
    const before = lastNames.map((name) => (line.includes(name) ? `${name}-small` : name));
    named.push({ line, before });
  }
  return named;
}

function sayingOf({ syllables, isGap }: StepWord): string {
  if (isGap) return "gap";
  return syllables.map(({ soundSpelling, tone }: Syllable) => `${soundSpelling}/${tone}`).join("-");
}
