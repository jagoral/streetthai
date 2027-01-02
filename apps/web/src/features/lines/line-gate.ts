import {
  phraseGate,
  type PaidAccess,
  type PhraseGate,
  type PhraseSummary,
} from "@streetthai/content";
import type { LearnerLines } from "./learner-lines.ts";

/**
 * Whether a line plays and shows in the parts that hold the own lines of the Learner: "Your lines", and that part of a
 * place and of the search. One that a talk has taught does, with and without the Thailand Pass.
 */
export function rowGate(
  phrase: Pick<PhraseSummary, "id" | "access">,
  access: PaidAccess | undefined,
  lines: Pick<LearnerLines, "byTalk"> | undefined,
): PhraseGate {
  return phraseGate(phrase, access, lines?.byTalk.has(phrase.id));
}

/** Whether the page of a phrase opens, with its tip, its replies and its Build-up, and whether other lists play it. */
export function pageGate(
  phrase: Pick<PhraseSummary, "id" | "access">,
  access: PaidAccess | undefined,
  lines: Pick<LearnerLines, "byTalk"> | undefined,
): PhraseGate {
  return phraseGate(phrase, access, taughtOpensPages && lines?.byTalk.has(phrase.id));
}

// SHORTCUT: a taught line that needs the Pass has no open page (ADR-0012); `true` once the Pass includes it.
const taughtOpensPages: boolean = false;
