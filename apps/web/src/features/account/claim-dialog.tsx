import { useState } from "react";
import type { UnclaimedQuestion } from "../../sync/unclaimed.ts";
import { ClaimSheet, type ClaimSheetProps } from "./claim-sheet.tsx";
import { answerClassName, QuestionSheet } from "./question-sheet.tsx";

export interface ClaimDialogProps extends Pick<
  ClaimSheetProps,
  "isInSettings" | "finalFocus" | "meaningOf"
> {
  readonly question: UnclaimedQuestion;
  readonly open: boolean;
  /** After a no, or closed without an answer. */
  readonly onClose: (isAnswered: boolean) => void;
  /** Loads the app anew, so that every screen shows what was added. */
  readonly loadAnew: () => void;
}

/** The question "Are these phrases yours?" with its answers carried out. It says when a yes is done. */
export function ClaimDialog({ question, open, onClose, loadAnew, ...sheet }: ClaimDialogProps) {
  const [step, setStep] = useState<Step>("asking");

  async function add() {
    if (step === "adding") return;
    setStep("adding");
    try {
      await question.yes();
      setStep("added");
    } catch {
      setStep("failed");
    }
  }

  function close() {
    if (step === "adding") return;
    setStep("asking");
    onClose(false);
  }

  async function refuse() {
    if (step === "adding") return;
    if (question.isAmongOwn !== true) {
      setStep("asking");
      onClose(true);
      question.no().catch(() => {});
      return;
    }
    setStep("adding");
    try {
      await question.no();
      loadAnew();
    } catch {
      setStep("failed");
    }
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
      open={open}
      found={question.found}
      isAmongOwn={question.isAmongOwn === true}
      hasFailed={step === "failed"}
      isAdding={step === "adding"}
      onAnswer={(isTheirs) => void (isTheirs ? add() : refuse())}
      onLater={close}
      {...sheet}
    />
  );
}

type Step = "asking" | "adding" | "added" | "failed";

function isOne({ found: { opened, saved } }: UnclaimedQuestion): boolean {
  return Math.max(opened, saved) === 1;
}
