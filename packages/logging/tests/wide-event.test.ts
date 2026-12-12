import { expect, test } from "vitest";
import { createWideEventLogger } from "../index.ts";

const steppingClock = (...times: string[]) => {
  const queue = times.map((time) => new Date(time));
  return () => {
    const next = queue.shift();
    if (next === undefined) throw new Error("the test clock ran out of times");
    return next;
  };
};

const capture = (times: string[]) => {
  const lines: string[] = [];
  const logger = createWideEventLogger({
    now: steppingClock(...times),
    write: (line) => lines.push(line),
  });
  return { logger, events: () => lines.map((line) => JSON.parse(line)) };
};

test("an emitted event is one JSON line with its op, fields and duration", () => {
  const { logger, events } = capture(["2026-12-12T10:00:00.000Z", "2026-12-12T10:00:00.042Z"]);

  const evt = logger.startEvent("thailandPass.activate");
  evt.set("learnerId", "learner-1");
  evt.set({ stackedOnExisting: false, daysAdded: 90 });
  evt.emit();

  expect(events()).toEqual([
    {
      op: "thailandPass.activate",
      startedAt: "2026-12-12T10:00:00.000Z",
      learnerId: "learner-1",
      stackedOnExisting: false,
      daysAdded: 90,
      durationMs: 42,
    },
  ]);
});

test("emit writes once even when called twice", () => {
  const { logger, events } = capture(["2026-12-12T10:00:00.000Z", "2026-12-12T10:00:00.001Z"]);

  const evt = logger.startEvent("sync.push");
  evt.emit();
  evt.emit();

  expect(events()).toHaveLength(1);
});

test("setError records the error code and its cause", () => {
  const { logger, events } = capture(["2026-12-12T10:00:00.000Z", "2026-12-12T10:00:00.000Z"]);
  class MaskedError extends Error {
    override readonly name = "MaskedError";
    readonly code = "internal";
  }

  const evt = logger.startEvent("capture.inferThai");
  evt.setError(new MaskedError("Something went wrong", { cause: new TypeError("socket closed") }));
  evt.emit();

  expect(events()[0]).toMatchObject({
    error: true,
    errorName: "MaskedError",
    errorMessage: "Something went wrong",
    errorCode: "internal",
    causeName: "TypeError",
    causeMessage: "socket closed",
  });
});

test("setError on a thrown non-Error records only its type", () => {
  const { logger, events } = capture(["2026-12-12T10:00:00.000Z", "2026-12-12T10:00:00.000Z"]);

  const evt = logger.startEvent("webhook.paddle");
  evt.setError("secret-token-value");
  evt.emit();

  expect(events()[0]).toMatchObject({ error: true, errorName: "string" });
  expect(JSON.stringify(events())).not.toContain("secret-token-value");
});
