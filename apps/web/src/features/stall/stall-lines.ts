import { stallPhrases } from "@streetthai/content";

/** The name of the talk, on its row and in the title of its page. */
export const stallTitle = "Talk at the drinks stall";

const ownLines = Object.values(stallPhrases);

/** What the row says under the name. */
export const stallDetail = `Say “How much is this?” and ${ownLines.length - 1} more phrases you know. No recording`;

/**
 * Whether the Learner met every line that they say at the stall, in whatever Topic it stands. Before
 * that the talk would ask for a line from memory that they never met.
 */
export function knowsOwnLines(met: ReadonlySet<string>): boolean {
  return ownLines.every((id) => met.has(id));
}
