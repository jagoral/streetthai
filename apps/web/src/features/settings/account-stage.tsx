import type { StreetThaiDb } from "@streetthai/db";
import { Navigate } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useId, useRef, type RefObject } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { refreshEntitlementFromServer } from "../../billing/entitlement-sync.ts";
import type { LearnerSession } from "../../billing/session-store.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { useStreetThaiDb } from "../../db/use-street-thai-db.ts";
import { supportEmail } from "../../legal/refund.ts";
import { cn } from "../../lib/utils.ts";
import { accountKeeps, desktopSignInCopy, sharedAccountCopy } from "../account/sign-in-copy.ts";
import { SignInDialog } from "../account/sign-in-dialog.tsx";
import {
  EmailField,
  SignInAgreement,
  SignInMessage,
  signInButtonClassName,
} from "../account/sign-in-parts.tsx";
import type { SignIn } from "../account/use-sign-in.ts";
import { browserToLeave, useSignOut } from "./account-screen.tsx";
import type { LeftProgress } from "./left-progress.ts";
import type { UnclaimedOffer } from "./unclaimed-rows.tsx";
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

export interface AccountStageProps extends SettingsListProps {
  /** Signing in, on the same place while nobody is signed in. Without it the page goes to Settings. */
  signIn?: SignIn;
  leftProgress?: LeftProgress | undefined;
  unclaimed?: UnclaimedOffer | undefined;
}

/** The account on a desktop. */
export function AccountStage(props: AccountStageProps) {
  const { signIn: _, leftProgress: _left, unclaimed: _unclaimed, ...list } = props;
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
}: AccountStageProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const title = useRef<HTMLHeadingElement>(null);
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

  if (session !== null) {
    return (
      <>
        <SignedIn title={title} session={session} billingApi={billingApi} db={db} clock={clock} />
        {unclaimed !== undefined && (
          <Suspense fallback={null}>
            <UnclaimedRows offer={unclaimed} device="device" className="mt-6 -ml-3 max-w-190" />
          </Suspense>
        )}
      </>
    );
  }
  if (signIn === undefined) return <Navigate to="/settings" replace />;
  return (
    <>
      <SigningIn title={title} signIn={signIn} />
      {leftProgress?.isThere() === true && (
        <Suspense fallback={null}>
          <RemoveProgressRow
            leftProgress={leftProgress}
            device="device"
            className="mt-9 -ml-3 max-w-190"
          />
        </Suspense>
      )}
    </>
  );
}

const RemoveProgressRow = lazy(async () => ({
  default: (await import("./remove-progress.tsx")).RemoveProgressRow,
}));

const UnclaimedRows = lazy(async () => ({
  default: (await import("./unclaimed-rows.tsx")).UnclaimedRows,
}));

interface SignedInProps {
  title: RefObject<HTMLHeadingElement | null>;
  session: LearnerSession;
  billingApi: BillingApiClient;
  db: StreetThaiDb;
  clock: Clock;
}

function SignedIn({ title, session, billingApi, db, clock }: SignedInProps) {
  const signOutNoteId = useId();
  const leaving = useSignOut(billingApi, db, clock);
  const isShared = browserToLeave(billingApi) !== undefined;
  return (
    <>
      <SettingsTitle title={title}>{session.email}</SettingsTitle>
      <p className={cn(settingsTextClassName, "pt-1.5 text-muted-foreground")}>
        Signed in with email
      </p>
      <p className={cn(settingsTextClassName, "pt-5 snug:pt-6 roomy:pt-7 grand:pt-8")}>
        {isShared ? sharedAccountCopy.device.keeps : accountKeeps.device}
      </p>
      {isShared && (
        <p id={signOutNoteId} className={cn(settingsTextClassName, "pt-3")}>
          {sharedAccountCopy.device.signOut}
        </p>
      )}
      <button
        type="button"
        onClick={leaving.leave}
        aria-busy={leaving.isLeaving}
        aria-describedby={isShared ? signOutNoteId : undefined}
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
      <h3
        className={cn(
          settingsLabelClassName,
          "pt-10 pb-2.5 font-medium text-muted-foreground snug:pt-11 roomy:pt-13 grand:pt-15 [@media(height<43.75rem)]:pt-6",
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
      {isShared && (
        <p className={cn(settingsLabelClassName, "max-w-190 pt-4 text-muted-foreground")}>
          {sharedAccountCopy.device.deletion}
        </p>
      )}
    </>
  );
}

interface SigningInProps {
  title: RefObject<HTMLHeadingElement | null>;
  signIn: SignIn;
}

/** The email on the stage. The code is asked for in a dialog over it. */
function SigningIn({ title, signIn }: SigningInProps) {
  const email = useRef<HTMLInputElement>(null);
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
