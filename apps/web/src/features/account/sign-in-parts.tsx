import { useEffect, useId, useRef, type RefObject } from "react";
import { cn } from "../../lib/utils.ts";
import { invalidEmailMessage, type SignIn } from "./use-sign-in.ts";

/** The parts of signing in that the dialog and the Settings stage share on a desktop. */
export interface EmailFieldProps {
  signIn: SignIn;
  /** The id of the `SignInMessage` under it. */
  errorId: string;
  /** Its height, corners and side space. */
  className: string;
  field?: RefObject<HTMLInputElement | null>;
}

/** The email address under its label. The focus comes here when the address is not right. */
export function EmailField({ signIn, errorId, className, field }: EmailFieldProps) {
  const { email, busy, errorMessage, changeEmail } = signIn;
  const id = useId();
  const own = useRef<HTMLInputElement>(null);
  const input = field ?? own;
  const hasError = errorMessage !== null;

  useEffect(() => {
    if (hasError && !busy) input.current?.focus();
  }, [busy, hasError, input]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <label htmlFor={id} className="text-ui-sm font-medium grand:text-ui-md">
        Email
      </label>
      <input
        ref={input}
        id={id}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="off"
        spellCheck={false}
        required
        disabled={busy}
        value={email}
        onChange={(event) => changeEmail(event.target.value)}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        placeholder="you@example.com"
        className={cn(
          "w-full bg-card text-[1.25rem] leading-6.5 text-card-foreground shadow-[inset_0_0_0_1px_var(--input)] outline-hidden transition-shadow duration-120 placeholder:text-muted-foreground focus:shadow-[inset_0_0_0_2px_var(--foreground)] disabled:text-muted-foreground aria-invalid:shadow-[inset_0_0_0_2px_var(--foreground)] forced-colors:border",
          className,
        )}
      />
    </div>
  );
}

export interface SignInMessageProps {
  id: string;
  signIn: SignIn;
}

/** The place under a field. It keeps its height, so nothing moves when a message comes. */
export function SignInMessage({ id, signIn: { errorMessage, statusMessage } }: SignInMessageProps) {
  return (
    <div className="flex min-h-12 items-center gap-2 text-ui-sm">
      {errorMessage !== null && (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4.5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 4l9 16H3zM12 10v4M12 17h.01" />
          </svg>
          <p id={id} role="alert" className="flex-1">
            {errorMessage === invalidEmailMessage
              ? "Enter a valid email address, like name@example.com."
              : errorMessage}
          </p>
        </>
      )}
      {statusMessage !== null && (
        <p role="status" className="text-muted-foreground">
          {statusMessage}
        </p>
      )}
    </div>
  );
}

export interface SignInAgreementProps {
  className?: string;
}

/** What the Learner agrees to by going on. */
export function SignInAgreement({ className }: SignInAgreementProps) {
  return (
    <p className={cn("text-ui-sm text-muted-foreground", className)}>
      By continuing you agree to the{" "}
      <a href="/terms" className={agreementLinkClassName}>
        Terms
      </a>{" "}
      and{" "}
      <a href="/privacy" className={agreementLinkClassName}>
        Privacy Policy
      </a>
      .
    </p>
  );
}

const agreementLinkClassName = "text-foreground underline underline-offset-3";

/** The one main button of a step. It turns quiet while it waits. */
export const signInButtonClassName =
  "flex h-15 shrink-0 items-center justify-center rounded-full bg-primary px-8.5 text-ui-lead font-medium whitespace-nowrap text-primary-foreground transition-[scale] duration-120 ease-settle select-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground active:scale-98 disabled:bg-muted disabled:text-muted-foreground motion-reduce:active:scale-100";
