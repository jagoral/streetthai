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
  readonly left: Pick<LeftProgress, "hidden" | "startEmpty" | "isToAsk" | "noteAsked" | "leave">;
}

/**
 * Asks whose account it is after a session has ended by itself. The app has hidden its phrases, so the question stays until
 * somebody signs in or starts empty. An older version left the phrases in sight. Then it comes once a day, and nobody has to
 * answer: what is learned meanwhile is asked about at the next sign-in.
 */
export function EndedSession({ left, ...signIn }: EndedSessionProps) {
  const session = useLearnerSession(signIn.billingApi.session);
  const device = useIsDesktop() ? "device" : "phone";
  const [step, setStep] = useState<Step>("asking");
  const nothing = useRef<HTMLElement>(null);

  const account = left.hidden();

  async function leave() {
    if (step === "leaving") return;
    if (account !== undefined) {
      try {
        left.startEmpty();
        setStep("closed");
      } catch {
        setStep("failed");
      }
      return;
    }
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
      onClose={account === undefined ? close : undefined}
      title="Is this your account?"
      text={account === undefined ? inSight(device) : <Hidden account={account} device={device} />}
    >
      {(step === "failed" || step === "paying") && (
        <p role="alert" className="pb-1 text-ui-md">
          {step === "failed"
            ? "That did not work. Please try again."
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
      {account === undefined && (
        <button type="button" onClick={close} className={cn(actionClassName, "text-foreground")}>
          Go on without signing in
        </button>
      )}
    </QuestionSheet>
  );
}

type DeviceWord = "phone" | "device";

/** First that nothing is lost, then why, and last the one case in which nothing comes back. */
function Hidden({ account, device }: Record<"account", string> & Record<"device", DeviceWord>) {
  return (
    <>
      <strong className="font-medium wrap-anywhere text-foreground">{account}</strong>
      {` is signed out on this ${device}. The phrases of this account are safe. They are hidden now, and they come back when you sign in again.`}
      <span className="mt-3 block">
        {`This happens when the app has had no contact with our server for 90 days, or when the account was deleted. The phrases of a deleted account do not come back.`}
      </span>
    </>
  );
}

const inSight = (device: DeviceWord) =>
  `Nobody is signed in, but the phrases of an account are still on this ${device}. If they are not yours, start with an empty app. They come back when the owner signs in here, unless the account was deleted. If you go on without signing in, the app asks at the next sign-in whose the new phrases are.`;

type Step = "asking" | "closed" | "signing in" | "leaving" | "failed" | "paying";

const SignIn = lazy(async () => ({ default: (await import("./rail-sign-in.tsx")).RailSignIn }));
