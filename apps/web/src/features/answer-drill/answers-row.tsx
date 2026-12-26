import type { ListAccess } from "../../billing/last-access.ts";
import { openerIn, useOpener, type FocusReturn } from "../../lib/focus-return.ts";
import { PracticeRow } from "../topics/practice-row.tsx";
import { answersDetail, answersPicture, answersTitle, opensLaterThan } from "./answers-words.ts";

export interface AnswersRowProps {
  /** The Learner's access, or `undefined` while the app does not know it. */
  access: ListAccess | undefined;
  /** How many phrases the Learner met. */
  met: number;
  /** The list the row stands in, for the way back to it. */
  list: string;
  focusReturn: FocusReturn;
}

/** The row that opens Listen to answers. */
export function AnswersRow({ access, met, list, focusReturn }: AnswersRowProps) {
  const opener = useOpener(focusReturn, openerIn(list, "answers"));
  return (
    <PracticeRow
      link={{ to: "/answers" }}
      title={answersTitle}
      detail={answersDetail(access, met)}
      picture={answersPicture}
      hasArrow={!opensLaterThan(met)}
      opener={opener}
    />
  );
}
