import { helpTitle } from "./help-title.ts";
import type { PhraseCard } from "@streetthai/content";
import { lazy, Suspense, useEffect, useRef } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { refreshEntitlementFromServer } from "../../billing/entitlement-sync.ts";
import {
  accessDates,
  formatCalendarDate,
  remainingCalendarDays,
  useLearnerSession,
  useOfflineEntitlement,
  type EntitlementView,
} from "../../billing/use-entitlement.ts";
import { AppShell } from "../../components/app-shell.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { paddleBuyerPortalUrl } from "../../legal/refund.ts";
import type { FocusReturn } from "../../lib/focus-return.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { signInRowDetail } from "../account/sign-in-copy.ts";
import { SignInSteps } from "../account/sign-in-sheet.tsx";
import type { SignIn } from "../account/use-sign-in.ts";
import { useLearner } from "../learner/use-learner-voice.ts";
import type { RemovableOffer } from "./left-progress.ts";
import type { UnclaimedOffer } from "./unclaimed-rows.tsx";
import { PoliteWordRow } from "./polite-word-sheet.tsx";
import { ThemeChoice } from "./theme-choice.tsx";
import {
  SettingsExternalRow,
  SettingsLinkRow,
  SettingsRowContent,
  settingsRowClassName,
} from "./settings-row.tsx";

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
  readonly leftProgress?: RemovableOffer | undefined;
  readonly unclaimed?: UnclaimedOffer | undefined;
}

/**
 * The Settings tab: a plain list of rows that each show their value and open a screen or a sheet. It
 * lists only what exists today: the account, the Learner's access, the polite word, the theme, and help.
 */
export function SettingsView(props: SettingsViewProps) {
  return (
    <AppShell title="Settings" gutter="close">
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
}: SettingsViewProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const access = useOfflineEntitlement(db, clock);
  const { voice } = useLearner(connection);
  const signInRow = useRef<HTMLButtonElement>(null);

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
              detail="Signed in with email"
            />
          )}
        </li>
        {session === null &&
          leftProgress?.toRemove().map((one) => (
            <li key={one.id}>
              <Suspense fallback={<div className="min-h-14" />}>
                <RemoveProgressRow leftProgress={one} device="phone" />
              </Suspense>
            </li>
          ))}
        {session !== null && unclaimed !== undefined && (
          <li>
            <Suspense fallback={null}>
              <UnclaimedRows offer={unclaimed} device="phone" />
            </Suspense>
          </li>
        )}
        <li>
          <AccessRow access={access} now={clock.now()} focusReturn={focusReturn} />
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
        <li className="pt-4.5">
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

const UnclaimedRows = lazy(async () => ({
  default: (await import("./unclaimed-rows.tsx")).UnclaimedRows,
}));

const RemoveProgressRow = lazy(async () => ({
  default: (await import("./remove-progress.tsx")).RemoveProgressRow,
}));

interface AccessRowProps {
  readonly access: EntitlementView;
  readonly now: Date;
  readonly focusReturn: FocusReturn;
}

function AccessRow({ access, now, focusReturn }: AccessRowProps) {
  const { activeUntil, endedAt } = accessDates(access);
  if (activeUntil !== null) {
    const until = formatCalendarDate(activeUntil);
    if (access.status === "subscription") {
      return (
        <SettingsExternalRow
          href={paddleBuyerPortalUrl}
          title="Subscription"
          detail={`Active until ${until}`}
        />
      );
    }
    const daysLeft = remainingCalendarDays(activeUntil, now);
    return (
      <SettingsLinkRow
        to="/settings/pass"
        focusReturn={focusReturn}
        name="access"
        title="Thailand Pass"
        detail={`${daysLeft} ${daysLeft === 1 ? "day" : "days"} left - until ${until}`}
      />
    );
  }
  return endedAt === null ? (
    <SettingsLinkRow
      to="/plans"
      focusReturn={focusReturn}
      name="access"
      title="Free"
      detail="See the Thailand Pass"
    />
  ) : (
    <SettingsLinkRow
      to="/plans"
      focusReturn={focusReturn}
      name="access"
      title="Thailand Pass"
      detail={`Ended on ${formatCalendarDate(endedAt)}`}
    />
  );
}
