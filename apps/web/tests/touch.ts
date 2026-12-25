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

interface Finger {
  x: number;
  y: number;
}

type TouchType = "touchStart" | "touchMove" | "touchEnd";
