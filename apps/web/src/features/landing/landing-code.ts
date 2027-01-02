import type { LandingHere } from "./landing-here.tsx";

/**
 * The code of the landing page, which only somebody who has not started needs. It is a file of its own, and
 * `preload-landing.ts` has the HTML of `/` ask for it as early as for the code that everybody needs.
 */
export const landingCode = createLandingCode(
  async () => (await import("./landing-here.tsx")).LandingHere,
);

export interface LandingCode {
  readonly load: () => Promise<void>;
  /** `undefined` until it is loaded. */
  readonly read: () => typeof LandingHere | undefined;
  readonly subscribe: (listener: () => void) => () => void;
}

/** The next call tries again when the file did not come. */
export function createLandingCode(loadFile: () => Promise<typeof LandingHere>): LandingCode {
  const listeners = new Set<() => void>();
  let loaded: typeof LandingHere | undefined;
  return {
    async load() {
      if (loaded !== undefined) return;
      loaded = await loadFile();
      for (const listener of listeners) listener();
    },
    read: () => loaded,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Before the app takes the page over: loads the code when the HTML shows the landing page, so that all of it works at once. */
export async function loadLandingInHtml(page: Document): Promise<void> {
  const isShown = "landing" in page.documentElement.dataset;
  if (isShown && page.querySelector('[data-first="landing"]') !== null) await landingCode.load();
}
