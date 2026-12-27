import { useEffect, useState } from "react";

export type Finder = typeof import("./finder.ts");

/**
 * The search, `undefined` while it loads, or `"failed"`. It loads after the page, because Phrases has to open
 * fast. Once loaded it is there at once, so that Back shows the results in the first picture.
 */
export function useFinder(isWanted: boolean): Finder | "failed" | undefined {
  const [finder, setFinder] = useState<Finder | "failed" | undefined>(() => loaded);
  useEffect(() => {
    if (!isWanted || loaded !== undefined) return;
    let isCurrent = true;
    void import("./finder.ts").then(
      (module) => {
        loaded = module;
        if (isCurrent) setFinder(module);
      },
      () => {
        if (isCurrent) setFinder("failed");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [isWanted]);
  return finder;
}

let loaded: Finder | undefined;
