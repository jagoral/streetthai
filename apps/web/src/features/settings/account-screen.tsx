import type { StreetThaiDb } from "@streetthai/db";
import { Navigate } from "@tanstack/react-router";
import { Suspense, useState } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { actionClassName } from "../../components/action-class.ts";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { supportEmail } from "../../legal/refund.ts";
import { areaKey } from "../../lib/area.ts";
import { leaveArea, type SharedBrowser } from "../../lib/area-owners.ts";
import { noteSignOut } from "../../lib/signed-out.ts";
import { isPaying, PaymentOpenError } from "../../lib/payment-hold.ts";
import { cn } from "../../lib/utils.ts";
import { accountCopy } from "../account/sign-in-copy.ts";
import { SettingsExternalRow, SettingsLegalRow } from "./settings-row.tsx";
import { SettingsScreen } from "./settings-screen.tsx";

export interface AccountScreenProps {
  connection: DbConnection;
  billingApi: BillingApiClient;
  clock: Clock;
  /** Whether this device cannot read the saved phrases, so that nothing reaches the account. */
  cannotReadSaved?: boolean;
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

function Account({ connection, billingApi, clock, cannotReadSaved = false }: AccountScreenProps) {
  const { db } = useStreetThaiDb(connection);
  const session = useLearnerSession(billingApi.session);
  const leaving = useSignOut(billingApi, db, clock);
  if (session === null) return leaving.isLoadingAnew ? null : <Navigate to="/settings" replace />;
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
            aria-describedby={signOutNoteId}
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
      <p className="pt-6">
        {cannotReadSaved ? accountCopy.phone.cannotRead : accountCopy.phone.keeps}
      </p>
      <div id={signOutNoteId}>
        <p className="pt-3">{accountCopy.phone.signOut}</p>
        <p className="pt-3">{accountCopy.phone.staysHere}</p>
      </div>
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
      <p className="pt-1 text-ui-sm text-muted-foreground">{accountCopy.phone.deletion}</p>
    </SettingsScreen>
  );
}

/** The browser whose area a sign-out leaves, so that this device starts empty. */
export function browserToLeave({
  sharedBrowser,
}: Pick<BillingApiClient, "sharedBrowser">): SharedBrowser | undefined {
  return sharedBrowser?.sendLast === undefined ? undefined : sharedBrowser;
}

/**
 * Signs out at once, and tells the server without waiting for it. In a shared browser it first sends what the account
 * does not have, for a few seconds at most, and the next person starts empty: the app loads anew in another area. Then
 * it answers `true`. While a payment is open in any tab it rejects with a `PaymentOpenError` and changes nothing,
 * because that tab could no longer see whether the payment went through. It also rejects when the browser refuses to write,
 * because the next person would then see the progress. The browser ends this when the tab is closed
 * or gone.
 */
export async function signOut(
  billingApi: BillingApiClient,
  db: StreetThaiDb,
  clock: Clock,
): Promise<boolean> {
  if (await isPaying().catch(() => false)) throw new PaymentOpenError();
  const { session } = billingApi;
  const sharedBrowser = browserToLeave(billingApi);
  const signedIn = session.read();
  if (sharedBrowser !== undefined && signedIn !== null) {
    const isAllSent = await sharedBrowser.sendLast?.().catch(() => false);
    await leaveArea(sharedBrowser, signedIn);
    noteSignOut(sharedBrowser.openAll().getItem(areaKey) ?? "", isAllSent === true);
    void runBestEffort(() => billingApi.signOut(signedIn));
    sharedBrowser.loadAnew("/");
    return true;
  }
  const request = runBestEffort(() => billingApi.signOut());
  session.write(null);
  await runBestEffort(() => db.clearEntitlement(clock.now()));
  await request;
  return false;
}

/** The words on the button, and what a tap does. A second tap while it runs does nothing. */
export function useSignOut(billingApi: BillingApiClient, db: StreetThaiDb, clock: Clock) {
  const [isLeaving, setLeaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  return {
    isLeaving,
    /** Why the last tap did not sign out. */
    problem,
    /** The app is about to load anew. Until then no page may lead elsewhere, because WebKit gives up the load for that. */
    isLoadingAnew: isLeaving && browserToLeave(billingApi) !== undefined,
    words: isLeaving ? "Signing out..." : "Sign out",
    leave() {
      if (isLeaving) return;
      setLeaving(true);
      setProblem(undefined);
      void signOut(billingApi, db, clock)
        .then((isLoadingAnew) => {
          if (!isLoadingAnew) setLeaving(false);
        })
        .catch((error: unknown) => {
          setProblem(error instanceof PaymentOpenError ? paymentIsOpen : stillSignedIn);
          setLeaving(false);
        });
    },
  };
}

const stillSignedIn = "Signing out did not work, so you are still signed in. Please try again.";

const paymentIsOpen =
  "A payment is open in another tab. Finish it or close it first, and then sign out here.";

async function runBestEffort<T>(operation: () => Promise<T> | T): Promise<void> {
  try {
    await operation();
  } catch {
    return;
  }
}
