import { useEffect, useState } from "react";

/**
 * A part of the app that loads once it is wanted, and `undefined` until then. It stays `undefined` when it cannot
 * load, as after the signal is lost, and is asked for again the next time it is wanted. Give it a `load` that
 * stays the same.
 */
export function useLate<Part>(load: () => Promise<Part>, isWanted: boolean): Part | undefined {
  const [part, setPart] = useState<Part | undefined>(undefined);
  const isMissing = part === undefined;
  useEffect(() => {
    if (!isWanted || !isMissing) return;
    let isCurrent = true;
    load().then(
      (own) => {
        if (isCurrent) setPart(() => own);
      },
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [load, isMissing, isWanted]);
  return part;
}
