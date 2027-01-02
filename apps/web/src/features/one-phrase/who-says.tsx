import type { SpokenLine } from "@streetthai/content";
import { whoAnswers } from "./answers.tsx";

export interface WhoSaysProps {
  /** The phrase whose page it is. */
  id: string;
  /** The line that is large. */
  line: SpokenLine;
  isAnswer: boolean;
  className: string;
}

/** Who says the large line, and that it is an AI voice while no person has recorded it. */
export function WhoSays({ id, line: { clip }, isAnswer, className }: WhoSaysProps) {
  return (
    <p className={className}>
      <span>{isAnswer ? whoAnswers(id) : "You say"}</span>
      {clip?.source === "preview" && (
        <>
          {" · "}
          <span>AI voice</span>
        </>
      )}
    </p>
  );
}
