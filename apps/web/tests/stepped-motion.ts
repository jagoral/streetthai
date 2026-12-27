import { frameData, MotionGlobalConfig, processFrame } from "motion/react";
import { afterEach, beforeEach, onTestFinished } from "vitest";
import { cdp } from "vitest/browser";

/** Stops the clock of Motion for each test, so a value moves only with `advanceMotion`. Call it once per test file. */
export function useSteppedMotion(): void {
  beforeEach(() => {
    MotionGlobalConfig.useManualTiming = true;
  });
  afterEach(() => {
    MotionGlobalConfig.useManualTiming = false;
  });
}

/** Draws one frame of Motion, `ms` after the one before, however long the test takes. */
export function advanceMotion(ms: number): void {
  processFrame(frameData.timestamp + ms);
}

/** Stops the clock of all CSS and Web Animations until the test ends, so none is over before the test looks at it. */
export async function holdAnimations(): Promise<void> {
  onTestFinished(async () => {
    await cdp().send("Animation.setPlaybackRate", { playbackRate: 1 });
  });
  await cdp().send("Animation.setPlaybackRate", { playbackRate: 0 });
}
