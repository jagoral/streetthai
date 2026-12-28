import { cdp } from "vitest/browser";

/** Sends a real touch of the browser, at places in the window of the test. */
export async function touch(type: TouchType, touchPoints: readonly Finger[]): Promise<void> {
  const frame = window.frameElement?.getBoundingClientRect();
  await cdp().send("Input.dispatchTouchEvent", {
    type,
    touchPoints: touchPoints.map(({ x, y }) => ({
      x: x + (frame?.left ?? 0),
      y: y + (frame?.top ?? 0),
    })),
  });
}

/** Presses or lifts the left button of a real mouse in the middle of a box in the window of the test. */
export async function mouse(
  type: "mousePressed" | "mouseReleased",
  { left, right, top, bottom }: Pick<DOMRect, "left" | "right" | "top" | "bottom">,
): Promise<void> {
  const frame = window.frameElement?.getBoundingClientRect();
  await cdp().send("Input.dispatchMouseEvent", {
    type,
    button: "left",
    clickCount: 1,
    x: (left + right) / 2 + (frame?.left ?? 0),
    y: (top + bottom) / 2 + (frame?.top ?? 0),
  });
}

interface Finger {
  x: number;
  y: number;
}

type TouchType = "touchStart" | "touchMove" | "touchEnd";
