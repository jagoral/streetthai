import { EndLine } from "../steps/end-line.tsx";

export interface SentenceEndsProps {
  /** The name of the Scene that Next opens. */
  sceneTitle: string | undefined;
  /** Whether the list beside it shows what this name is. */
  hasList?: boolean;
  className?: string;
}

/** Says on the last step of a Build-up that the sentence is complete, and which phrases follow. */
export function SentenceEnds({ sceneTitle, hasList = false, className = "" }: SentenceEndsProps) {
  return (
    <EndLine
      next={sceneTitle && `${hasList ? "" : "the phrases of "}“${sceneTitle}”`}
      className={className}
    >
      The sentence is complete.
    </EndLine>
  );
}
