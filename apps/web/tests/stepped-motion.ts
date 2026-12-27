import { frameData, MotionGlobalConfig, processFrame } from "motion/react";
import { afterEach, beforeEach } from "vitest";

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
