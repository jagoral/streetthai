import { Dialog } from "@base-ui/react/dialog";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { appErrorCopy } from "../../components/app-error-view.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { CloseIcon } from "../../components/close-icon.tsx";
import { ModalBackdrop } from "../../components/ui/modal-backdrop.tsx";
import { cn } from "../../lib/utils.ts";
import { desktopSignInCopy, type SignInReason } from "./sign-in-copy.ts";
import {
  CodeField,
  EmailField,
  SignInAgreement,
  SignInMessage,
  signInButtonClassName,
} from "./sign-in-parts.tsx";
import { codeLength, type SignIn } from "./use-sign-in.ts";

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
        <ModalBackdrop />
        <Dialog.Popup
          ref={popup}
          initialFocus={() => popup.current?.querySelector("input") ?? true}
          {...(finalFocus === undefined ? {} : { finalFocus })}
          className="fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-124 flex-col overflow-y-auto overscroll-contain rounded-[1.9375rem] bg-popover pt-5 pb-7 text-popover-foreground shadow-[0_-16px_48px_#112d4e29] transition-[opacity,scale] duration-200 ease-settle data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0 starting:scale-97 starting:opacity-0 dark:shadow-[inset_0_1px_0_#ffffff24,0_-20px_60px_#000000a6] forced-colors:border"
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
        <SignInMessage id={errorId} signIn={signIn} className="py-3" />
        <button
          type="submit"
          disabled={busy || signIn.code.length < codeLength}
          aria-busy={busy}
          className={signInButtonClassName}
        >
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
