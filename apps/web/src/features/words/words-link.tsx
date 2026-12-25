import type { WordSetSummary } from "@streetthai/content";
import type { ListAccess } from "../../billing/last-access.ts";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { PracticeRow } from "../topics/practice-row.tsx";
import { countSetsAndFree, wordsTitle } from "./set-words.ts";

export interface WordsLinkProps {
  sets: readonly WordSetSummary[];
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  focusReturn: FocusReturn;
}

/** The row of Phrases on a phone that opens the list of Word Sets. */
export function WordsLink({ sets, access, focusReturn }: WordsLinkProps) {
  const opener = useOpener(focusReturn, openerIn("topics", "words"));
  return (
    <PracticeRow
      link={{ to: "/phrases/words" }}
      title={wordsTitle}
      detail={countSetsAndFree(sets, access)}
      picture="words"
      opener={opener}
    />
  );
}
