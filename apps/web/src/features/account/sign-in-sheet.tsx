import type { StreetThaiDb } from "@streetthai/db";
import { useId, useState, type FormEvent } from "react";
import { BillingApiError, type BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { refreshEntitlementFromServer } from "../../billing/entitlement-sync.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "../../components/ui/sheet.tsx";

export type SignInReason = "paywall" | "restore" | "settings";

export interface SignInSheetProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly reason: SignInReason;
  readonly billingApi: BillingApiClient;
  readonly db?: StreetThaiDb;
  readonly clock?: Clock;
  readonly onSignedIn: (session: LearnerSession) => void;
}

/**
 * Minimal email-code Sign-In bottom sheet wired to Better Auth `/api/v1/auth/*` routes.
 * Collects an email address, sends a 6-digit code, verifies the code, reconciles server
 * Entitlement into RxDB when available, and hands the verified `LearnerSession` to `onSignedIn`.
 */
export function SignInSheet({
  open,
  onOpenChange,
  reason,
  billingApi,
  db,
  clock,
  onSignedIn,
}: SignInSheetProps) {
  const [step, setStep] = useState<SignInStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const emailInputId = useId();
  const codeInputId = useId();
  const errorId = useId();

  const copy = signInCopy[reason];

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setStep("email");
      setCode("");
      setErrorMessage(null);
      setStatusMessage(null);
      setBusy(false);
    }
    onOpenChange(nextOpen);
  }

  async function handleSendCode(event: FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (trimmed === "" || !trimmed.includes("@")) {
      setErrorMessage("Enter a valid email address.");
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await billingApi.sendEmailOtp(trimmed);
      setEmail(trimmed);
      setCode("");
      setStep("code");
    } catch (caught) {
      setErrorMessage(toDisplayError(caught, "Could not send a sign-in code. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await billingApi.sendEmailOtp(email);
      setStatusMessage("Sent a new 6-digit code.");
    } catch (caught) {
      setErrorMessage(toDisplayError(caught, "Could not resend the code. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyCode(event: FormEvent) {
    event.preventDefault();
    const normalized = code.replace(/\s+/g, "");
    if (!/^\d{6}$/.test(normalized)) {
      setErrorMessage("Enter the 6-digit code from your email.");
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const verified = await billingApi.verifyEmailOtp(email, normalized);
      if (db !== undefined && clock !== undefined) {
        await refreshEntitlementFromServer(billingApi, db, clock);
      }
      onSignedIn(verified);
      handleOpenChange(false);
    } catch (caught) {
      setErrorMessage(toDisplayError(caught, "That code isn't right. Check the newest email."));
    } finally {
      setBusy(false);
    }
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
              onClick={() => {
                setStep("email");
                setErrorMessage(null);
                setStatusMessage(null);
              }}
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
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4.5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </SheetClose>
        </div>

        {step === "email" ? (
          <form onSubmit={handleSendCode} noValidate className="flex flex-col">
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
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errorMessage !== null) setErrorMessage(null);
                }}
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
          <form onSubmit={handleVerifyCode} noValidate className="flex flex-col">
            <SheetDescription className="flex flex-col gap-0.5 px-6 text-ui-md text-muted-foreground">
              <span>We sent a 6-digit code to</span>
              <span className="flex flex-wrap items-center gap-x-2">
                <strong className="font-medium break-all text-popover-foreground">{email}</strong>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setStep("email");
                    setErrorMessage(null);
                    setStatusMessage(null);
                  }}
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
                onChange={(event) => {
                  const digitsOnly = event.target.value.replace(/\D+/g, "").slice(0, 6);
                  setCode(digitsOnly);
                  if (errorMessage !== null) setErrorMessage(null);
                }}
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
                onClick={handleResend}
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

type SignInStep = "email" | "code";

interface SignInCopy {
  readonly title: string;
  readonly description: string;
}

const signInCopy: Record<SignInReason, SignInCopy> = {
  paywall: {
    title: "Sign in to continue",
    description: "Your pass is saved to your account, so it works on any phone.",
  },
  restore: {
    title: "Sign in to your pass",
    description: "Use the email you paid with.",
  },
  settings: {
    title: "Sign in",
    description: "Keep your progress and use it on another phone.",
  },
};

function toDisplayError(caught: unknown, fallback: string): string {
  if (caught instanceof BillingApiError) {
    return caught.message;
  }
  return fallback;
}
