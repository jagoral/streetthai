import { useEffect, useRef, useState } from "react";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { ClaimSheet } from "./claim-sheet.tsx";
import { answerClassName, QuestionSheet } from "./question-sheet.tsx";

export interface ClaimQuestionProps {
  /** Looks once for progress to ask about. */
  readonly look: () => Promise<UnclaimedQuestion | undefined>;
  /** Loads the app anew, so that every screen shows what was added. */
  readonly loadAnew: () => void;
}

/**
 * Asks "Are these phrases yours?" when there is something to ask about, and says when a yes is done. When this device
 * cannot look, it asks nothing, and the next start looks again.
 */
export function ClaimQuestion({ look, loadAnew }: ClaimQuestionProps) {
  const [question, setQuestion] = useState<UnclaimedQuestion>();
  const [step, setStep] = useState<Step>("closed");
  const hasLooked = useRef(false);

  useEffect(() => {
    if (hasLooked.current) return;
    hasLooked.current = true;
    look().then(
      (found) => {
        setQuestion(found);
        if (found !== undefined) setStep("asking");
      },
      () => {},
    );
  }, [look]);

  if (question === undefined) return null;

  async function answer(isTheirs: boolean) {
    if (question === undefined || step === "adding") return;
    setStep(isTheirs ? "adding" : "closed");
    try {
      await (isTheirs ? question.yes() : question.no());
      if (isTheirs) setStep("added");
    } catch {
      if (isTheirs) setStep("failed");
    }
  }

  function close() {
    if (question === undefined || step === "adding") return;
    setStep("closed");
    question.later().catch(() => {});
  }

  if (step === "added")
    return (
      <QuestionSheet
        open
        onClose={loadAnew}
        title={isOne(question) ? "The phrase is added" : "The phrases are added"}
        text={
          isOne(question) ? "It now belongs to your account." : "They now belong to your account."
        }
      >
        <button type="button" onClick={loadAnew} className={answerClassName}>
          Go on
        </button>
      </QuestionSheet>
    );
  return (
    <ClaimSheet
      open={step !== "closed"}
      found={question.found}
      comesAgain={question.comesAgain}
      hasFailed={step === "failed"}
      isAdding={step === "adding"}
      onAnswer={(isTheirs) => void answer(isTheirs)}
      onLater={close}
    />
  );
}

type Step = "closed" | "asking" | "adding" | "added" | "failed";

function isOne({ found: { opened, saved } }: UnclaimedQuestion): boolean {
  return Math.max(opened, saved) === 1;
}
