import { useEffect, useId, useRef, type RefObject } from "react";
import { WarningIcon } from "../../components/warning-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { codeLength, invalidEmailMessage, type SignIn } from "./use-sign-in.ts";

/** The parts of signing in that the sheet of a phone, the dialog and the Settings stage share. */
export interface EmailFieldProps {
  signIn: SignIn;
  /** The id of the `SignInMessage` under it. */
  errorId: string;
  /** Its height, corners, side space and text size. */
  className: string;
  field: RefObject<HTMLInputElement | null>;
}

/** The email address under its label. The focus comes here when the address is not right. */
export function EmailField({ signIn, errorId, className, field }: EmailFieldProps) {
  const { email, busy, errorMessage, changeEmail } = signIn;
  const id = useId();
  const hasError = errorMessage !== null;

  useEffect(() => {
    if (hasError && !busy) field.current?.focus();
  }, [busy, hasError, field]);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <label htmlFor={id} className="text-ui-sm font-medium grand:text-ui-md">
        Email
      </label>
      <input
        ref={field}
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

export interface CodeFieldProps {
  id: string;
  /** The id of the `SignInMessage` under it. */
  errorId: string;
  signIn: SignIn;
}

/**
 * One field for the whole code, so that paste and autofill work, drawn as six places. The ball stands
 * where the next digit goes. A pasted code takes the place of the digits so far. There is no
 * `maxLength`, which would cut an autofilled "482 913" before its digits are picked out. After a wrong code all of it is selected, and typing starts it again.
 */
export function CodeField({
  id,
  errorId,
  signIn: { code, busy, errorMessage, changeCode, pasteCode },
}: CodeFieldProps) {
  const field = useRef<HTMLInputElement>(null);
  const hasError = errorMessage !== null;

  useEffect(() => {
    if (busy) return;
    field.current?.focus();
    if (hasError) field.current?.select();
  }, [busy, hasError]);

  return (
    <div className="group/code relative flex gap-2.5 max-lg:@container max-lg:gap-[min(10px,3%)]">
      <input
        ref={field}
        id={id}
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        required
        disabled={busy}
        value={code}
        onChange={(event) => changeCode(event.target.value)}
        onPaste={(event) => {
          if (pasteCode(event.clipboardData.getData("text"))) event.preventDefault();
        }}
        onSelect={({ currentTarget: { selectionStart, selectionEnd, value }, currentTarget }) => {
          if (selectionStart === selectionEnd && selectionEnd !== value.length) {
            currentTarget.setSelectionRange(value.length, value.length);
          }
        }}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        className="absolute inset-0 z-10 size-full cursor-text opacity-0"
      />
      {places.map((place) => {
        const isNext = place === code.length;
        return (
          <span
            key={place}
            aria-hidden="true"
            data-slot="code-place"
            className={cn(
              "flex h-16 min-w-0 flex-1 basis-0 items-center justify-center border-b-2 border-input text-ui-title font-medium max-lg:text-[min(40px,16cqw)]",
              place < code.length && "border-foreground",
              hasError && "border-b-3 border-foreground",
              isNext &&
                "group-focus-within/code:border-b-3 group-focus-within/code:border-foreground",
              code.length === places.length && "group-focus-within/code:border-b-3",
            )}
          >
            {code[place]}
            {isNext && (
              <span className="hidden size-4 rounded-full bg-foreground group-focus-within/code:block forced-colors:outline-8" />
            )}
          </span>
        );
      })}
    </div>
  );
}

export interface SignInMessageProps {
  id: string;
  signIn: SignIn;
  className?: string;
}

/** The place under a field. It keeps its height, so nothing moves when a message comes. */
export function SignInMessage({
  id,
  signIn: { errorMessage, statusMessage },
  className,
}: SignInMessageProps) {
  return (
    <div className={cn("flex min-h-12 items-center gap-2 text-ui-sm", className)}>
      {errorMessage !== null && (
        <>
          <WarningIcon className="size-4.5 shrink-0" />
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

/** The one main button of a step. It turns quiet while it waits. */
export const signInButtonClassName =
  "flex h-15 shrink-0 items-center justify-center rounded-full bg-primary px-8.5 text-ui-lead font-medium whitespace-nowrap text-primary-foreground transition-[scale] duration-120 ease-settle select-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-foreground active:scale-98 disabled:bg-muted disabled:text-muted-foreground motion-reduce:active:scale-100";

const agreementLinkClassName =
  "text-foreground underline underline-offset-3 transition-opacity duration-120 ease-settle max-lg:active:opacity-60";

const places = Array.from({ length: codeLength }, (_, place) => place);
