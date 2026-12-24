import { Link } from "@tanstack/react-router";
import { Suspense, useRef, useState, type RefObject } from "react";
import type { BillingApiClient } from "../../billing/api-client.ts";
import type { Clock } from "../../billing/clock.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { ErrorFallback } from "../../components/error-fallback.tsx";
import { NavGlyph } from "../../components/nav-items.tsx";
import {
  RailPill,
  followPointer,
  railGlyphClassName,
  railItemClassName,
} from "../../components/side-rail.tsx";
import { useStreetThaiDb, type DbConnection } from "../../db/use-street-thai-db.ts";
import { cn } from "../../lib/utils.ts";
import { SignInFailedDialog } from "./sign-in-dialog.tsx";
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
  const item = useRef<HTMLElement>(null);
  const holdItem = (element: HTMLElement | null) => {
    item.current = element;
  };
  const dialog = {
    open: signIn === "open",
    onOpenChange: (open: boolean) => setSignIn(open ? "open" : "closed"),
  };

  return (
    <>
      {session === null ? (
        <button
          ref={holdItem}
          type="button"
          onClick={() => setSignIn("open")}
          onPointerMove={followPointer}
          className={railItemClassName}
        >
          <PersonIcon />
          Sign in
        </button>
      ) : (
        <Link
          ref={holdItem}
          to="/settings/account"
          activeProps={{}}
          onPointerMove={followPointer}
          className={cn(railItemClassName, quietWhenCurrentClassName)}
        >
          <PersonIcon />
          Account
        </Link>
      )}
      {signIn !== "never" && (
        <ErrorFallback fallback={<SignInFailedDialog {...dialog} />}>
          <Suspense fallback={null}>
            <RailSignIn
              connection={connection}
              billingApi={billingApi}
              clock={clock}
              item={item}
              {...dialog}
            />
          </Suspense>
        </ErrorFallback>
      )}
    </>
  );
}

/** While the account is open, Settings alone is marked in the rail. */
const quietWhenCurrentClassName =
  "aria-[current=page]:font-medium aria-[current=page]:text-muted-foreground aria-[current=page]:not-hover:[&_[data-rail-pill]]:bg-transparent aria-[current=page]:[&_[data-rail-pill]]:outline-0";

interface RailSignInProps extends RailAccountProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Sign in, and Account after it: whichever the rail shows takes the focus in the end. */
  readonly item: RefObject<HTMLElement | null>;
}

function RailSignIn({ connection, billingApi, clock, open, onOpenChange, item }: RailSignInProps) {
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
      finalFocus={item}
    />
  );
}

function PersonIcon() {
  return (
    <>
      <RailPill />
      <NavGlyph strokeWidth={2} className={railGlyphClassName}>
        <circle cx="12" cy="8" r="3.75" />
        <path d="M5 20c.8-3.6 3.6-6 7-6s6.2 2.4 7 6" />
      </NavGlyph>
    </>
  );
}
