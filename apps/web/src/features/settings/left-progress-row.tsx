import { useRef, useState } from "react";
import { PaymentOpenError } from "../../lib/payment-hold.ts";
import {
  answerClassName,
  hintClassName,
  otherAnswerClassName,
  QuestionSheet,
} from "../account/question-sheet.tsx";
import type { RemovableProgress } from "./left-progress.ts";
import { SettingsRowContent, settingsRowClassName } from "./settings-row.tsx";

export interface LeftProgressRowProps {
  readonly leftProgress: RemovableProgress;
  readonly device: "phone" | "device";
  /** Leads to the sign-in, and answers what gets the focus there. A sheet takes it itself. */
  readonly onSignIn: () => HTMLElement | null;
}

/**
 * The progress of an account whose session has ended. A tap says how it comes back, and only then offers to remove it. Before
 * that it asks once more, and says that progress is lost for good when some of it has not reached the account, or when
 * this device cannot tell.
 */
export function LeftProgressRow({ leftProgress, device, onSignIn }: LeftProgressRowProps) {
  const row = useRef<HTMLButtonElement>(null);
  const next = useRef<HTMLElement | null>(null);
  const { hint } = leftProgress;
  const [step, setStep] = useState<Step>("closed");
  const [sent, setSent] = useState<Sent>("unknown");

  async function ask() {
    if (step === "looking") return;
    setStep("looking");
    setSent(await howMuchWasSent(leftProgress));
    setStep("asking");
  }

  async function remove() {
    if (step === "removing") return;
    setStep("removing");
    try {
      await leftProgress.remove();
    } catch (error) {
      setStep(error instanceof PaymentOpenError ? "paying" : "failed");
    }
  }

  return (
    <>
      <button
        ref={row}
        type="button"
        onClick={() => {
          next.current = row.current;
          setStep("choosing");
        }}
        className={settingsRowClassName}
      >
        <SettingsRowContent
          title={progressOf(hint)}
          detail={
            hint === undefined
              ? `Still on this ${device}, although the account was signed out.`
              : "Hidden until its owner signs in."
          }
        />
      </button>
      <QuestionSheet
        open={step === "choosing" || step === "looking"}
        onClose={() => setStep("closed")}
        title={progressOf(hint)}
        text={
          hint === undefined
            ? `This account was signed out, and its progress is still on this ${device}. If it is your account, sign in to it.`
            : `This progress is hidden on this ${device}, and the app shows it to nobody. If it is your account, sign in to it, and the progress comes back. If the account was deleted, it does not.`
        }
        finalFocus={next}
      >
        <button
          type="button"
          onClick={() => {
            next.current = onSignIn();
            setStep("closed");
          }}
          className={answerClassName}
        >
          Sign in
        </button>
        <button
          type="button"
          onClick={() => void ask()}
          aria-busy={step === "looking"}
          className={otherAnswerClassName}
        >
          {`Remove it from this ${device}`}
        </button>
      </QuestionSheet>
      <QuestionSheet
        open={step !== "closed" && step !== "choosing" && step !== "looking"}
        onClose={() => setStep("closed")}
        title={`Remove progress from this ${device}?`}
        text={
          <>
            {"The phrases and the progress of the account "}
            {hint === undefined ? (
              "that was signed out here"
            ) : (
              <span className={hintClassName}>{hint}</span>
            )}
            {` are removed from this ${device}. ${sent === "all" ? allComesBack : someComesBack} ${unlessDeleted}`}
            <span className="mt-3 block">
              {`What is only on this ${device} is removed too, and does not come back: the name, the country, the work, the days that were told, the last talks and the food choices.`}
            </span>
            {sent !== "all" && (
              <strong className="mt-3 block font-medium text-foreground">
                {sent === "some"
                  ? `Some progress is only on this ${device}. If you remove it, it is lost for good.`
                  : `This ${device} cannot check whether everything is also in the account. What is only on this ${device} is lost for good.`}
                {signInFirst}
              </strong>
            )}
          </>
        }
        finalFocus={row}
      >
        {(step === "failed" || step === "paying") && (
          <p role="alert" className="pb-1 text-ui-md">
            {step === "failed"
              ? "The progress was not removed. Please try again."
              : "A payment is open in another tab. Finish it or close it first, and then remove the progress here."}
          </p>
        )}
        <button
          type="button"
          onClick={() => void remove()}
          aria-busy={step === "removing"}
          className={otherAnswerClassName}
        >
          Remove the progress
        </button>
        <button type="button" onClick={() => setStep("closed")} className={answerClassName}>
          Keep the progress
        </button>
      </QuestionSheet>
    </>
  );
}

/** What a row and its window call it. */
export function progressOf(hint: string | undefined): string {
  return hint === undefined ? "Progress of another account" : `Progress of ${hint}`;
}

type Step = "closed" | "choosing" | "looking" | "asking" | "removing" | "failed" | "paying";
type Sent = "all" | "some" | "unknown";

const allComesBack = "All of it is also in the account and comes back when you sign in again.";
const someComesBack = "What is in the account comes back when you sign in again.";
/** This device often cannot know that an account was deleted. */
const unlessDeleted = "If you deleted the account, nothing comes back.";
const signInFirst = " To keep it, sign in to the same account first.";

async function howMuchWasSent(leftProgress: RemovableProgress): Promise<Sent> {
  try {
    return (await leftProgress.isAllSent()) ? "all" : "some";
  } catch {
    return "unknown";
  }
}
