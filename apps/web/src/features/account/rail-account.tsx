import { Link } from "@tanstack/react-router";
import { Suspense, useState } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { NavGlyph } from "../../components/nav-items.tsx";
import { RailPill, railItemClassName } from "../../components/side-rail.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { SignInSheet } from "./sign-in-sheet.tsx";

export interface RailAccountProps {
  readonly connection: DbConnection;
  readonly billingApi: BillingApiClient;
  readonly clock: Clock;
}

/** The foot of the rail: signs in without leaving the screen, or opens the account. */
export function RailAccount({ connection, billingApi, clock }: RailAccountProps) {
  const session = useLearnerSession(billingApi.session);
  const [signIn, setSignIn] = useState<"never" | "open" | "closed">("never");

  return (
    <>
      {session === null ? (
        <button type="button" onClick={() => setSignIn("open")} className={railItemClassName}>
          <PersonIcon />
          Sign in
        </button>
      ) : (
        <Link to="/settings/account" activeProps={{}} className={railItemClassName}>
          <PersonIcon />
          Account
        </Link>
      )}
      {signIn !== "never" && (
        <Suspense fallback={null}>
          <RailSignIn
            connection={connection}
            billingApi={billingApi}
            clock={clock}
            open={signIn === "open"}
            onOpenChange={(open) => setSignIn(open ? "open" : "closed")}
          />
        </Suspense>
      )}
    </>
  );
}

interface RailSignInProps extends RailAccountProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

function RailSignIn({ connection, billingApi, clock, open, onOpenChange }: RailSignInProps) {
  const { db } = useStreetThaiDb(connection);
  return (
    <SignInSheet
      open={open}
      onOpenChange={onOpenChange}
      reason="settings"
      billingApi={billingApi}
      db={db}
      clock={clock}
      onSignedIn={() => {}}
    />
  );
}

function PersonIcon() {
  return (
    <RailPill>
      <NavGlyph strokeWidth={2} className="size-6">
        <circle cx="12" cy="8" r="3.75" />
        <path d="M5 20c.8-3.6 3.6-6 7-6s6.2 2.4 7 6" />
      </NavGlyph>
    </RailPill>
  );
}
