import type { AnswerList, AnswerToChoose, KindOfAnswer, LineId } from "./lines.ts";
import type { TalkLibrary } from "./world.ts";

/** The answer of this list that says this line, and of a dish also the kind: "Pad thai" or "Pad thai with shrimp". */
export function answerWith(
  library: Pick<TalkLibrary, "answersIn">,
  list: AnswerList,
  line: LineId,
): AnswerToChoose | KindOfAnswer | undefined {
  const answers = library.answersIn(list);
  const known = byLine.get(answers) ?? answersByLine(answers);
  byLine.set(answers, known);
  return known.get(line);
}

type AnswersByLine = ReadonlyMap<LineId, AnswerToChoose | KindOfAnswer>;

function answersByLine(answers: readonly AnswerToChoose[]): AnswersByLine {
  const found = new Map<LineId, AnswerToChoose | KindOfAnswer>();
  for (const one of answers.flatMap((answer) => [answer, ...(answer.kinds ?? [])])) {
    if (one.line !== undefined && !found.has(one.line)) found.set(one.line, one);
  }
  return found;
}

const byLine = new WeakMap<readonly AnswerToChoose[], AnswersByLine>();
