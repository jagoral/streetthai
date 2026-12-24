import type { StreetThaiDb } from "@streetthai/db";
import { useId, type RefObject } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import type { EntitlementRefreshResult } from "../../billing/entitlement-sync.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import { CloseIcon } from "../../components/close-icon.tsx";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "../../components/ui/sheet.tsx";
import { useIsDesktop } from "../../stage/stage-window.ts";
import { signInCopy, type SignInReason } from "./sign-in-copy.ts";
import { SignInDialog } from "./sign-in-dialog.tsx";
import { useSignIn, type SignIn } from "./use-sign-in.ts";

export type { SignInReason } from "./sign-in-copy.ts";

export interface SignInSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly reason: SignInReason;
  readonly billingApi: BillingApiClient;
  readonly db: StreetThaiDb;
  readonly clock: Clock;
  readonly onSignedIn: (session: LearnerSession, access: EntitlementRefreshResult) => void;
  /** Takes the focus when the dialog of a desktop closes, instead of what opened it. */
  readonly finalFocus?: RefObject<HTMLElement | null> | undefined;
}

/**
 * Signs in with a 6-digit code by email (`useSignIn`), against the Better Auth `/api/v1/auth/*` routes:
 * a sheet from the bottom on a phone, and a dialog in the middle from 64rem.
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
  const { step, email, code, busy, errorMessage, statusMessage } = signIn;
  const isDesktop = useIsDesktop();
  const emailInputId = useId();
  const codeInputId = useId();
  const errorId = useId();
  const copy = signInCopy[reason];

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
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto w-full max-w-[560px] gap-0 rounded-t-3xl border-0 bg-popover pb-[max(20px,env(safe-area-inset-bottom,0px))] text-popover-foreground"
      >
        <div aria-hidden="true" className="flex justify-center pt-2">
          <div className="h-[5px] w-9 rounded-full bg-input" />
        </div>

        <div className="flex min-h-13 items-center gap-2 pr-4 pl-3">
          {step === "code" ? (
            <button
              type="button"
              aria-label="Back to email"
              disabled={busy}
              onClick={signIn.backToEmail}
              className="flex size-11 shrink-0 items-center justify-center rounded-full text-foreground hover:bg-muted disabled:opacity-40"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-5"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          ) : (
            <div aria-hidden="true" className="w-7 shrink-0" />
          )}

          <SheetTitle className="min-w-0 flex-1 text-ui-md font-medium text-popover-foreground">
            {step === "email" ? copy.title : "Check your inbox"}
          </SheetTitle>

          <SheetClose
            aria-label="Close sign in"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground hover:bg-secondary/80"
          >
            <CloseIcon className="size-4.5" />
          </SheetClose>
        </div>

        {step === "email" ? (
          <form onSubmit={signIn.sendCode} noValidate className="flex flex-col">
            <SheetDescription className="px-6 text-ui-md text-muted-foreground">
              {copy.description}
            </SheetDescription>

            <div className="flex flex-col gap-1.5 px-4 pt-6">
              <label
                htmlFor={emailInputId}
                className="px-2 text-ui-sm font-medium text-popover-foreground"
              >
                Email
              </label>
              <input
                id={emailInputId}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="off"
                spellCheck={false}
                required
                disabled={busy}
                value={email}
                onChange={(event) => signIn.changeEmail(event.target.value)}
                aria-invalid={errorMessage !== null}
                aria-describedby={errorMessage !== null ? errorId : undefined}
                placeholder="you@example.com"
                className="min-h-14 w-full rounded-xl border border-input bg-card px-4 text-ui-md text-card-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-ring"
              />
              {errorMessage !== null && (
                <p id={errorId} role="alert" className="px-2 pt-1 text-ui-sm text-destructive">
                  {errorMessage}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-3 px-4 pt-4">
              <button
                type="submit"
                disabled={busy}
                aria-busy={busy}
                className="flex min-h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-ui-md font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Sending code..." : "Send 6-digit code"}
              </button>
              <p className="px-2 text-center text-ui-xs text-muted-foreground">
                By continuing you agree to the{" "}
                <a href="/terms" className="text-popover-foreground underline underline-offset-2">
                  Terms
                </a>{" "}
                and{" "}
                <a href="/privacy" className="text-popover-foreground underline underline-offset-2">
                  Privacy Policy
                </a>
                .
              </p>
            </div>
          </form>
        ) : (
          <form onSubmit={signIn.verifyCode} noValidate className="flex flex-col">
            <SheetDescription className="flex flex-col gap-0.5 px-6 text-ui-md text-muted-foreground">
              <span>We sent a 6-digit code to</span>
              <span className="flex flex-wrap items-center gap-x-2">
                <strong className="font-medium break-all text-popover-foreground">{email}</strong>
                <button
                  type="button"
                  disabled={busy}
                  onClick={signIn.backToEmail}
                  className="inline-flex min-h-11 items-center px-1 text-ui-md font-medium text-popover-foreground underline underline-offset-2"
                >
                  Change
                </button>
              </span>
            </SheetDescription>

            <div className="flex flex-col gap-1.5 px-4 pt-5">
              <label
                htmlFor={codeInputId}
                className="px-2 text-ui-sm font-medium text-popover-foreground"
              >
                6-digit code
              </label>
              <input
                id={codeInputId}
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
                disabled={busy}
                value={code}
                onChange={(event) => signIn.changeCode(event.target.value)}
                aria-invalid={errorMessage !== null}
                aria-describedby={errorMessage !== null ? errorId : undefined}
                placeholder="123456"
                className="min-h-14 w-full rounded-xl border border-input bg-card px-4 text-ui-lg tracking-[0.25em] tabular-nums text-card-foreground placeholder:tracking-normal placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:outline-2 focus-visible:outline-ring"
              />
              {errorMessage !== null && (
                <p id={errorId} role="alert" className="px-2 pt-1 text-ui-sm text-destructive">
                  {errorMessage}
                </p>
              )}
              {statusMessage !== null && (
                <p role="status" className="px-2 pt-1 text-ui-sm text-muted-foreground">
                  {statusMessage}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2 px-4 pt-4">
              <button
                type="submit"
                disabled={busy}
                aria-busy={busy}
                className="flex min-h-14 w-full items-center justify-center rounded-full bg-primary px-6 text-ui-md font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {busy ? "Signing in..." : "Continue"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={signIn.resendCode}
                className="flex min-h-11 items-center justify-center text-ui-sm font-medium text-muted-foreground hover:text-foreground disabled:opacity-40"
              >
                Resend code
              </button>
            </div>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}
