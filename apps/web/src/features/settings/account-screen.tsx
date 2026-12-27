import type { StreetThaiDb } from "@streetthai/db";
import { Navigate } from "@tanstack/react-router";
import { Suspense, useState } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { actionClassName } from "../../components/action-class.ts";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { supportEmail } from "../../legal/refund.ts";
import { leaveArea, type SharedBrowser } from "../../lib/area-owners.ts";
import { isPaying, PaymentOpenError } from "../../lib/payment-hold.ts";
import { cn } from "../../lib/utils.ts";
import { accountKeeps, sharedAccountCopy } from "../account/sign-in-copy.ts";
import { SettingsExternalRow, SettingsLegalRow } from "./settings-row.tsx";
import { SettingsScreen } from "./settings-screen.tsx";

export interface AccountScreenProps {
  connection: DbConnection;
  billingApi: BillingApiClient;
  clock: Clock;
}

/**
 * The Learner's account: the email, the rights that go with it, and Sign out. It
 * goes back to Settings when nobody is signed in.
 */
export function AccountScreen(props: AccountScreenProps) {
  return (
    <Suspense fallback={<SettingsScreen slot="settings-account">{null}</SettingsScreen>}>
      <Account {...props} />
    </Suspense>
  );
}

const signOutNoteId = "sign-out-note";

function Account({ connection, billingApi, clock }: AccountScreenProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const leaving = useSignOut(billingApi, db, clock);
  if (session === null) return <Navigate to="/settings" replace />;
  const isShared = browserToLeave(billingApi) !== undefined;

  return (
    <SettingsScreen
      slot="settings-account"
      action={
        <>
          {leaving.problem !== undefined && (
            <p role="alert" className="pb-4 text-ui-md">
              {leaving.problem}
            </p>
          )}
          <button
            type="button"
            onClick={leaving.leave}
            aria-busy={leaving.isLeaving}
            aria-describedby={isShared ? signOutNoteId : undefined}
            className={cn(actionClassName, "bg-secondary text-secondary-foreground")}
          >
            {leaving.words}
          </button>
        </>
      }
    >
      <h1 tabIndex={-1} className="pt-4 text-ui-xl outline-none">
        {session.email}
      </h1>
      <p className="pt-1.5 text-muted-foreground">Signed in with email</p>
      <p className="pt-6">{isShared ? sharedAccountCopy.phone.keeps : accountKeeps.phone}</p>
      {isShared && (
        <p id={signOutNoteId} className="pt-3">
          {sharedAccountCopy.phone.signOut}
        </p>
      )}
      <h2 className="pt-13 pb-1 text-ui-sm font-medium text-muted-foreground">Your rights</h2>
      <div className="-mx-3">
        <SettingsLegalRow
          page="refund"
          title="Withdraw from contract"
          detail="Opens Refunds, where the steps are"
        />
        <SettingsExternalRow
          href={`mailto:${supportEmail}`}
          title="Delete Account & Data"
          detail={`Email ${supportEmail}`}
        />
      </div>
      {isShared && (
        <p className="pt-1 text-ui-sm text-muted-foreground">{sharedAccountCopy.phone.deletion}</p>
      )}
    </SettingsScreen>
  );
}

/** The browser whose area a sign-out leaves, so that this device starts empty. The words about it are shown only then. */
export function browserToLeave({
  sharedBrowser,
}: Pick<BillingApiClient, "sharedBrowser">): SharedBrowser | undefined {
  return sharedBrowser?.sendLast === undefined ? undefined : sharedBrowser;
}

/**
 * Signs out at once, and tells the server without waiting for it. In a shared browser it first sends what the account
 * does not have, for a few seconds at most, and the next person starts empty: the app loads anew in another area.
 * While a payment is open in any tab it rejects with a `PaymentOpenError` and changes nothing, because that tab could
 * no longer see whether the payment went through. The browser ends this when the tab is closed or gone.
 */
export async function signOut(
  billingApi: BillingApiClient,
  db: StreetThaiDb,
  clock: Clock,
): Promise<void> {
  if (await isPaying().catch(() => false)) throw new PaymentOpenError();
  const { session } = billingApi;
  const sharedBrowser = browserToLeave(billingApi);
  const signedIn = session.read();
  if (sharedBrowser !== undefined && signedIn !== null) {
    await runBestEffort(() => sharedBrowser.sendLast?.());
    await runBestEffort(() => leaveArea(sharedBrowser, signedIn));
    void runBestEffort(() => billingApi.signOut());
    sharedBrowser.loadAnew("/");
    return;
  }
  const request = runBestEffort(() => billingApi.signOut());
  session.write(null);
  await runBestEffort(() => db.clearEntitlement(clock.now()));
  await request;
}

/** The words on the button, and what a tap does. A second tap while it runs does nothing. */
export function useSignOut(billingApi: BillingApiClient, db: StreetThaiDb, clock: Clock) {
  const [isLeaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  return {
    isLeaving,
    /** Why the last tap did not sign out. */
    problem,
    words: isLeaving ? "Signing out..." : "Sign out",
    leave() {
      if (isLeaving) return;
      setLeaving(true);
      setProblem(undefined);
      void signOut(billingApi, db, clock)
        .catch(() => setProblem(paymentIsOpen))
        .finally(() => setLeaving(false));
    },
  };
}

const paymentIsOpen =
  "A payment is open in another tab. Finish it or close it first, and then sign out here.";

async function runBestEffort<T>(operation: () => Promise<T> | T): Promise<void> {
  try {
    await operation();
  } catch {
    return;
  }
}
