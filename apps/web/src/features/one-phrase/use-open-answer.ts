import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { useLineChange } from "../phrases/use-line-change.ts";
import type { LargeLine } from "../phrases/use-large-line.ts";

/** The part of the page that shows the large line, and what a press on another line does. */
export interface OpenAnswer {
  /** The element around the large line. */
  readonly body: RefObject<HTMLDivElement | null>;
  /** Keeps its height while an answer is large, so that the answers under it stay where they are. */
  readonly style: CSSProperties | undefined;
  readonly choose: LargeLine["choose"];
}

/** Lets an answer trade places with the line of the Learner, and brings the large one into sight. */
export function useOpenAnswer({ reply, choose }: Pick<LargeLine, "reply" | "choose">): OpenAnswer {
  const body = useRef<HTMLDivElement>(null);
  const wasPressed = useRef(false);
  const [minHeight, setMinHeight] = useState<number>();
  const leave = useLineChange(body, reply);
  useLayoutEffect(() => {
    if (!wasPressed.current) return;
    wasPressed.current = false;
    if (reply === undefined)
      body.current?.querySelector<HTMLElement>("h1, h2")?.focus({ preventScroll: true });
    body.current?.firstElementChild?.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, [reply]);
  return {
    body,
    style: reply === undefined ? undefined : { minHeight },
    choose(next, at) {
      if (next !== reply) {
        if (reply === undefined) setMinHeight(body.current?.getBoundingClientRect().height);
        leave(next);
        wasPressed.current = true;
      }
      choose(next, at);
    },
  };
}
