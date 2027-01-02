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
}

/**
 * The sign-in of the first page. Whoever is signed in there has started before, on another device or before a sign-out, so
 * they get their word and their progress and go to *Today*, which leads somebody without a word into the first visit. It holds after a reload too, because
 * a sign-in can lead to another area.
 */
export function LandingAccount({
  isSigningIn,
  onSigningInChange,
  sync,
  onNewest,
  ...signIn
}: LandingAccountProps) {
  const { connection, billingApi } = signIn;
  useStartWhenSignedIn(billingApi.session, connection, sync, onNewest);
  return isSigningIn && <RailSignIn {...signIn} open onOpenChange={onSigningInChange} />;
}

function useStartWhenSignedIn(
  sessionStore: SessionStore,
  { learner }: DbConnection,
  sync: LandingAccountProps["sync"],
  onNewest: () => void,
): void {
  const token = useLearnerSession(sessionStore)?.token;
  useEffect(() => {
    if (token === undefined) return;
    let isOver = false;
    void sync.whenNewest().then(() => {
      if (isOver) return;
      learner.refresh();
      onNewest();
      learner.start();
    });
    return () => {
      isOver = true;
    };
  }, [token, learner, sync, onNewest]);
}
