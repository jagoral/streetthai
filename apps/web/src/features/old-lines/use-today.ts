import { useSyncExternalStore } from "react";
import type { LocalDay, MetDaysStore } from "../met-days/met-days.ts";

/**
 * The day of the Learner. It changes when they come back to the app on another day, such as with a phone that was
 * closed overnight, but not under somebody who looks at it at midnight. `undefined` on the server.
 */
export function useToday(metDays: Pick<MetDaysStore, "today">): LocalDay | undefined {
  return useSyncExternalStore(subscribe, metDays.today, () => undefined);
}

function subscribe(onChange: () => void): () => void {
  document.addEventListener("visibilitychange", onChange);
  window.addEventListener("pageshow", onChange);
  window.addEventListener("focus", onChange);
  return () => {
    document.removeEventListener("visibilitychange", onChange);
    window.removeEventListener("pageshow", onChange);
    window.removeEventListener("focus", onChange);
  };
}
