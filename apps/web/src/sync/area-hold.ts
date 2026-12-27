import { ownerKey, type Area } from "../lib/area.ts";

/** The part of the browser's locks that tells whether a tab is in an area. */
export type AreaLocks = Pick<LockManager, "request">;

/**
 * Holds the area of this tab for as long as the tab lives, from the moment it has an owner, so that no other tab
 * deletes it. An area of nobody is not held, and goes only after somebody said that it is theirs: a tab that holds a lock loads anew when somebody
 * comes back to it with Back. Answers a function to call when this tab has written the owner itself.
 */
export function holdArea(
  tab: Pick<Window, "addEventListener">,
  area: Area,
  openLocks: () => AreaLocks,
): () => void {
  let isHeld = false;

  function hold(): void {
    try {
      if (isHeld || area.openStorage().getItem(ownerKey) === null) return;
      isHeld = true;
      const name = holdOf(area.prefix());
      void openLocks()
        .request(name, { mode: "shared" }, () => new Promise<void>(() => {}))
        .catch(() => undefined);
    } catch {
      return;
    }
  }

  tab.addEventListener("storage", hold);
  tab.addEventListener("pageshow", hold);
  hold();
  return hold;
}

/** Runs `work` while no tab holds the area with this prefix and none can. Without that it does nothing. */
export async function whileUnheld(
  prefix: string,
  openLocks: () => AreaLocks,
  work: () => Promise<void>,
): Promise<void> {
  await openLocks().request(holdOf(prefix), { ifAvailable: true }, async (lock) => {
    if (lock !== null) await work();
  });
}

function holdOf(prefix: string): string {
  return `streetthai.in-area:${prefix}`;
}
