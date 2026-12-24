import type { TopicPhrase } from "@streetthai/content";

/** What the desktop list knows about a phrase, small enough to travel with every phrase page. */
export type PhraseListItem = Pick<TopicPhrase, "id" | "meaning" | "access">;

/** The desktop list: free phrases stand first for everybody, so nothing moves when a Pass turns on. */
export function phraseListItems(phrases: readonly TopicPhrase[]): readonly PhraseListItem[] {
  const items = phrases.map(({ id, meaning, access }) => ({ id, meaning, access }));
  return [
    ...items.filter(({ access }) => access === "free"),
    ...items.filter(({ access }) => access !== "free"),
  ];
}
