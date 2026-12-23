import type { PhraseCard, Voice } from "@streetthai/content";
import type { StreetThaiDb } from "@streetthai/db";
import { Suspense, useCallback, useEffect, useState, useSyncExternalStore } from "react";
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
import { SignInSheet } from "../account/sign-in-sheet.tsx";
import { voiceForPoliteParticle } from "../learner/use-learner-voice.ts";
import { PoliteWordRow } from "./polite-word-sheet.tsx";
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
}

/**
 * The Settings tab: a plain list of rows that each show their value and open a screen or a sheet. It
 * lists only what exists today: the account, the Learner's access, the polite word, and help.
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
}: SettingsViewProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const access = useOfflineEntitlement(db, clock);
  const politeVoice = useSavedPoliteVoice(db);
  const [signInOpen, setSignInOpen] = useState(false);

  useEffect(() => {
    void refreshEntitlementFromServer(billingApi, db, clock);
  }, [billingApi, db, clock]);

  return (
    <>
      <ul className="-mx-3 flex flex-col">
        <li>
          {session === null ? (
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className={settingsRowClassName}
            >
              <SettingsRowContent title="Sign in" detail="Your progress is only on this phone" />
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
        <li>
          <AccessRow access={access} now={clock.now()} focusReturn={focusReturn} />
        </li>
        <li className="flex flex-col pt-4.5">
          <PoliteWordRow
            db={db}
            audio={audio}
            saved={politeVoice}
            sample={sample}
            motion={motion}
          />
        </li>
        <li className="pt-4.5">
          <SettingsLinkRow
            to="/settings/help"
            focusReturn={focusReturn}
            name="help"
            title="Help and legal"
          />
        </li>
      </ul>
      <SignInSheet
        open={signInOpen}
        onOpenChange={setSignInOpen}
        reason="settings"
        billingApi={billingApi}
        db={db}
        clock={clock}
        onSignedIn={() => {}}
      />
    </>
  );
}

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

function useSavedPoliteVoice(db: StreetThaiDb): Voice | undefined {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = db.learnerSettings.subscribeChanges(onChange);
      return () => subscription.unsubscribe();
    },
    [db],
  );
  const read = useCallback(() => {
    const particle = db.politeParticle();
    return particle === undefined ? undefined : voiceForPoliteParticle(particle);
  }, [db]);
  return useSyncExternalStore(subscribe, read, read);
}
