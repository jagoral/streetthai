import type { StreetThaiDb } from "@streetthai/db";
import { useId, useRef, type RefObject } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import type { EntitlementRefreshResult } from "../../billing/entitlement-sync.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import {
  actionClassName,
  iconButtonClassName,
  textPressClassName,
} from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import {
  BottomSheet,
  BottomSheetClose,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetTitle,
} from "../../components/ui/bottom-sheet.tsx";
import { cn } from "../../lib/utils.ts";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { signInCopy, type SignInReason } from "./sign-in-copy.ts";
import { SignInDialog } from "./sign-in-dialog.tsx";
import { CodeField, EmailField, SignInAgreement, SignInMessage } from "./sign-in-parts.tsx";
import { codeLength, useSignIn, type SignIn } from "./use-sign-in.ts";

export type { SignInReason } from "./sign-in-copy.ts";

export interface SignInSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly reason: SignInReason;
  readonly billingApi: BillingApiClient;
  readonly db: StreetThaiDb;
  readonly clock: Clock;
  readonly onSignedIn: (session: LearnerSession, access: EntitlementRefreshResult) => void;
  /** Takes the focus when it closes. Safari does not focus a button that is tapped, so name it here. */
  readonly finalFocus?: RefObject<HTMLElement | null> | undefined;
}

/**
 * Signs in with a 6-digit code by email (`useSignIn`), against the Better Auth `/api/v1/auth/*` routes:
 * a sheet from the bottom on a phone, and a dialog in the middle from 1024px.
 */
export function SignInSheet({
  onOpenChange,
  billingApi,
  db,
  clock,
  onSignedIn,
  ...view
}: SignInSheetProps) {
  const signIn = useSignIn({
    billingApi,
    openDb: async () => db,
    clock,
    onSignedIn,
    onDone: () => onOpenChange(false),
  });
  return <SignInSteps signIn={signIn} onOpenChange={onOpenChange} {...view} />;
}

export interface SignInStepsProps extends Pick<
  SignInSheetProps,
  "open" | "onOpenChange" | "reason" | "finalFocus"
> {
  readonly signIn: SignIn;
}

/** The sheet or the dialog of `SignInSheet`, for a `useSignIn` that lives outside it. */
export function SignInSteps({ open, onOpenChange, reason, signIn, finalFocus }: SignInStepsProps) {
  const isDesktop = useIsDesktop();

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) signIn.reset();
    onOpenChange(nextOpen);
  }

  if (isDesktop) {
    return (
      <SignInDialog
        open={open}
        onOpenChange={handleOpenChange}
        reason={reason}
        signIn={signIn}
        finalFocus={finalFocus}
      />
    );
  }

  return (
    <BottomSheet open={open} onOpenChange={handleOpenChange}>
      <BottomSheetContent finalFocus={finalFocus}>
        {signIn.step === "email" ? (
          <EmailStep reason={reason} signIn={signIn} />
        ) : (
          <CodeStep signIn={signIn} />
        )}
      </BottomSheetContent>
    </BottomSheet>
  );
}

interface EmailStepProps {
  reason: SignInReason;
  signIn: SignIn;
}

function EmailStep({ reason, signIn }: EmailStepProps) {
  const field = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const { title, description } = signInCopy[reason];
  return (
    <>
      <div className="flex items-start justify-between gap-2 pt-1 pr-3 pl-6">
        <BottomSheetTitle className="min-w-0 flex-1 pt-1.25 text-ui-xl">{title}</BottomSheetTitle>
        <BottomSheetClose label={closeLabel} />
      </div>
      <form onSubmit={signIn.sendCode} noValidate className="flex flex-col px-6">
        <BottomSheetDescription className="pt-2 pb-5 text-ui-lead">
          {description}
        </BottomSheetDescription>
        <EmailField
          field={field}
          signIn={signIn}
          errorId={errorId}
          className="min-h-15 rounded-[1.125rem] px-4.5 text-ui-lead"
        />
        <SignInMessage id={errorId} signIn={signIn} className={messageClassName} />
        <button
          type="submit"
          disabled={signIn.busy}
          aria-busy={signIn.busy}
          className={submitClassName}
        >
          {signIn.busy ? "Sending code..." : "Send 6-digit code"}
        </button>
        <SignInAgreement className="pt-5 text-center text-ui-xs" />
      </form>
    </>
  );
}

interface CodeStepProps {
  signIn: SignIn;
}

function CodeStep({ signIn }: CodeStepProps) {
  const { email, code, busy } = signIn;
  const codeId = useId();
  const errorId = useId();
  return (
    <>
      <div className="flex justify-between px-3">
        <button
          type="button"
          aria-label="Back to email"
          disabled={busy}
          onClick={signIn.backToEmail}
          className={cn(iconButtonClassName, "disabled:text-muted-foreground")}
        >
          <Chevron direction="back" className="size-5.5" />
        </button>
        <BottomSheetClose label={closeLabel} />
      </div>
      <BottomSheetTitle className="px-6 pt-1 text-ui-xl">Check your inbox</BottomSheetTitle>
      <form onSubmit={signIn.verifyCode} noValidate className="flex flex-col px-6">
        <div className="flex flex-wrap items-center gap-x-4 pt-2 pb-4">
          <BottomSheetDescription className="min-w-[min(160px,100%)] flex-1 text-ui-lead">
            We sent a 6-digit code to{" "}
            <strong className="font-normal text-foreground">{email}</strong>
          </BottomSheetDescription>
          <button
            type="button"
            disabled={busy}
            onClick={signIn.backToEmail}
            className={cn(
              textPressClassName,
              "min-h-11 min-w-11 shrink-0 text-ui-md font-medium disabled:text-muted-foreground",
            )}
          >
            Change
          </button>
        </div>
        <label htmlFor={codeId} className="sr-only">
          6-digit code
        </label>
        <CodeField id={codeId} errorId={errorId} signIn={signIn} />
        <SignInMessage id={errorId} signIn={signIn} className={messageClassName} />
        <button
          type="submit"
          disabled={busy || code.length < codeLength}
          aria-busy={busy}
          className={submitClassName}
        >
          {busy ? "Signing in..." : "Continue"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={signIn.resendCode}
          className={cn(actionClassName, "mt-1 min-h-13 disabled:text-muted-foreground")}
        >
          Resend code
        </button>
      </form>
    </>
  );
}

const closeLabel = "Close sign in";
const messageClassName = "min-h-5 not-empty:pt-3 not-empty:pb-5";
const submitClassName = cn(
  actionClassName,
  "bg-primary text-primary-foreground disabled:bg-muted disabled:text-muted-foreground",
);
