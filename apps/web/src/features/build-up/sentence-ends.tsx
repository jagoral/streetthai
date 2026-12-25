import { asTitle } from "../../lib/as-title.ts";
import { EndLine } from "../steps/end-line.tsx";

export interface SentenceEndsProps {
  /** The English of the phrase that Next opens, or `undefined` when every phrase of the Topic was opened. */
  following: string | undefined;
  /** Whether there is room for the name of what follows. */
  hasRoom?: boolean;
  className?: string;
}

/** Says on the last step of a Build-up that the sentence is complete, and which phrase follows. */
export function SentenceEnds({ following, hasRoom = true, className = "" }: SentenceEndsProps) {
  const next = following === undefined ? undefined : `“${asTitle(following)}”`;
  return (
    <EndLine next={hasRoom ? next : undefined} className={className}>
      {hasRoom && next === undefined
        ? "The sentence is complete. This Topic is finished."
        : "The sentence is complete."}
    </EndLine>
  );
}
