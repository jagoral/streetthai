import { expect, test } from "vitest";
import {
  buildUpRun,
  buttonsOf,
  canGoOn,
  openRun,
  type BuildUpEvent,
  type BuildUpRun,
} from "../src/features/build-up/build-up-run.ts";

const next: BuildUpEvent = { type: "on", plays: true, way: "next" };
const arrow: BuildUpEvent = { type: "on", plays: false, way: "next" };

test("a step opens ready, with Play and the white arrow", () => {
  expect(buttonsOf(openRun(0), "idle")).toEqual({ main: "play", side: "next" });
});

test("a clip that ended, was stopped or could not play opens Next with a small Play", () => {
  for (const type of ["ended", "stopped", "failed"] as const) {
    const run = after(openRun(0), { type: "played" }, { type });
    expect(buttonsOf(run, type === "failed" ? "failed" : "idle")).toEqual({
      main: "next",
      side: "play",
    });
  }
});

test("a clip that the browser refused leaves the step ready", () => {
  const run = after(openRun(0), { type: "played" });
  expect(buttonsOf(run, "playing").main).toBe("stop");
  expect(buttonsOf(run, "idle").main).toBe("play");
});

test("Next stays Next until the clip of the new step starts", () => {
  const gone = after(openRun(0, true), next);
  expect(gone).toMatchObject({ step: 1, waits: "next", words: "gliding" });
  expect(buttonsOf(gone, "idle")).toEqual({ main: "next", side: "play" });
  const plays = after(gone, { type: "settled" }, { type: "played" });
  expect(buttonsOf(plays, "playing")).toEqual({ main: "stop", side: "next" });
});

test("the white arrow and a swipe leave the new step ready and silent", () => {
  const run = after(openRun(0), arrow);
  expect(run).toMatchObject({ step: 1, waits: undefined });
  expect(buttonsOf(run, "idle")).toEqual({ main: "play", side: "next" });
});

test("Play during the glide is Stop at once", () => {
  const run = after(openRun(0), arrow, { type: "asked" });
  expect(buttonsOf(run, "idle")).toEqual({ main: "stop", side: "next" });
  expect(buttonsOf(after(run, { type: "stopped" }), "idle").main).toBe("next");
});

test("a heard step that plays again keeps Next, and the small Play is Stop", () => {
  const run = after(openRun(0, true), { type: "played" });
  expect(buttonsOf(run, "playing")).toEqual({ main: "next", side: "stop" });
  expect(run.player).toBe("side");
  expect(after(openRun(0), { type: "played" }, { type: "ended" }).player).toBe("main");
});

test("a step back is shown as heard only when it was heard", () => {
  const heard = after(openRun(0, true), next, { type: "back", step: 0, way: "back" });
  expect(buttonsOf(heard, "idle").main).toBe("next");
  const silent = after(openRun(0), arrow, { type: "back", step: 0, way: "back" });
  expect(buttonsOf(silent, "idle").main).toBe("play");
});

test("the last step cannot be left before all stands still", () => {
  const arrives = after(openRun(2, true), next);
  expect(canGoOn(arrives, 4)).toBe(false);
  expect(canGoOn(after(arrives, { type: "settled" }), 4)).toBe(true);
  expect(canGoOn(after(openRun(1, true), next), 4)).toBe(true);
});

test("an arrow key shows a step at once and asks for no sound", () => {
  const run = after(openRun(1, true), next, { type: "looked", step: 1 });
  expect(run).toMatchObject({ step: 1, waits: undefined, words: "still" });
});

test("another voice makes every step ready again", () => {
  const run = after(openRun(3, true), { type: "asked" }, { type: "revoiced" });
  expect(buttonsOf(run, "idle")).toEqual({ main: "play", side: "next" });
});

function after(run: BuildUpRun, ...events: readonly BuildUpEvent[]): BuildUpRun {
  return events.reduce(buildUpRun, run);
}
