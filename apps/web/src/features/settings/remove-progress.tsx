import { useRef, useState } from "react";
import { cn } from "../../lib/utils.ts";
import { answerClassName, QuestionSheet } from "../account/question-sheet.tsx";
import type { LeftProgress } from "./left-progress.ts";
import { SettingsRowContent, settingsRowClassName } from "./settings-row.tsx";

export interface RemoveProgressRowProps {
  readonly leftProgress: LeftProgress;
  readonly device: "phone" | "device";
  readonly className?: string;
}

/**
 * Offers to remove the progress that a signed-out account left here, and asks first. It says that progress is lost
 * for good when some of it has not reached the account, or when this device cannot tell.
 */
export function RemoveProgressRow({ leftProgress, device, className }: RemoveProgressRowProps) {
  const row = useRef<HTMLButtonElement>(null);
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
    } catch {
      setStep("failed");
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
          detail="It belongs to an account that is not signed in"
        />
      </button>
      <QuestionSheet
        open={step === "asking" || step === "removing" || step === "failed"}
        onClose={() => setStep("closed")}
        title={`Remove progress from this ${device}?`}
        text={
          <>
            {`The phrases that were opened and saved, the name, the country and the food choices are removed from this ${device}. ${kept}`}
            {sent !== "all" && (
              <strong className="mt-3 block font-medium text-foreground">
                {sent === "some"
                  ? "Some progress has not reached the account yet. If you remove it, it is lost for good."
                  : `This ${device} cannot check whether everything has reached the account. What has not reached it is lost for good.`}
                {signInFirst}
              </strong>
            )}
          </>
        }
        finalFocus={row}
      >
        {step === "failed" && (
          <p role="alert" className="pb-1 text-ui-md">
            The progress was not removed. Please try again.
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

type Step = "closed" | "looking" | "asking" | "removing" | "failed";
type Sent = "all" | "some" | "unknown";

/** This device often cannot know that an account was deleted, so the words are true in both cases. */
const kept =
  "If the account still exists, it keeps the phrases that have reached it. If it was deleted, nothing is kept.";
const signInFirst = " To keep it, sign in to the account first, if it still exists.";

async function howMuchWasSent(leftProgress: LeftProgress): Promise<Sent> {
  try {
    return (await leftProgress.isAllSent()) ? "all" : "some";
  } catch {
    return "unknown";
  }
}
