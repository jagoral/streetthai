import { Dialog } from "@base-ui/react/dialog";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { appErrorCopy } from "../../components/app-error-view.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { CloseIcon } from "../../components/close-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { desktopSignInCopy, type SignInReason } from "./sign-in-copy.ts";
import {
  EmailField,
  SignInAgreement,
  SignInMessage,
  signInButtonClassName,
} from "./sign-in-parts.tsx";
import type { SignIn } from "./use-sign-in.ts";

export interface SignInDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly reason: SignInReason;
  readonly signIn: SignIn;
  /** Takes the focus when the dialog closes, instead of what opened it. */
  readonly finalFocus?: RefObject<HTMLElement | null> | undefined;
}

/** Signing in on a desktop: a dialog over the window the Learner came from. */
export function SignInDialog({
  open,
  onOpenChange,
  reason,
  signIn,
  finalFocus,
}: SignInDialogProps) {
  const { step } = signIn;
  const email = useRef<HTMLInputElement>(null);
  const lastStep = useRef(step);

  useEffect(() => {
    if (open && step === "email" && lastStep.current === "code") email.current?.focus();
    lastStep.current = step;
  }, [open, step]);

  return (
    <DialogFrame open={open} onOpenChange={onOpenChange} finalFocus={finalFocus}>
      {step === "email" ? (
        <EmailStep reason={reason} signIn={signIn} field={email} />
      ) : (
        <CodeStep signIn={signIn} />
      )}
    </DialogFrame>
  );
}

export type SignInFailedDialogProps = Pick<SignInDialogProps, "open" | "onOpenChange">;

/** Stands in for `SignInDialog` when signing in cannot start, as when the browser blocks storage. */
export function SignInFailedDialog({ open, onOpenChange }: SignInFailedDialogProps) {
  return (
    <DialogFrame open={open} onOpenChange={onOpenChange}>
      <DialogHeader title={appErrorCopy.title} />
      <Dialog.Description role="alert" className="px-8 pb-1 text-ui-lead text-muted-foreground">
        {appErrorCopy.message}
      </Dialog.Description>
    </DialogFrame>
  );
}

interface DialogFrameProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocus?: RefObject<HTMLElement | null> | undefined;
  children: ReactNode;
}

function DialogFrame({ open, onOpenChange, finalFocus, children }: DialogFrameProps) {
  const popup = useRef<HTMLDivElement>(null);
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-overlay transition-opacity duration-200 ease-settle data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          ref={popup}
          initialFocus={() => popup.current?.querySelector("input") ?? true}
          {...(finalFocus === undefined ? {} : { finalFocus })}
          className="fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-124 flex-col overflow-y-auto overscroll-contain rounded-[1.9375rem] bg-popover pt-5 pb-7 text-popover-foreground shadow-[0_-16px_48px_#112d4e29] transition-[opacity,scale] duration-200 ease-settle data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 dark:shadow-[inset_0_1px_0_#ffffff24,0_-20px_60px_#000000a6] forced-colors:border"
        >
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface DialogHeaderProps {
  back?: ReactNode;
  title: string;
}

function DialogHeader({ back, title }: DialogHeaderProps) {
  return (
    <div
      className={cn(
        "flex min-h-12 shrink-0 items-center gap-1 pr-3.5 pb-1",
        back === undefined ? "pl-8" : "pl-3.5",
      )}
    >
      {back}
      <Dialog.Title className="flex-1 text-ui-heading">{title}</Dialog.Title>
      <Dialog.Close aria-label="Close sign in" className={iconButtonClassName}>
        <CloseIcon className="size-5.5" />
      </Dialog.Close>
    </div>
  );
}

const iconButtonClassName =
  "flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-120 hover:bg-muted disabled:text-muted-foreground";

const formClassName = "flex flex-col px-8 pb-1";

interface EmailStepProps {
  reason: SignInReason;
  signIn: SignIn;
  field: RefObject<HTMLInputElement | null>;
}

function EmailStep({ reason, signIn, field }: EmailStepProps) {
  const errorId = useId();
  const copy = desktopSignInCopy[reason];
  return (
    <>
      <DialogHeader title={copy.title} />
      <form onSubmit={signIn.sendCode} noValidate className={formClassName}>
        <Dialog.Description className="pb-6 text-ui-lead text-muted-foreground">
          {copy.description}
        </Dialog.Description>
        <EmailField
          field={field}
          signIn={signIn}
          errorId={errorId}
          className="h-16 rounded-[1.3125rem] px-4.5"
        />
        <SignInMessage id={errorId} signIn={signIn} />
        <button
          type="submit"
          disabled={signIn.busy}
          aria-busy={signIn.busy}
          className={signInButtonClassName}
        >
          {signIn.busy ? "Sending code..." : "Send 6-digit code"}
        </button>
        <SignInAgreement className="pt-4 text-center" />
      </form>
    </>
  );
}

interface CodeStepProps {
  signIn: SignIn;
}

function CodeStep({ signIn }: CodeStepProps) {
  const { email, busy } = signIn;
  const codeId = useId();
  const errorId = useId();
  return (
    <>
      <DialogHeader
        title="Check your inbox"
        back={
          <button
            type="button"
            aria-label="Back to email"
            disabled={busy}
            onClick={signIn.backToEmail}
            className={iconButtonClassName}
          >
            <Chevron direction="back" className="size-5.5" />
          </button>
        }
      />
      <form onSubmit={signIn.verifyCode} noValidate className={formClassName}>
        <Dialog.Description className="text-ui-lead text-muted-foreground">
          We sent a 6-digit code to
        </Dialog.Description>
        <div className="flex items-center gap-3 pb-3">
          <strong className="min-w-0 py-1.5 text-ui-lead font-medium wrap-anywhere">{email}</strong>
          <button
            type="button"
            disabled={busy}
            onClick={signIn.backToEmail}
            className="min-h-11 shrink-0 text-ui-lead font-medium underline underline-offset-4"
          >
            Change
          </button>
        </div>
        <label htmlFor={codeId} className="text-ui-sm font-medium">
          6-digit code
        </label>
        <CodeField id={codeId} errorId={errorId} signIn={signIn} />
        <SignInMessage id={errorId} signIn={signIn} />
        <button type="submit" disabled={busy} aria-busy={busy} className={signInButtonClassName}>
          {busy ? "Signing in..." : "Continue"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={signIn.resendCode}
          className="mt-2 min-h-11 self-center rounded-full px-4 text-ui-note font-medium disabled:text-muted-foreground"
        >
          Resend code
        </button>
      </form>
    </>
  );
}

interface CodeFieldProps {
  id: string;
  errorId: string;
  signIn: SignIn;
}

/**
 * One field for the whole code, so that paste and autofill work, drawn as six places. The ball stands
 * where the next digit goes. After a wrong code all of it is selected, and typing starts it again.
 */
function CodeField({
  id,
  errorId,
  signIn: { code, busy, errorMessage, changeCode },
}: CodeFieldProps) {
  const field = useRef<HTMLInputElement>(null);
  const hasError = errorMessage !== null;

  useEffect(() => {
    if (busy) return;
    field.current?.focus();
    if (hasError) field.current?.select();
  }, [busy, hasError]);

  return (
    <div className="group/code relative flex gap-2.5">
      <input
        ref={field}
        id={id}
        name="code"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        required
        disabled={busy}
        value={code}
        onChange={(event) => changeCode(event.target.value)}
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
              "flex h-16 flex-1 basis-0 items-center justify-center border-b-2 border-input text-ui-title font-medium",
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

const places = [0, 1, 2, 3, 4, 5] as const;
