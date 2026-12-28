import { useState } from "react";
import { PaymentOpenError } from "../../lib/payment-hold.ts";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { AnsweredElsewhereError } from "./answered-elsewhere.ts";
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
      if (isTheirs && question.found.isOnlyAboutThem !== true) setStep("added");
      else loadAnew();
    } catch (error) {
      if (error instanceof AnsweredElsewhereError) setStep("answered elsewhere");
      else setStep(error instanceof PaymentOpenError ? "paying" : "failed");
    }
  }

  function close() {
    if (step === "answering") return;
    setStep("asking");
    onClose?.();
  }

  if (step === "added" || step === "answered elsewhere") {
    const [title, text] = addedWords[Math.min(question.found.phrases.length, 2)] ?? addedWords[0];
    return (
      <QuestionSheet
        open
        onClose={loadAnew}
        title={step === "added" ? title : "You have already answered"}
        text={
          step === "added" ? text : `In another tab of the app, somebody has answered yes. ${text}`
        }
      >
        <button type="button" onClick={loadAnew} className={answerClassName}>
          Go on
        </button>
      </QuestionSheet>
    );
  }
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

type Step = "asking" | "answering" | "added" | "answered elsewhere" | "failed" | "paying";

const problems: Partial<Record<Step, string>> = {
  failed: "That did not work. Please try again.",
  paying: "A payment is open in another tab. Finish it or close it first, and then answer here.",
};

/** By the number of phrases: none, one, and more. */
const addedWords = [
  [
    "The progress is yours",
    "What was learned or changed here goes to your account when you have a signal.",
  ],
  ["The phrase is added", "This phrase now belongs to your account."],
  ["The phrases are added", "These phrases now belong to your account."],
] as const;
