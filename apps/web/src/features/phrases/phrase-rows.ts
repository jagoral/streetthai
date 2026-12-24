import type { PhraseSummary } from "@streetthai/content";

/** What the desktop list knows about a phrase. */
export type PhraseListItem = Pick<PhraseSummary, "id" | "meaning" | "access">;

/** The desktop list: free phrases stand first for everybody, so nothing moves when a Pass turns on. */
export function phraseListItems(phrases: readonly PhraseListItem[]): readonly PhraseListItem[] {
  const items = phrases.map(({ id, meaning, access }) => ({ id, meaning, access }));
  return [
    ...items.filter(({ access }) => access === "free"),
    ...items.filter(({ access }) => access !== "free"),
  ];
}
