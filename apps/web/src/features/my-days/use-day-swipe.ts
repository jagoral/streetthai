import { useNavigate } from "@tanstack/react-router";
import { useImperativeHandle, useRef, type PointerEvent, type RefObject } from "react";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import type { DaysNextTo } from "../days/diary-page.ts";
import type { DiaryDay, DiaryEntry } from "../days/diary-entry.ts";
import { useSwipe, type SwipeHand, type SwipeHandlers } from "../steps/use-swipe.ts";
import { wayToDay } from "./diary-links.ts";

export type GoToDay = (day: DiaryDay | undefined) => void;

/** Opens another day in the place of the open one, so that the way back still leads to the list. */
export function useGoToDay(entries: readonly DiaryEntry[]): GoToDay {
  const navigate = useNavigate();
  return (day) => {
    if (day !== undefined)
      void navigate({ ...wayToDay(entries, day), replace: true, resetScroll: false });
  };
}

/**
 * A swipe over a day: to the right the earlier one, and to the left the later one. `moved` follows the finger and springs
 * back, and at the first and the last day it gives way only a little. The edges of the screen belong to the browser, and
 * the keys to the voice.
 */
export function useDaySwipe(
  moved: RefObject<HTMLElement | null>,
  { earlier, later }: DaysNextTo,
  go: GoToDay,
): SwipeHandlers {
  const hand = useRef<SwipeHand | null>(null);
  const isLast = { toLeft: later === undefined, toRight: earlier === undefined };
  useImperativeHandle(
    hand,
    () => ({
      drag(by) {
        const isEnd = by > 0 ? isLast.toRight : isLast.toLeft;
        if (moved.current === null) return;
        moved.current.style.transition = "none";
        moved.current.style.translate = `${isEnd ? by * endGive : by}px`;
      },
      letGo() {
        if (moved.current === null) return;
        moved.current.style.transition = "";
        moved.current.style.translate = "";
      },
    }),
    [isLast.toLeft, isLast.toRight, moved],
  );
  const swipe = useSwipe({
    hand,
    step: 1,
    steps: 3,
    reduced: prefersReducedMotion,
    onHold: nothing,
    onStep(step) {
      const day = step === 0 ? earlier : later;
      if (day === undefined) hand.current?.letGo(true);
      else go(day);
    },
  });
  return {
    ...swipe,
    onPointerDown(event: PointerEvent) {
      const { target, clientX: x, pointerType } = event;
      const isAtEdge = x < edge || x > window.innerWidth - edge;
      const isOnKeys = target instanceof Element && target.closest('[data-slot="three-keys"]');
      if (pointerType !== "mouse" && !isAtEdge && !isOnKeys) swipe.onPointerDown(event);
    },
  };
}

const endGive = 0.2;
const edge = 24;

function nothing(): void {}
