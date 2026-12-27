import { useState } from "react";
import { PaymentOpenError } from "../../lib/payment-hold.ts";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { ClaimSheet, type ClaimSheetProps } from "./claim-sheet.tsx";
import { answerClassName, QuestionSheet } from "./question-sheet.tsx";

export interface ClaimDialogProps extends Pick<
  ClaimSheetProps,
  "open" | "onClose" | "finalFocus" | "meaningOf"
> {
  readonly question: UnclaimedQuestion;
  /** Loads the app anew, so that every screen shows what is theirs now. */
  readonly loadAnew: () => void;
}

/** The question "Are these phrases yours?" with its answers carried out. It says when a yes is done. */
export function ClaimDialog({ question, onClose, loadAnew, ...sheet }: ClaimDialogProps) {
  const [step, setStep] = useState<Step>("asking");

  async function answer(isTheirs: boolean) {
    if (step === "answering") return;
    setStep("answering");
    try {
      await (isTheirs ? question.yes() : question.no());
      if (isTheirs) setStep("added");
      else loadAnew();
    } catch (error) {
      setStep(error instanceof PaymentOpenError ? "paying" : "failed");
    }
  }

  function close() {
    if (step === "answering") return;
    setStep("asking");
    onClose?.();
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
      found={question.found}
      problem={problems[step]}
      isAnswering={step === "answering"}
      onAnswer={(isTheirs) => void answer(isTheirs)}
      onClose={onClose && close}
      {...sheet}
    />
  );
}

type Step = "asking" | "answering" | "added" | "failed" | "paying";

const problems: Partial<Record<Step, string>> = {
  failed: "Nothing was changed. Please try again.",
  paying: "A payment is open in another tab. Finish it or close it first, and then answer here.",
};

function isOne({ found: { phrases } }: UnclaimedQuestion): boolean {
  return phrases.length === 1;
}
