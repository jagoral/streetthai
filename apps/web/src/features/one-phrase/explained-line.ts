import type { TopicPhrase } from "@streetthai/content";
import type { ExplainedLine } from "../phrases/phrase-more-sheet.tsx";
import type { OnePhrase } from "./use-one-phrase.ts";

/** The line that "Hear each word" and the meanings explain: the large one. */
export function explainedLine(
  { meaning, replyVariants }: TopicPhrase,
  { reply, line }: Pick<OnePhrase, "reply" | "line">,
): ExplainedLine {
  const answer = reply === undefined ? undefined : replyVariants[reply];
  return answer === undefined
    ? { line, who: "You say", meaning }
    : { line, who: "They may say", meaning: answer.meaning };
}
