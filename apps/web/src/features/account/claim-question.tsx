import { useEffect, useRef, useState } from "react";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { ClaimDialog, type ClaimDialogProps } from "./claim-dialog.tsx";

export interface ClaimQuestionProps extends Pick<ClaimDialogProps, "meaningOf"> {
  /** Looks once for progress to ask about. */
  readonly look: () => Promise<UnclaimedQuestion | undefined>;
  /** Loads the app anew, so that every screen shows what was added. */
  readonly loadAnew: () => void;
}

/**
 * Asks "Are these phrases yours?" when there is something to ask about. When this device cannot look, it asks nothing,
 * and the next start looks again.
 */
export function ClaimQuestion({ look, loadAnew, meaningOf }: ClaimQuestionProps) {
  const [question, setQuestion] = useState<UnclaimedQuestion>();
  const [isOpen, setOpen] = useState(true);
  const hasLooked = useRef(false);

  useEffect(() => {
    if (hasLooked.current) return;
    hasLooked.current = true;
    look().then(setQuestion, () => {});
  }, [look]);

  if (question === undefined) return null;
  return (
    <ClaimDialog
      question={question}
      open={isOpen}
      onClose={(isAnswered) => {
        setOpen(false);
        if (!isAnswered) question.later().catch(() => {});
      }}
      loadAnew={loadAnew}
      meaningOf={meaningOf}
    />
  );
}
