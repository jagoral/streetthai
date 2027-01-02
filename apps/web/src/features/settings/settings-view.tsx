import { helpTitle } from "./help-title.ts";
import type { PhraseCard } from "@streetthai/content";
import { lazy, Suspense, useEffect, useRef, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { refreshEntitlementFromServer } from "../../billing/entitlement-sync.ts";
import { useLearnerSession, useOfflineEntitlement } from "../../billing/use-entitlement.ts";
import { AppShell } from "../../components/app-shell.tsx";
import { ToThePlaces } from "../../components/to-the-places.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { signInRowDetail } from "../account/sign-in-copy.ts";
import { SignInSteps } from "../account/sign-in-sheet.tsx";
import type { SignIn } from "../account/use-sign-in.ts";
import { useLearner } from "../learner/use-learner-voice.ts";
import type { SettingsProgress } from "./left-progress.ts";
import type { UnclaimedOffer } from "./unclaimed-row.tsx";
import { signedInDetail, useProgressHere } from "./use-progress-here.ts";
import { PoliteWordRow } from "./polite-word-sheet.tsx";
import { accessRow } from "./access-row.ts";
import { ThemeChoice } from "./theme-choice.tsx";
import { SettingsLinkRow, SettingsRowContent, settingsRowClassName } from "./settings-row.tsx";

export interface SettingsViewProps {
  readonly connection: DbConnection;
  readonly billingApi: BillingApiClient;
  readonly clock: Clock;
  readonly audio: AudioPlayer;
  readonly focusReturn: FocusReturn;
  /** The phrase that the polite word choices say. */
  readonly sample: PhraseCard | undefined;
  readonly motion?: RideMotion | undefined;
  readonly signIn: SignIn;
  readonly isSignInOpen: boolean;
  readonly onSignInOpenChange: (open: boolean) => void;
  readonly leftProgress?: SettingsProgress | undefined;
  readonly unclaimed?: UnclaimedOffer | undefined;
  /** The row that brings the days of a copy back. */
  readonly copy?: ReactNode;
}

/**
 * The Settings tab: a plain list of rows that each show their value and open a screen or a sheet. It
 * lists only what exists today: the account, the Learner's access, the polite word, the theme, and help.
 */
export function SettingsView(props: SettingsViewProps) {
  return (
    <AppShell title="Settings" gutter="close" back={<ToThePlaces className="-ml-3" />}>
      <Suspense fallback={null}>
        <SettingsRows {...props} />
      </Suspense>
    </AppShell>
  );
}

function SettingsRows({
  connection,
  billingApi,
  clock,
  audio,
  focusReturn,
  sample,
  motion,
  signIn,
  isSignInOpen,
  onSignInOpenChange,
  leftProgress,
  unclaimed,
  copy,
}: SettingsViewProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const access = useOfflineEntitlement(db, clock);
  const { voice } = useLearner(connection);
  const signInRow = useRef<HTMLButtonElement>(null);
  const here = useProgressHere(leftProgress, session?.token);

  useEffect(() => {
    void refreshEntitlementFromServer(billingApi, db, clock);
  }, [billingApi, db, clock]);

  return (
    <>
      <ul className="-mx-3 flex flex-col pt-1.5">
        <li>
          {session === null ? (
            <button
              ref={signInRow}
              type="button"
              onClick={() => onSignInOpenChange(true)}
              className={settingsRowClassName}
            >
              <SettingsRowContent title="Sign in" detail={signInRowDetail} />
            </button>
          ) : (
            <SettingsLinkRow
              to="/settings/account"
              focusReturn={focusReturn}
              name="account"
              title={session.email}
              detail={signedInDetail(here)}
            />
          )}
        </li>
        <li>
          <Suspense fallback={null}>
            <AlsoHere
              key={session?.token}
              isSignedIn={session !== null}
              left={leftProgress}
              unclaimed={unclaimed}
              others={here.others}
              ofNobody={here.ofNobody}
              device="phone"
              onSignIn={() => {
                onSignInOpenChange(true);
                return null;
              }}
              className="pt-3.5 pb-8"
            />
          </Suspense>
        </li>
        <li>
          <SettingsLinkRow
            focusReturn={focusReturn}
            name="access"
            {...accessRow(access, clock.now())}
          />
        </li>
        <li className="flex flex-col pt-4.5">
          <PoliteWordRow
            audio={audio}
            chosen={voice}
            onChoose={connection.learner.choose}
            sample={sample}
            motion={motion}
          />
        </li>
        <li>
          <ThemeChoice
            device="phone"
            className="min-h-14 py-2.5 pr-4.5 pl-3 text-ui-lead"
            detailClassName="mt-0.5"
          />
        </li>
        {copy !== undefined && <li className="pt-4.5">{copy}</li>}
        <li className={copy === undefined ? "pt-4.5" : undefined}>
          <SettingsLinkRow
            to="/settings/help"
            focusReturn={focusReturn}
            name="help"
            title={helpTitle}
          />
        </li>
      </ul>
      <SignInSteps
        open={isSignInOpen || signIn.step === "code"}
        onOpenChange={onSignInOpenChange}
        reason="settings"
        signIn={signIn}
        finalFocus={signInRow}
      />
    </>
  );
}

const AlsoHere = lazy(async () => ({ default: (await import("./also-here.tsx")).AlsoHere }));
