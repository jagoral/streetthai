import { lazy, Suspense, useRef, useState } from "react";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { actionClassName } from "../../components/action-class.ts";
import { PaymentOpenError } from "../../lib/payment-hold.ts";
import { cn } from "../../lib/utils.ts";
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
    } catch (error) {
      setStep(error instanceof PaymentOpenError ? "paying" : "failed");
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
      text={`The app has signed out by itself, as it does after 90 days without a visit. The phrases of the account are still on this ${device}. If they are not yours, start with an empty app. They come back when the owner signs in here, unless the account was deleted. If you go on without signing in, the app asks at the next sign-in whose the new phrases are.`}
    >
      {(step === "failed" || step === "paying") && (
        <p role="alert" className="pb-1 text-ui-md">
          {step === "failed"
            ? "Nothing was changed. Please try again."
            : "A payment is open in another tab. Finish it or close it first, and then answer here."}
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
      <button type="button" onClick={close} className={cn(actionClassName, "text-foreground")}>
        Go on without signing in
      </button>
    </QuestionSheet>
  );
}

type Step = "asking" | "closed" | "signing in" | "leaving" | "failed" | "paying";

const SignIn = lazy(async () => ({ default: (await import("./rail-sign-in.tsx")).RailSignIn }));
