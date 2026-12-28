import { useState } from "react";
import { PaymentOpenError } from "../../lib/payment-hold.ts";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { AnsweredElsewhereError, MoreLearnedError } from "./answered-elsewhere.ts";
import { ClaimSheet, type ClaimSheetProps } from "./claim-sheet.tsx";
import { ConfirmSheet } from "./confirm-sheet.tsx";
import { answerClassName, QuestionSheet } from "./question-sheet.tsx";

export interface ClaimDialogProps extends Pick<
  ClaimSheetProps,
  "open" | "onClose" | "finalFocus" | "meaningOf"
> {
  readonly question: UnclaimedQuestion;
  /** Loads the app anew, so that every screen shows what is theirs now. */
  readonly loadAnew: () => void;
}

/** The question "Are these phrases yours?" with its answers carried out. A yes to phrases is done only after a second tap. */
export function ClaimDialog({ question, onClose, loadAnew, ...sheet }: ClaimDialogProps) {
  const [isSaidYes, setSaidYes] = useState(false);
  const [step, setStep] = useState<Step>("open");
  const { found, account } = question;

  async function carryOut(says: () => Promise<void>) {
    if (step === "busy") return;
    setStep("busy");
    try {
      await says();
      loadAnew();
    } catch (error) {
      if (error instanceof MoreLearnedError) loadAnew();
      else if (error instanceof AnsweredElsewhereError) setStep("answered elsewhere");
      else setStep(error instanceof PaymentOpenError ? "paying" : "failed");
    }
  }

  function answer(isTheirs: boolean) {
    if (step === "busy") return;
    if (!isTheirs) void carryOut(question.no);
    else if (found.isOnlyAboutThem) void carryOut(question.yes);
    else show(true);
  }

  function show(isConfirming: boolean) {
    if (step === "busy") return;
    setStep("open");
    setSaidYes(isConfirming);
  }

  if (step === "answered elsewhere")
    return (
      <QuestionSheet
        open
        onClose={loadAnew}
        title="You have already answered"
        text={`In another tab of the app, somebody has answered yes. ${addedWords[Math.min(found.phrases.length, 2)]}`}
      >
        <button type="button" onClick={loadAnew} className={answerClassName}>
          Go on
        </button>
      </QuestionSheet>
    );
  if (isSaidYes && sheet.open)
    return (
      <ConfirmSheet
        found={found}
        account={account}
        meaningOf={sheet.meaningOf}
        problem={step === "failed" ? notAllAdded : problems[step]}
        isAdding={step === "busy"}
        onConfirm={() => void carryOut(question.yes)}
        onBack={() => show(false)}
        finalFocus={sheet.finalFocus}
      />
    );
  return (
    <ClaimSheet
      found={found}
      problem={problems[step]}
      isAnswering={step === "busy"}
      onAnswer={answer}
      onClose={
        onClose &&
        (() => {
          if (step === "busy") return;
          setStep("open");
          onClose();
        })
      }
      {...sheet}
    />
  );
}

type Step = "open" | "busy" | "answered elsewhere" | "failed" | "paying";

const problems: Partial<Record<Step, string>> = {
  failed: "That did not work. Please try again.",
  paying: "A payment is open in another tab. Finish it or close it first, and then answer here.",
};

/** A yes that stopped half-way can have added some of it. The next one adds the rest. */
const notAllAdded = "Not everything was added. Please try again.";

/** By the number of phrases: none, one, and more. */
const addedWords = [
  "What was learned or changed here goes to your account when you have a signal.",
  "This phrase now belongs to your account.",
  "These phrases now belong to your account.",
] as const;
