import { Suspense, type RefObject } from "react";
import { ErrorFallback } from "../../components/error-fallback.tsx";
import { useStreetThaiDb } from "../../db/use-street-thai-db.ts";
import type { RailAccountProps } from "./rail-account.tsx";
import { SignInFailedDialog } from "./sign-in-dialog.tsx";
import { SignInSheet } from "./sign-in-sheet.tsx";

export interface RailSignInProps extends Pick<
  RailAccountProps,
  "connection" | "billingApi" | "clock"
> {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** Sign in, and Account after it: whichever the rail shows takes the focus in the end. */
  readonly item: RefObject<HTMLElement | null>;
}

/** The window that Sign in at the foot of the rail opens. It loads apart, with all the code of dialogs. */
export function RailSignIn({ open, onOpenChange, ...signIn }: RailSignInProps) {
  const dialog = { open, onOpenChange };
  return (
    <ErrorFallback fallback={<SignInFailedDialog {...dialog} />}>
      <Suspense fallback={null}>
        <SignInWithDb {...signIn} {...dialog} />
      </Suspense>
    </ErrorFallback>
  );
}

function SignInWithDb({ connection, item, ...sheet }: RailSignInProps) {
  const { db } = useStreetThaiDb(connection);
  return (
    <SignInSheet {...sheet} reason="settings" db={db} onSignedIn={() => {}} finalFocus={item} />
  );
}
