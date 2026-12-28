/** Whether the account held everything when somebody signed out: `all`, or `some` when the app could not make sure. */
export type SentBefore = "all" | "some";

type TabStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** It lasts as long as the tab, so no other tab and nobody who opens the app later hears of the sign-out. */
const openTabStorage = (): TabStorage => window.sessionStorage;

export const signedOutKey = "streetthai.signed-out.v1";

/**
 * Notes a sign-out for the page that this tab loads next, in the empty area with this prefix. Where the browser refuses it,
 * the page says nothing.
 */
export function noteSignOut(
  prefix: string,
  isAllSent: boolean,
  openStorage: () => TabStorage = openTabStorage,
): void {
  try {
    openStorage().setItem(signedOutKey, `${isAllSent ? "all" : "some"} ${prefix}`);
  } catch {
    return;
  }
}

/** What was noted for the area with this prefix, until `forgetSignOut`. */
export function readSignOut(
  prefix: string,
  openStorage: () => TabStorage = openTabStorage,
): SentBefore | undefined {
  try {
    const kept = openStorage().getItem(signedOutKey);
    return kept === `all ${prefix}` ? "all" : kept === `some ${prefix}` ? "some" : undefined;
  } catch {
    return undefined;
  }
}

export function forgetSignOut(openStorage: () => TabStorage = openTabStorage): void {
  try {
    openStorage().removeItem(signedOutKey);
  } catch {
    return;
  }
}
