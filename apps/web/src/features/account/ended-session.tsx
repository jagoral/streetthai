import { lazy, Suspense, useRef, useState } from "react";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { actionClassName } from "../../components/action-class.ts";
import { PaymentOpenError } from "../../lib/payment-hold.ts";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import type { LeftProgress } from "../settings/left-progress.ts";
import {
  answerClassName,
  hintClassName,
  QuestionSheet,
  type QuestionSheetProps,
} from "./question-sheet.tsx";
import type { RailSignInProps } from "./rail-sign-in.tsx";

export interface EndedSessionProps extends Pick<
  RailSignInProps,
  "connection" | "billingApi" | "clock"
> {
  readonly left: Omit<LeftProgress, "toRemove" | "look">;
}

/**
 * Asks whose account it is after a session has ended by itself. The app has hidden its phrases, so the question stays until
 * somebody signs in or starts empty. An older version left the phrases in sight. Then it comes once a day, and nobody has to
 * answer: what is learned meanwhile is asked about at the next sign-in. After a sign-out it says instead what became of the
 * progress.
 */
export function EndedSession({ left, ...signIn }: EndedSessionProps) {
  const session = useLearnerSession(signIn.billingApi.session);
  const device = useIsDesktop() ? "device" : "phone";
  const [step, setStep] = useState<Step>("asking");
  const nothing = useRef<HTMLElement>(null);

  const account = left.hidden();
  const signedOut = left.signedOut();
  /** The account that somebody wanted to sign in to. Its owner never sees the end of it, because the app loads anew. */
  const [wanted, setWanted] = useState<string>();

  async function leave() {
    if (step === "leaving") return;
    if (account !== undefined) {
      try {
        left.startEmpty();
        setWanted(undefined);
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
  if (session !== null && wanted !== undefined)
    return (
      <Notice
        title="The hidden phrases are from another account"
        text={
          <>
            {"You are signed in as "}
            <span className={hintClassName}>{session.email},</span>
            {" but the phrases that are hidden here belong to another account, "}
            <strong className={cn(hintClassName, "font-medium text-foreground")}>{wanted}.</strong>
            {
              " If that account is yours too, sign out in Settings and sign in with that address. If it was deleted, its phrases do not come back."
            }
          </>
        }
        onRead={() => setWanted(undefined)}
      />
    );
  if (session === null && signedOut !== undefined && step === "asking")
    return (
      <Notice
        title={
          signedOut === "all" ? "You are signed out" : `Your progress is still on this ${device}`
        }
        text={signedOut === "all" ? allSent(device) : notAllSent(device)}
        onRead={() => {
          left.forgetSignOut();
          setStep("closed");
        }}
      />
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
      <button
        type="button"
        onClick={() => {
          setWanted(account);
          setStep("signing in");
        }}
        className={answerClassName}
      >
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

interface NoticeProps extends Pick<QuestionSheetProps, "title" | "text"> {
  readonly onRead: () => void;
}

function Notice({ title, text, onRead }: NoticeProps) {
  return (
    <QuestionSheet open onClose={onRead} title={title} text={text}>
      <button type="button" onClick={onRead} className={answerClassName}>
        Go on
      </button>
    </QuestionSheet>
  );
}

const allSent = (device: DeviceWord) =>
  `Your phrases and your progress are in your account. The app removes them from this ${device}, and they come back when you sign in again. “Sign in” is at the top of this page.`;

const notAllSent = (device: DeviceWord) =>
  `You are signed out, but the app could not make sure that everything is in your account. So it keeps your phrases and your progress here, hidden, and shows them to nobody. Sign in on this ${device} again when you have a signal, and the app sends the rest. If you delete the data of this website before that, the rest is lost.`;

/**
 * What happened, and then what each answer does. The server cannot tell an account that was deleted from one that was away
 * for long, so the text names both.
 */
function Hidden({ account, device }: Record<"account", string> & Record<"device", DeviceWord>) {
  return (
    <>
      <strong className={cn(hintClassName, "font-medium text-foreground")}>{account}</strong>
      {` was signed out, because the app was not opened here with a signal for 90 days, or because the account was deleted. Its phrases are still on this ${device}, but hidden.`}
      <span className="mt-3 block">
        {
          "If it is your account, sign in to it, and they come back. Only if you deleted the account, they do not. If you say no, they stay hidden here for their owner. You can still sign in later."
        }
      </span>
    </>
  );
}

const inSight = (device: DeviceWord) =>
  `Nobody is signed in, but the phrases of an account are still on this ${device}. If they are not yours, start with an empty app. They come back when the owner signs in here, unless the account was deleted. If you go on without signing in, the app asks at the next sign-in whose the new phrases are.`;

type Step = "asking" | "closed" | "signing in" | "leaving" | "failed" | "paying";

const SignIn = lazy(async () => ({ default: (await import("./rail-sign-in.tsx")).RailSignIn }));
