import type { StreetThaiDb } from "@streetthai/db";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import {
  refreshEntitlementFromServer,
  type EntitlementRefreshResult,
} from "../../billing/entitlement-sync.ts";
import { toBillingErrorCopy } from "../../billing/error-copy.ts";
import type { LearnerSession } from "../../billing/session-store.ts";

export type SignInStep = "email" | "code";

export interface SignInOptions {
  readonly billingApi: BillingApiClient;
  /** Opens the database that keeps the Entitlement. It is asked for once the code is right. */
  readonly openDb: () => Promise<StreetThaiDb>;
  readonly clock: Clock;
  readonly onSignedIn: (session: LearnerSession, access: EntitlementRefreshResult) => void;
  /** Called after `onSignedIn`, once the steps are back at the start. */
  readonly onDone: () => void;
}

/** Signing in with a code by email, as a sheet, a dialog and the Settings stage show it. */
export interface SignIn {
  readonly step: SignInStep;
  readonly email: string;
  readonly code: string;
  readonly busy: boolean;
  readonly errorMessage: string | null;
  readonly statusMessage: string | null;
  readonly changeEmail: (email: string) => void;
  readonly changeCode: (code: string) => void;
  readonly sendCode: (event: FormEvent) => Promise<void>;
  readonly resendCode: () => Promise<void>;
  readonly verifyCode: (event: FormEvent) => Promise<void>;
  /** Goes back from the code to the email, which stays filled in. */
  readonly backToEmail: () => void;
  /** Starts again at the email, as when the sheet closes. */
  readonly reset: () => void;
}

/** What the email step says when the address cannot be one. */
export const invalidEmailMessage = "Enter a valid email address.";

/**
 * Collects an email address, sends a 6-digit code, verifies the code, reconciles the server
 * Entitlement into RxDB, and hands the verified `LearnerSession` and that answer to `onSignedIn`.
 */
export function useSignIn({
  billingApi,
  openDb,
  clock,
  onSignedIn,
  onDone,
}: SignInOptions): SignIn {
  const [step, setStep] = useState<SignInStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const hasLeft = useRef(false);
  useEffect(() => {
    hasLeft.current = false;
    return () => {
      hasLeft.current = true;
    };
  }, []);

  function reset() {
    setStep("email");
    setCode("");
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(false);
  }

  function backToEmail() {
    setStep("email");
    setErrorMessage(null);
    setStatusMessage(null);
  }

  async function sendCode(event: FormEvent) {
    event.preventDefault();
    const trimmed = email.trim();
    if (trimmed === "" || !trimmed.includes("@")) {
      setErrorMessage(invalidEmailMessage);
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
      setErrorMessage(toBillingErrorCopy(caught, "send-code"));
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await billingApi.sendEmailOtp(email);
      setStatusMessage("Sent a new 6-digit code.");
    } catch (caught) {
      setErrorMessage(toBillingErrorCopy(caught, "resend-code"));
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent) {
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
      const access = await refreshEntitlementFromServer(billingApi, await openDb(), clock);
      if (hasLeft.current) return;
      onSignedIn(verified, access);
      reset();
      onDone();
    } catch (caught) {
      setErrorMessage(toBillingErrorCopy(caught, "verify-code"));
    } finally {
      setBusy(false);
    }
  }

  return {
    step,
    email,
    code,
    busy,
    errorMessage,
    statusMessage,
    changeEmail(next) {
      setEmail(next);
      if (errorMessage !== null) setErrorMessage(null);
    },
    changeCode(next) {
      setCode(next.replace(/\D+/g, "").slice(0, 6));
      if (errorMessage !== null) setErrorMessage(null);
    },
    sendCode,
    resendCode,
    verifyCode,
    backToEmail,
    reset,
  };
}
