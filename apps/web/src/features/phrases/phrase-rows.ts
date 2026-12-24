import type { PhraseSummary } from "@streetthai/content";

/** What a list knows about a phrase before its card is loaded. */
export type PhraseListItem = Pick<PhraseSummary, "id" | "meaning" | "access">;
