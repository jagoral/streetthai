import { useEffect, type RefObject } from "react";
import type { SessionStore } from "../../billing/session-store.ts";
import type { DbConnection } from "../../db/use-street-thai-db.ts";
import type { ProgressSync } from "../../sync/lazy-sync.ts";
import { useLearnerSession } from "../../billing/use-entitlement.ts";
import { RailSignIn, type RailSignInProps } from "../account/rail-sign-in.tsx";

export interface LandingAccountProps extends Pick<RailSignInProps, "billingApi" | "clock"> {
  readonly connection: DbConnection;
  readonly isSigningIn: boolean;
  readonly onSigningInChange: (isSigningIn: boolean) => void;
  /** Takes the focus when the sign-in closes. */
  readonly item: RefObject<HTMLElement | null>;
  readonly sync: Pick<ProgressSync, "whenNewest">;
  /** Shows what the account has brought. */
  readonly onNewest: () => void;
  /** The account knows no polite word, so it is chosen first. */
  readonly onWordless: () => void;
}

/**
 * The sign-in of the first page. Whoever is signed in there has started before, on another device or before a sign-out, so
 * they get their word and their progress and go to Home, and not into the introduction. It holds after a reload too, because
 * a sign-in can lead to another area.
 */
export function LandingAccount({
  isSigningIn,
  onSigningInChange,
  sync,
  onNewest,
  onWordless,
  ...signIn
}: LandingAccountProps) {
  const { connection, billingApi } = signIn;
  useStartWhenSignedIn(billingApi.session, connection, sync, onNewest, onWordless);
  return isSigningIn && <RailSignIn {...signIn} open onOpenChange={onSigningInChange} />;
}

function useStartWhenSignedIn(
  sessionStore: SessionStore,
  { learner }: DbConnection,
  sync: LandingAccountProps["sync"],
  onNewest: () => void,
  onWordless: () => void,
): void {
  const token = useLearnerSession(sessionStore)?.token;
  useEffect(() => {
    if (token === undefined) return;
    let isOver = false;
    void sync.whenNewest().then(() => {
      if (isOver) return;
      learner.refresh();
      onNewest();
      if (learner.read().voice === undefined) onWordless();
      else learner.start();
    });
    return () => {
      isOver = true;
    };
  }, [token, learner, sync, onNewest, onWordless]);
}
