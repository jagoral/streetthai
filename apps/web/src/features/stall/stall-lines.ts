import { stallPhrases, type PhraseSummary } from "@streetthai/content";

/** The name of the talk at the drinks stall, on its row and in the title of its page. */
export const stallTitle = "Talk at the drinks stall";

const ownLines = Object.values(stallPhrases);

/** What the row says under the name once the talk is open. */
export const stallDetail = `Say “How much is this?” and ${ownLines.length - 1} more phrases you know.`;

/** What the row says once the Learner has finished a talk. */
export const stallDoneDetail =
  "You have done this talk. Next time you say each phrase from memory first.";

/**
 * The lines that the Learner says at the stall and did not meet yet, by their meanings, in the order of the talk
 * and in whatever Topic they stand. The talk would ask for them from memory, so it waits for them.
 */
export function missingLines(
  met: ReadonlySet<string>,
  phrases: readonly Pick<PhraseSummary, "id" | "meaning">[],
): readonly string[] {
  return ownLines
    .filter((id) => !met.has(id))
    .map((id) => phrases.find((phrase) => phrase.id === id)?.meaning ?? id);
}

/** What the row says while lines are missing, such as: First listen to “How much is this?” and “Thank you” */
export function waitsFor(missing: readonly string[]): string {
  return `First listen to ${inOneLine.format(missing.map((meaning) => `“${meaning.replace(/\.$/u, "").replaceAll("'", "’")}”`))}`;
}

const inOneLine = new Intl.ListFormat("en-GB", { type: "conjunction" });
