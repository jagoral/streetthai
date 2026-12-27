import { lazy, Suspense, useRef, useState } from "react";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import type { LeftProgress } from "../settings/left-progress.ts";
import { answerClassName, QuestionSheet } from "./question-sheet.tsx";
import type { RailSignInProps } from "./rail-sign-in.tsx";

export interface EndedSessionProps extends Pick<
  RailSignInProps,
  "connection" | "billingApi" | "clock"
> {
  readonly left: Pick<LeftProgress, "isToAsk" | "noteAsked" | "leave">;
}

/**
 * Asks whose account it is when a session has ended by itself and its phrases are still here. It comes once a day until
 * somebody answers. Nobody has to: without a signal nobody can sign in, and learning goes on. What is learned then is
 * asked about at the next sign-in.
 */
export function EndedSession({ left, ...signIn }: EndedSessionProps) {
  const session = useLearnerSession(signIn.billingApi.session);
  const device = useIsDesktop() ? "device" : "phone";
  const [step, setStep] = useState<Step>("asking");
  const nothing = useRef<HTMLElement>(null);

  async function leave() {
    if (step === "leaving") return;
    setStep("leaving");
    try {
      await left.leave();
    } catch {
      setStep("failed");
    }
  }

  function close() {
    if (step === "leaving") return;
    left.noteAsked();
    setStep("closed");
  }

  if (step === "signing in")
    return (
      <Suspense fallback={null}>
        <SignIn {...signIn} open onOpenChange={() => setStep("asking")} item={nothing} />
      </Suspense>
    );
  if (session !== null || step === "closed" || (step === "asking" && !left.isToAsk())) return null;
  return (
    <QuestionSheet
      open
      onClose={close}
      title="Is this your account?"
      text={`An account was signed out on this ${device}, and its phrases are still here. If it is not yours, start with an empty app. The owner loses nothing and finds the phrases after signing in here. If you close this question, you can go on, and the owner is asked later whether what you learn here is theirs.`}
    >
      {step === "failed" && (
        <p role="alert" className="pb-1 text-ui-md">
          Nothing was changed. Please try again.
        </p>
      )}
      <button type="button" onClick={() => setStep("signing in")} className={answerClassName}>
        Yes, sign in
      </button>
      <button
        type="button"
        onClick={() => void leave()}
        aria-busy={step === "leaving"}
        className={answerClassName}
      >
        No, start with an empty app
      </button>
    </QuestionSheet>
  );
}

type Step = "asking" | "closed" | "signing in" | "leaving" | "failed";

const SignIn = lazy(async () => ({ default: (await import("./rail-sign-in.tsx")).RailSignIn }));
