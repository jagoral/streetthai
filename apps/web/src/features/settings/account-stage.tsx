import { Navigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { refreshEntitlementFromServer } from "../../billing/entitlement-sync.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { useStreetThaiDb } from "../../db/use-street-thai-db.ts";
import { supportEmail } from "../../legal/refund.ts";
import { cn } from "../../lib/utils.ts";
import { accountCopy, desktopSignInCopy } from "../account/sign-in-copy.ts";
import { SignInDialog } from "../account/sign-in-dialog.tsx";
import {
  EmailField,
  SignInAgreement,
  SignInMessage,
  signInButtonClassName,
} from "../account/sign-in-parts.tsx";
import type { SignIn } from "../account/use-sign-in.ts";
import { useSignOut } from "./account-screen.tsx";
import type { SettingsProgress } from "./left-progress.ts";
import type { UnclaimedOffer } from "./unclaimed-row.tsx";
import { SettingsDesktop, type SettingsListProps } from "./settings-desktop.tsx";
import {
  ExternalCard,
  LegalCard,
  SettingsTitle,
  WaysOn,
  settingsButtonClassName,
  settingsLabelClassName,
  settingsTextClassName,
} from "./settings-stage.tsx";
import { signedInDetail, useProgressHere } from "./use-progress-here.ts";

export interface AccountStageProps extends SettingsListProps {
  /** Signing in, on the same place while nobody is signed in. Without it the page goes to Settings. */
  signIn?: SignIn;
  leftProgress?: SettingsProgress | undefined;
  unclaimed?: UnclaimedOffer | undefined;
  /** Whether this device cannot read the saved phrases, so that nothing reaches the account. */
  cannotReadSaved?: boolean;
  /** The row that brings the days of a copy back. */
  copy?: ReactNode;
}

/** The account on a desktop. */
export function AccountStage(props: AccountStageProps) {
  const {
    signIn: _,
    leftProgress: _left,
    unclaimed: _unclaimed,
    cannotReadSaved: _cannotReadSaved,
    copy: _copy,
    ...list
  } = props;
  return (
    <SettingsDesktop open="account" {...list}>
      <Account {...props} />
    </SettingsDesktop>
  );
}

function Account({
  connection,
  billingApi,
  clock,
  signIn,
  leftProgress,
  unclaimed,
  cannotReadSaved = false,
  copy,
}: AccountStageProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const leaving = useSignOut(billingApi, db, clock);
  const title = useRef<HTMLHeadingElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const here = useProgressHere(leftProgress, session?.token);
  const isSignedIn = session !== null;
  const wasSignedIn = useRef(isSignedIn);

  useEffect(() => {
    void refreshEntitlementFromServer(billingApi, db, clock);
  }, [billingApi, db, clock]);

  useEffect(() => {
    if (wasSignedIn.current === isSignedIn) return;
    wasSignedIn.current = isSignedIn;
    if (document.activeElement === document.body) title.current?.focus({ preventScroll: true });
  }, [isSignedIn]);

  const alsoHere = (
    <Suspense fallback={null}>
      <AlsoHere
        key={session?.token}
        isSignedIn={isSignedIn}
        left={leftProgress}
        unclaimed={unclaimed}
        others={here.others}
        ofNobody={here.ofNobody}
        device="device"
        onSignIn={() => emailField.current}
        className="mt-6 -ml-3 max-w-190"
      />
    </Suspense>
  );
  if (session !== null) {
    return (
      <SignedIn
        title={title}
        session={session}
        detail={signedInDetail(here)}
        leaving={leaving}
        cannotReadSaved={cannotReadSaved}
      >
        {alsoHere}
        {copy !== undefined && <div className="mt-4 -ml-3 max-w-120">{copy}</div>}
      </SignedIn>
    );
  }
  if (leaving.isLoadingAnew) return null;
  if (signIn === undefined) return <Navigate to="/settings" replace />;
  return (
    <>
      <SigningIn title={title} email={emailField} signIn={signIn} />
      {alsoHere}
      {copy !== undefined && <div className="mt-6 -ml-3 max-w-120">{copy}</div>}
    </>
  );
}

const AlsoHere = lazy(async () => ({ default: (await import("./also-here.tsx")).AlsoHere }));

interface SignedInProps {
  title: RefObject<HTMLHeadingElement | null>;
  session: LearnerSession;
  /** Whether everything of theirs is in the account. */
  detail: string;
  leaving: ReturnType<typeof useSignOut>;
  cannotReadSaved: boolean;
  /** Stands before the rights, where it is seen without a scroll. */
  children: ReactNode;
}

function SignedIn({ title, session, detail, leaving, cannotReadSaved, children }: SignedInProps) {
  const signOutNoteId = useId();
  return (
    <>
      <SettingsTitle title={title}>{session.email}</SettingsTitle>
      <p className={cn(settingsTextClassName, "pt-1.5 text-muted-foreground")}>{detail}</p>
      <p className={cn(settingsTextClassName, "pt-5 snug:pt-6 roomy:pt-7 grand:pt-8")}>
        {cannotReadSaved ? accountCopy.device.cannotRead : accountCopy.device.keeps}
      </p>
      <div id={signOutNoteId}>
        <p className={cn(settingsTextClassName, "pt-3")}>{accountCopy.device.signOut}</p>
        <p className={cn(settingsTextClassName, "pt-3 [@media(height<49rem)]:pt-0")}>
          {accountCopy.device.staysHere}
        </p>
      </div>
      <button
        type="button"
        onClick={leaving.leave}
        aria-busy={leaving.isLeaving}
        aria-describedby={signOutNoteId}
        className={cn(
          settingsButtonClassName,
          "mt-6 h-13 self-start bg-secondary text-ui-lead text-secondary-foreground roomy:mt-7 grand:mt-8",
        )}
      >
        {leaving.words}
      </button>
      {leaving.problem !== undefined && (
        <p role="alert" className={cn(settingsTextClassName, "pt-4")}>
          {leaving.problem}
        </p>
      )}
      {children}
      <h3
        className={cn(
          settingsLabelClassName,
          "pt-10 pb-2.5 font-medium text-muted-foreground snug:pt-11 roomy:pt-13 grand:pt-15 [@media(height<49rem)]:pt-5",
        )}
      >
        Your rights
      </h3>
      <WaysOn>
        <LegalCard
          page="refund"
          title="Withdraw from contract"
          detail="Opens Refunds, where the steps are"
        />
        <ExternalCard
          href={`mailto:${supportEmail}`}
          title="Delete Account & Data"
          detail={`Email ${supportEmail}`}
        />
      </WaysOn>
      <p
        className={cn(
          settingsLabelClassName,
          "max-w-190 pt-4 text-muted-foreground [@media(height<49rem)]:pt-2",
        )}
      >
        {accountCopy.device.deletion}
      </p>
    </>
  );
}

interface SigningInProps {
  title: RefObject<HTMLHeadingElement | null>;
  email: RefObject<HTMLInputElement | null>;
  signIn: SignIn;
}

/** The email on the stage. The code is asked for in a dialog over it. */
function SigningIn({ title, email, signIn }: SigningInProps) {
  const errorId = useId();
  const { title: heading, description } = desktopSignInCopy.settings;

  return (
    <>
      <SettingsTitle title={title}>{heading}</SettingsTitle>
      <p className={cn(settingsTextClassName, "pt-1.5 text-muted-foreground")}>{description}</p>
      <form
        onSubmit={signIn.sendCode}
        noValidate
        className="w-full max-w-190 pt-9 snug:pt-10 roomy:pt-11 grand:pt-12"
      >
        <div className="flex items-end gap-3">
          <EmailField
            field={email}
            signIn={signIn}
            errorId={errorId}
            className="h-15 rounded-[1.25rem] px-4.5 snug:h-16 snug:rounded-[1.3125rem] roomy:h-17 roomy:rounded-[1.375rem] grand:h-18 grand:rounded-3xl grand:px-5.5"
          />
          <button
            type="submit"
            disabled={signIn.busy}
            aria-busy={signIn.busy}
            className={cn(signInButtonClassName, "w-58 snug:h-16 roomy:h-17 grand:h-18")}
          >
            {signIn.busy ? "Sending code..." : "Send 6-digit code"}
          </button>
        </div>
        {signIn.step === "email" && signIn.errorMessage !== null ? (
          <SignInMessage id={errorId} signIn={signIn} />
        ) : (
          <div className="h-4" />
        )}
        <SignInAgreement className={settingsLabelClassName} />
      </form>
      <SignInDialog
        open={signIn.step === "code"}
        onOpenChange={(open) => {
          if (!open) signIn.reset();
        }}
        reason="settings"
        signIn={signIn}
        finalFocus={email}
      />
    </>
  );
}
