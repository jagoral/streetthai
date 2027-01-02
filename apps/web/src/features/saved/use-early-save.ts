import { useEffect, useEffectEvent, useRef, type RefObject } from "react";
import { takeEarlyTap } from "../../lib/early-tap.ts";
import type { PhraseSave } from "./use-saved.tsx";

/**
 * Lets a tap on Save count although the app did not run yet. Every Save button needs this ref. Until the app runs, the
 * button looks as if nothing were saved, so the tap always asks for a save, and never removes a saved phrase.
 */
export function useEarlySave(save: PhraseSave): RefObject<HTMLButtonElement | null> {
  const button = useRef<HTMLButtonElement>(null);
  const keep = useEffectEvent(() => save.keep());
  useEffect(() => {
    if (takeEarlyTap(button.current)) keep();
  }, []);
  return button;
}
