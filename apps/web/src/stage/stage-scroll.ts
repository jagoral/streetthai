import { useLayoutEffect, useRef, type RefObject } from "react";
import type { StageMemory } from "./stage-memory.ts";

/**
 * Opens a stage where the Learner left it when they go back to it from a screen it opened. `list` names the
 * Topic or the Word Set on it. Any other way to the stage starts at the top, and the way back of the browser
 * where the router puts it. What has the focus then comes into sight, after the router has scrolled, and moves
 * nothing when it is in sight.
 */
export function useStageScroll(
  list: string,
  memory: StageMemory,
): RefObject<HTMLDivElement | null> {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const { current: stage } = scroller;
    if (stage === null) return;
    const name = stagePlace(list);
    const place = memory.backTo === list ? memory.scrolled.get(name) : undefined;
    if (place !== undefined) stage.scrollTop = place;
    else {
      memory.scrolled.delete(name);
      requestAnimationFrame(() => showFocus(stage));
    }
    queueMicrotask(() => {
      memory.backTo = undefined;
    });
    const remember = () => memory.scrolled.set(name, stage.scrollTop);
    stage.addEventListener("scroll", remember, { passive: true });
    return () => stage.removeEventListener("scroll", remember);
  }, [list, memory]);
  return scroller;
}

/** The name under which `StageMemory.scrolled` keeps the place of the stage that `list` names. */
export function stagePlace(list: string): string {
  return `stage/${list}`;
}

function showFocus(stage: HTMLElement): void {
  const { activeElement } = document;
  if (activeElement === null || !stage.contains(activeElement) || isInSight(activeElement)) return;
  activeElement.scrollIntoView({ block: "nearest", behavior: "instant" });
}

/** Whether nothing covers the top and the bottom of `element`, such as the foot of the stage. */
function isInSight(element: Element): boolean {
  const { left, top, width, bottom } = element.getBoundingClientRect();
  return [top + 1, bottom - 1].every((y) =>
    element.contains(document.elementFromPoint(left + width / 2, y)),
  );
}
