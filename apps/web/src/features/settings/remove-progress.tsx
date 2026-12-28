import { useRef, useState } from "react";
import { PaymentOpenError } from "../../lib/payment-hold.ts";
import { cn } from "../../lib/utils.ts";
import { answerClassName, hintClassName, QuestionSheet } from "../account/question-sheet.tsx";
import type { RemovableProgress } from "./left-progress.ts";
import { SettingsRowContent, settingsRowClassName } from "./settings-row.tsx";

export interface RemoveProgressRowProps {
  readonly leftProgress: RemovableProgress;
  readonly device: "phone" | "device";
  readonly className?: string;
}

/**
 * Offers to remove the progress that a signed-out account left here, and asks first. It says that progress is lost
 * for good when some of it has not reached the account, or when this device cannot tell.
 */
export function RemoveProgressRow({ leftProgress, device, className }: RemoveProgressRowProps) {
  const row = useRef<HTMLButtonElement>(null);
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
        onClick={() => void ask()}
        className={cn(settingsRowClassName, className)}
      >
        <SettingsRowContent
          title={`Remove progress from this ${device}`}
          detail={`The progress of ${hint ?? "the account that was signed out"} is hidden here. Sign in to that account to see it again.`}
        />
      </button>
      <QuestionSheet
        open={step !== "closed" && step !== "looking"}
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
              {`The name, the country, the work and the last talk at the drinks stall that were entered on this ${device} are removed too, and do not come back.`}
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
          className={answerClassName}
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

type Step = "closed" | "looking" | "asking" | "removing" | "failed" | "paying";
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
