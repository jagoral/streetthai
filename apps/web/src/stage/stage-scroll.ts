import { useLayoutEffect, useRef, type RefObject } from "react";
import type { StageMemory } from "./stage-memory.ts";

/**
 * Opens a stage where the Learner left it when they go back to it from a screen it opened. `list` names the
 * Topic or the Word Set on it. Any other way to the stage starts at the top.
 */
export function useStageScroll(
  list: string,
  memory: StageMemory,
): RefObject<HTMLDivElement | null> {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const { current: stage } = scroller;
    if (stage === null) return;
    const name = `stage/${list}`;
    if (memory.backTo === list) stage.scrollTop = memory.scrolled.get(name) ?? 0;
    else memory.scrolled.delete(name);
    queueMicrotask(() => {
      memory.backTo = undefined;
    });
    const remember = () => memory.scrolled.set(name, stage.scrollTop);
    stage.addEventListener("scroll", remember, { passive: true });
    return () => stage.removeEventListener("scroll", remember);
  }, [list, memory]);
  return scroller;
}
